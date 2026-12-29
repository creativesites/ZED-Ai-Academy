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

http.createServer((req, res) => {
  const url = new URL(req.url, `http://${HOST}`);
  const json = (body, status = 200) => { res.writeHead(status, { "Content-Type": "application/json" }); res.end(JSON.stringify(body)); };
  if (url.pathname.startsWith("/rest/v1/")) {
    const up = http.request({ host: HOST, port: REST, path: req.url.slice(8), method: req.method, headers: req.headers }, (r) => { res.writeHead(r.statusCode, r.headers); r.pipe(res); });
    up.on("error", () => (res.headersSent || json({ message: "database is starting" }, 503)));
    return void req.pipe(up);
  }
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
      NEXT_PUBLIC_APP_URL: `http://localhost:${NEXT}`, CLERK_TELEMETRY_DISABLED: "1", NEXT_PUBLIC_CLERK_TELEMETRY_DISABLED: "1",
    },
  }));
}
// Never leave a website behind that still trusts the last run's signing key.
process.on("exit", () => { for (const c of children) c.kill(); });
for (const c of children) c.on("exit", () => { console.error("part of the local stack stopped"); process.exit(1); });
process.on("SIGINT", () => process.exit(0)).on("SIGTERM", () => process.exit(0));
console.log(`ready: website http://localhost:${NEXT}, sign-in http://${HOST}:${PORT}/dev/token?user=user_chipo`);
