/** Talks to the local API as any sample person, with a real sign-in token. */
import assert from "node:assert/strict";

const API = process.env.API ?? "http://localhost:3100/api/v1", STACK = process.env.STACK ?? "http://127.0.0.1:5500";
for (const u of [API, STACK]) assert.match(u, /^http:\/\/(localhost|127\.0\.0\.1):/, "These tests change data. Local only.");

const tokens = {};
const token = async (user, seconds) => (await (await fetch(`${STACK}/dev/token?user=${user}&seconds=${seconds ?? 3600}`)).json()).token;
async function call(user, method, path, body, headers = {}) {
  if (user) headers.Authorization ??= `Bearer ${(tokens[user] ??= await token(user))}`;
  if (body !== undefined) headers["Content-Type"] = "application/json";
  const res = await fetch(API + path, { method, headers, redirect: "manual", body: body === undefined ? undefined : JSON.stringify(body), signal: AbortSignal.timeout(30_000) });
  const text = await res.text();
  let json; try { json = JSON.parse(text); } catch { assert.fail(`${method} ${path} answered ${res.status} with ${text.slice(0, 200)}`); }
  return { status: res.status, body: json };
}
const ok = async (...a) => { const r = await call(...a); assert.equal(r.status, 200, `${a[1]} ${a[2]}: ${JSON.stringify(r.body)}`); return r.body; };
const refused = async (status, code, ...a) => { const r = await call(...a); assert.deepEqual([r.status, r.body.code], [status, code], JSON.stringify(r.body)); assert.ok(r.body.message); };
const get = (user, path) => ok(user, "GET", path), post = (user, path, body, h) => ok(user, "POST", path, body, h);
export { token, call, ok, refused, get, post };
