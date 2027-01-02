/**
 * A local stand-in for Supabase and Clerk, so the API and the apps can run with no keys and no internet.
 * Nothing in src/ knows about it: the server checks real signed tokens, only from this Clerk instead of the real one.
 *
 *   node scripts/local-api/stack.mjs            builds the database, then starts everything
 *   node scripts/local-api/stack.mjs --no-next  everything except the website
 *
 * Needs PostgreSQL 16 with pgvector running locally (PGHOST, PGPORT, PGUSER) and PostgREST (POSTGREST=path).
 * It only listens on this computer. See docs/APPS.md.
 */
import { createHmac, createSign, generateKeyPairSync } from "node:crypto";
import { execFileSync, spawn } from "node:child_process";
import { writeFileSync, mkdtempSync } from "node:fs";
import http from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";

const DB = "cs_local", HOST = "127.0.0.1";
const PORT = Number(process.env.STACK_PORT ?? 5500), REST = PORT + 1, NEXT = Number(process.env.NEXT_PORT ?? 3100);
const b64 = (v) => Buffer.from(typeof v === "string" ? v : JSON.stringify(v)).toString("base64url");

const env = { PGHOST: "/tmp", PGPORT: "5432", PGUSER: "postgres", ...process.env };
execFileSync("supabase/local/setup.sh", [DB], { env, stdio: ["ignore", "ignore", "inherit"] });
execFileSync("psql", ["-qd", DB, "-v", "ON_ERROR_STOP=1", "-f", "supabase/local/seed.sql"], { env, stdio: "inherit" });

// PostgREST is what Supabase puts in front of the database.
const secret = "local-only-secret-local-only-secret-1234";
const hs = (claims) => { const h = `${b64({ alg: "HS256", typ: "JWT" })}.${b64(claims)}`; return `${h}.${createHmac("sha256", secret).update(h).digest("base64url")}`; };
const conf = join(mkdtempSync(join(tmpdir(), "cs-")), "postgrest.conf");
writeFileSync(conf, `db-uri = "postgres://authenticator@/${DB}?host=${encodeURIComponent(env.PGHOST)}&port=${env.PGPORT}"\ndb-schemas = "public"\ndb-anon-role = "anon"\njwt-secret = "${secret}"\nserver-host = "${HOST}"\nserver-port = ${REST}\n`);
const children = [spawn(process.env.POSTGREST ?? "postgrest", [conf], { stdio: ["ignore", "ignore", "inherit"], env: { ...env, HTTPS_PROXY: "" } })];

// Clerk: signs people in, and tells the server which key to check tokens with.
const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
const jwk = { ...publicKey.export({ format: "jwk" }), kid: "local", use: "sig", alg: "RS256" };
function token(sub, seconds = 3600) {
  const now = Math.floor(Date.now() / 1000);
  const h = `${b64({ alg: "RS256", typ: "JWT", kid: "local" })}.${b64({ iss: "https://local.clerk.accounts.dev", sub, sid: `sess_${sub}`, iat: now - 5, nbf: now - 5, exp: now + seconds })}`;
  return `${h}.${createSign("RSA-SHA256").update(h).sign(privateKey, "base64url")}`;
}

// Storage: private files, kept in memory, reached with addresses that hold a ticket.
const files = new Map(), tickets = new Map();
const pdf = (words) => {
  const page = `BT /F1 24 Tf 60 760 Td (${words}) Tj ET`;
  const parts = ["<</Type/Catalog/Pages 2 0 R>>", "<</Type/Pages/Kids[3 0 R]/Count 1>>", "<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>", `<</Length ${page.length}>>stream\n${page}\nendstream`, "<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>"];
  return `%PDF-1.4\n${parts.map((p, i) => `${i + 1} 0 obj${p}endobj\n`).join("")}trailer<</Root 1 0 R>>`;
};
for (const [path, bytes, type] of [
  ["assignments/pricing-worksheet.pdf", pdf("Pricing worksheet"), "application/pdf"], ["welcome.pdf", pdf("How our classes work"), "application/pdf"],
  ["notes.txt", "Break-even is a number of sales.", "text/plain"], ["plan.txt", "Not decided.", "text/plain"],
  ["submissions/user_paul/costs.png", Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64"), "image/png"],
]) files.set(`classroom-materials/org_kapiri/${path}`, { bytes: Buffer.from(bytes), type });
const ticket = (path, use) => { const t = b64(`${use}:${path}:${files.size}:${tickets.size}`); tickets.set(t, `${use}:${path}`); return t; };
async function storage(req, res, url, json) {
  const [, what, path] = url.pathname.slice(11).match(/^\/((?:object\/(?:upload\/sign|sign|info)|object|bucket))\/(.+)$/) ?? [];
  const name = path && decodeURIComponent(path), chunks = [];
  for await (const c of req) chunks.push(c);
  const bytes = Buffer.concat(chunks), body = () => JSON.parse(bytes.toString() || "{}"), may = (use) => tickets.get(url.searchParams.get("token")) === `${use}:${name}`;
  if (what === "bucket") return json({ id: name, name, public: false });
  if (what === "object/upload/sign" && req.method === "POST") return json({ url: `/object/upload/sign/${path}?token=${ticket(name, "put")}` });
  if (what === "object/upload/sign" && req.method === "PUT") {
    if (!may("put")) return json({ message: "not allowed" }, 403);
    files.set(name, { bytes, type: req.headers["content-type"] });
    return json({ Key: name });
  }
  if (what === "object/sign" && req.method === "POST") {
    return json(body().paths.map((p) => (files.has(`${name}/${p}`) ? { path: p, signedURL: `/object/sign/${name}/${encodeURI(p)}?token=${ticket(`${name}/${p}`, "get")}`, error: null } : { path: p, signedURL: null, error: "Either the object does not exist or you do not have access to it" })));
  }
  if (what === "object" && req.method === "DELETE") { for (const p of body().prefixes) files.delete(`${name}/${p}`); return json([]); }
  const file = files.get(name);
  if (!file) return json({ message: "Object not found" }, 404);
  if (what === "object/info") return json({ id: name, name, size: file.bytes.length, content_type: file.type });
  if (what === "object/sign" && may("get")) { res.writeHead(200, { "Content-Type": file.type, "Content-Length": file.bytes.length }); return res.end(file.bytes); }
  json({ message: "not allowed" }, 403);
}

// Gemini: a stand-in tutor that always teaches the same short lesson. The Google SDK is pointed here.
async function gemini(req, res, url, json) {
  const chunks = [];
  for await (const c of req) chunks.push(c);
  const body = JSON.parse(Buffer.concat(chunks).toString() || "{}"), sent = JSON.stringify(body.contents ?? []), config = body.generationConfig ?? {};
  if (url.pathname.endsWith("cachedContents")) return json({ name: "cachedContents/local" });
  const answer = (part) => {
    const out = { candidates: [{ content: { role: "model", parts: [part] }, finishReason: "STOP" }], usageMetadata: { totalTokenCount: 10 } };
    if (!url.pathname.includes("streamGenerateContent")) return json(out);
    res.writeHead(200, { "Content-Type": "text/event-stream" });
    res.end(`data: ${JSON.stringify(out)}\n\n`);
  };
  // Half a second of quiet, as 24 kHz 16-bit sound.
  if (config.responseModalities?.includes("AUDIO")) return answer({ inlineData: { mimeType: "audio/L16;rate=24000", data: Buffer.alloc(24000).toString("base64") } });
  if (JSON.stringify(config.responseJsonSchema ?? {}).includes("nextStep")) {
    return answer({ text: JSON.stringify({ scores: { task: 80, accuracy: 70 }, strengths: ["You said the price without apologising."], mistakes: [{ said: "maybe K50?", correct: "It is K50.", category: "politeness" }], nextStep: "Say one price out loud to a real customer." }) });
  }
  const first = (body.contents ?? []).length <= 1 && !sent.includes("inlineData");
  const events = first
    ? [{ type: "say", text: "Hello. Let us practise saying your price." }, { type: "show_board", kind: "steps", title: "Say a price", items: ["Name the number", "Stop talking"] }, { type: "ask_choice", question: "A customer says it is too much. What do you do first?", options: ["Drop the price", "Ask what they compared it with"], answer: ["Ask what they compared it with"] }]
    : [{ type: "say", text: "Good. Now tell me your price as you would tell a customer." }, { type: "show_card", item: { text: "K50", meaning: "One bag, delivered" } }, { type: "ask_fill", prompt: "My price is ___ kwacha.", answer: ["50|fifty"] }];
  answer({ text: JSON.stringify({ ...(sent.includes("inlineData") ? { learnerText: "My price is fifty kwacha." } : {}), events }) });
}

http.createServer((req, res) => {
  const url = new URL(req.url, `http://${HOST}`);
  const json = (body, status = 200) => { res.writeHead(status, { "Content-Type": "application/json" }); res.end(JSON.stringify(body)); };
  if (url.pathname.startsWith("/rest/v1/")) {
    const up = http.request({ host: HOST, port: REST, path: req.url.slice(8), method: req.method, headers: req.headers }, (r) => { res.writeHead(r.statusCode, r.headers); r.pipe(res); });
    up.on("error", () => (res.headersSent || json({ message: "database is starting" }, 503)));
    return void req.pipe(up);
  }
  if (url.pathname.startsWith("/storage/v1/")) return void storage(req, res, url, json);
  if (url.pathname.startsWith("/gemini/")) return void gemini(req, res, url, json).catch((e) => json({ error: { message: e.message } }, 500));
  if (url.pathname === "/v1/jwks") return json({ keys: [jwk] });
  if (url.pathname.startsWith("/v1/users/")) {
    const id = url.pathname.slice(10);
    return json({ object: "user", id, first_name: "New", last_name: "Person", image_url: "", primary_email_address_id: "e1", email_addresses: [{ id: "e1", email_address: `${id}@example.com`, linked_to: [] }], phone_numbers: [], web3_wallets: [], external_accounts: [] });
  }
  if (url.pathname === "/dev/token") return json({ token: token(url.searchParams.get("user"), Number(url.searchParams.get("seconds") ?? 3600)) });
  json({ message: "not here" }, 404);
}).listen(PORT, HOST);

if (!process.argv.includes("--no-next")) {
  children.push(spawn(process.execPath, ["node_modules/next/dist/bin/next", process.env.NEXT_MODE ?? "dev", "-p", String(NEXT), "-H", "localhost"], {
    stdio: "inherit",
    env: {
      ...env, NEXT_TELEMETRY_DISABLED: "1",
      NEXT_PUBLIC_SUPABASE_URL: `http://${HOST}:${PORT}`, NEXT_PUBLIC_SUPABASE_ANON_KEY: hs({ role: "anon" }), SUPABASE_SERVICE_ROLE_KEY: hs({ role: "service_role" }),
      NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: `pk_test_${Buffer.from("local.clerk.accounts.dev$").toString("base64")}`, CLERK_SECRET_KEY: "sk_test_local", CLERK_API_URL: `http://${HOST}:${PORT}`,
      NEXT_PUBLIC_APP_URL: `http://localhost:${NEXT}`,
      GOOGLE_GEMINI_BASE_URL: `http://${HOST}:${PORT}/gemini`, GEMINI_API_KEY: "local", CLERK_TELEMETRY_DISABLED: "1", NEXT_PUBLIC_CLERK_TELEMETRY_DISABLED: "1",
    },
  }));
}
// Never leave a website behind that still trusts the last run's signing key.
process.on("exit", () => { for (const c of children) c.kill(); });
for (const c of children) c.on("exit", () => { console.error("part of the local stack stopped"); process.exit(1); });
process.on("SIGINT", () => process.exit(0)).on("SIGTERM", () => process.exit(0));
console.log(`ready: website http://localhost:${NEXT}, sign-in http://${HOST}:${PORT}/dev/token?user=user_chipo`);
