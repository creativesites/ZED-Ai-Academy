import "server-only";
import { createHash } from "node:crypto";
import { auth } from "@clerk/nextjs/server";
import { endpoints, type BodyOf, type EndpointDef, type EndpointName, type ResponseOf } from "./contract";
import { ApiError, conflict } from "./errors";
import { serverDb, type Db } from "./db";

type Context<N extends EndpointName> = {
  db: Db;
  /** Empty on public endpoints. */
  userId: string;
  params: Record<string, string>;
  query: Record<string, string>;
  body: BodyOf<N>;
};

/** A timetable entry and when this class starts, in seconds. */
const CLASS_KEY = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}~\d{10}$/i;
const MAX_BODY = 256 * 1024;
const NO_STORE = { "Cache-Control": "no-store" };
const fail = (e: ApiError) => Response.json({ code: e.code, message: e.message }, { status: e.status, headers: NO_STORE });

/** Turns a plain function into a route: sign-in, input checks, safe retries and errors are the same everywhere. */
export function endpoint<N extends EndpointName>(name: N, handler: (ctx: Context<N>) => Promise<ResponseOf<N>>) {
  const def: EndpointDef = endpoints[name];
  return async (req: Request, ctx: { params: Promise<Record<string, string>> }): Promise<Response> => {
    try {
      let userId = "";
      if (!def.public) {
        userId = (await auth()).userId ?? "";
        if (!userId) throw new ApiError(401, "signed_out", "Sign in to carry on.");
      }
      const params = (await ctx.params) ?? {};
      for (const [key, value] of Object.entries(params)) {
        // Every id in a path is a uuid, except people's and academies', which come from Clerk.
        const good = key === "classKey" ? CLASS_KEY : key === "personId" || key === "academyId" ? /^[\w-]{1,64}$/ : /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
        if (!good.test(value)) throw new ApiError(404, "not_found", "That couldn't be found.");
      }
      const url = new URL(req.url);
      const query = Object.fromEntries((def.query ?? []).flatMap((q) => {
        const v = url.searchParams.get(q);
        return v === null ? [] : [[q, v.slice(0, 200)]];
      }));

      const raw = def.method === "GET" ? "" : await req.text();
      if (raw.length > (def.maxBody ?? MAX_BODY)) throw new ApiError(413, "too_large", "That's too much to send at once.");
      let body: unknown;
      if (def.body) {
        let json: unknown;
        try { json = JSON.parse(raw); } catch { throw new ApiError(400, "bad_request", "That request couldn't be read."); }
        const parsed = def.body.safeParse(json);
        if (!parsed.success) {
          const first = parsed.error.issues[0];
          throw new ApiError(400, "bad_request", `Check ${first.path.join(" ") || "the details"} and try again.`);
        }
        body = parsed.data;
      }

      const db = serverDb();
      const run = async () => {
        const out = await handler({ db, userId, params, query, body: body as BodyOf<N> });
        // Catches a response that doesn't match what the apps were built for.
        return process.env.NODE_ENV === "production" ? out : (def.response.parse(out) as ResponseOf<N>);
      };
      const key = def.method === "GET" || def.repeatable ? null : req.headers.get("idempotency-key");
      const result = key ? await once(db, userId, key, `${def.method} ${url.pathname}\n${raw}`, run) : await run();
      return Response.json(result, { headers: NO_STORE });
    } catch (e) {
      if (e instanceof ApiError) return fail(e);
      console.error(`[api/v1] ${name}`, e);
      return fail(new ApiError(500, "server_error", "Something went wrong on our side. Try again in a moment."));
    }
  };
}

const ABANDONED_MS = 60_000;

/** Runs a write once per key. A repeat gets the first answer. A failure is forgotten, so it can be tried again. */
async function once<R>(db: Db, userId: string, key: string, request: string, run: () => Promise<R>): Promise<R> {
  if (!/^[\w-]{8,80}$/.test(key)) throw new ApiError(400, "bad_request", "That request couldn't be read.");
  const row = { user_id: userId, key };
  const hash = createHash("sha256").update(request).digest("hex");
  const claim = () => db.from("api_requests").insert({ ...row, request_hash: hash });

  let { error } = await claim();
  if (error?.code === "23505") {
    const { data: seen } = await db.from("api_requests").select("request_hash, status, response, created_at").match(row).maybeSingle();
    if (seen && seen.request_hash !== hash) throw new ApiError(422, "key_reused", "That request couldn't be read.");
    if (seen?.status) return seen.response as R;
    if (seen && Date.now() - Date.parse(seen.created_at) < ABANDONED_MS) {
      throw conflict("still_working", "We're still working on that. Try again in a moment.");
    }
    if (seen) await db.from("api_requests").delete().match(row).is("status", null).eq("created_at", seen.created_at);
    ({ error } = await claim());
    if (error?.code === "23505") throw conflict("still_working", "We're still working on that. Try again in a moment.");
  }
  if (error) throw new Error(error.message);

  try {
    const response = await run();
    const { error: saveError } = await db.from("api_requests").update({ status: 200, response }).match(row);
    if (saveError) console.error("[api/v1] could not save answer", saveError.message);
    return response;
  } catch (e) {
    await db.from("api_requests").delete().match(row);
    throw e;
  }
}
