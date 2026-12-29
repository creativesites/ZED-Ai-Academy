/** Messages through real HTTP: who may read and write where, paging, unread counts, and the database's own rules. */
import test from "node:test";
import assert from "node:assert/strict";
import { createHmac, randomUUID } from "node:crypto";
import { get, ok, post, refused } from "./call.mjs";

const R = "97000000-0000-4000-8000-00000000000", GENERAL = `/rooms/${R}1`, HELP = `/rooms/${R}2`, EVENING = `/rooms/${R}3`, ELSEWHERE = `/rooms/${R}4`, GROUP = "91000000-0000-4000-8000-000000000001";
const words = (text, over = {}) => ({ text, replyTo: null, uploads: [], ...over });
const say = (who, room, text, over) => post(who, `${room}/messages`, words(text, over));
const rooms = async (who) => (await get(who, "/rooms")).rooms;
const room = async (who, path) => (await rooms(who)).find((r) => path.endsWith(r.id));
const names = async (who) => (await rooms(who)).filter((r) => r.academyId === "org_kapiri").map((r) => r.name).slice(0, 3);

test("people see their own rooms and nobody else's", async () => {
  assert.deepEqual(await names("user_chipo"), ["General Discussion", "Homework & Assignment Help", "Evening group"]);
  assert.ok(!(await names("user_paul")).includes("Evening group"));
  assert.ok((await names("user_owner")).includes("Evening group"), "staff see every room of their academy");
  assert.deepEqual(await rooms("user_nobody"), []);
  for (const [who, where] of [["user_paul", EVENING], ["user_chipo", ELSEWHERE], ["user_teacher", ELSEWHERE], ["user_nobody", GENERAL], ["user_chipo", `/rooms/${randomUUID()}`]]) {
    await refused(404, "not_found", who, "GET", `${where}/messages`);
    await refused(404, "not_found", who, "GET", `${where}/stamp`);
    await refused(404, "not_found", who, "POST", `${where}/messages`, words("hello"));
    await refused(404, "not_found", who, "POST", `${where}/read`, { messageId: randomUUID() });
  }
  const page = await get("user_chipo", `${GENERAL}/messages`);
  const [first, asked, answered] = page.messages;
  assert.deepEqual([first.by.staff, asked.by.staff, asked.mine, asked.canRemove, answered.replyTo.by], [true, false, false, false, "Paul Mumba"]);
  assert.equal(await (await fetch(answered.files[0].url)).text(), "Break-even is a number of sales.");
  assert.doesNotMatch(JSON.stringify(page), /@example/, "no email addresses");
});

test("say something, answer it, remove it", async () => {
  const before = (await get("user_paul", `${HELP}/stamp`)).stamp, unread = (await room("user_paul", HELP)).unread;
  const key = { "Idempotency-Key": randomUUID() };
  const said = await post("user_chipo", `${HELP}/messages`, words("  Do I count airtime?  "), key);
  assert.equal((await post("user_chipo", `${HELP}/messages`, words("  Do I count airtime?  "), key)).id, said.id, "a retry isn't said twice");
  assert.deepEqual([said.text, said.mine, said.canRemove, said.by.name], ["Do I count airtime?", true, true, "Chipo Banda"]);
  assert.notEqual((await get("user_paul", `${HELP}/stamp`)).stamp, before);
  const seen = await room("user_paul", HELP);
  assert.deepEqual([seen.unread, seen.last.text, seen.last.by], [unread + 1, "Do I count airtime?", "Chipo Banda"]);

  const reply = await say("user_teacher", HELP, "Yes, if you use it to sell.", { replyTo: said.id });
  assert.deepEqual(reply.replyTo, { id: said.id, by: "Chipo Banda", text: "Do I count airtime?" });
  const told = (await get("user_chipo", "/notices")).notices[0];
  assert.deepEqual([told.title, told.roomId], ["Joseph Zulu replied to you", `${R}2`]);

  await post("user_paul", `${HELP}/read`, { messageId: reply.id });
  await post("user_paul", `${HELP}/read`, { messageId: said.id });
  assert.equal((await room("user_paul", HELP)).unread, 0, "reading never goes backwards");
  await refused(400, "empty", "user_chipo", "POST", `${HELP}/messages`, words("  "));
  await refused(400, "bad_request", "user_chipo", "POST", `${HELP}/messages`, words("x".repeat(4001)));

  await refused(403, "not_allowed", "user_paul", "DELETE", `/messages/${said.id}`);
  await refused(404, "not_found", "user_other", "DELETE", `/messages/${said.id}`);
  await ok("user_chipo", "DELETE", `/messages/${said.id}`);
  const left = (await get("user_paul", `${HELP}/messages`)).messages.find((m) => m.id === reply.id);
  assert.equal(left.replyTo, null, "the reply stays");
  assert.equal((await say("user_paul", HELP, "Thanks", { replyTo: said.id })).replyTo, null, "answering something just removed still works");
  await ok("user_teacher", "DELETE", `/messages/${reply.id}`);
  await refused(404, "not_found", "user_teacher", "DELETE", `/messages/${reply.id}`);
});

test("files in messages", async () => {
  const send = async (who, use = "message") => {
    const { path, url, type } = await post(who, "/uploads", { academyId: "org_kapiri", use, name: "stall.txt", size: 5 });
    await fetch(url, { method: "PUT", headers: { "Content-Type": type }, body: "stall" });
    return { path, name: "stall.txt" };
  };
  const mine = await send("user_chipo");
  await refused(403, "not_allowed", "user_kelvin", "POST", `${GENERAL}/messages`, words("", { uploads: [mine] }));
  await refused(403, "not_allowed", "user_chipo", "POST", `${GENERAL}/messages`, words("", { uploads: [await send("user_chipo", "answer")] }));
  await refused(403, "not_allowed", "user_nobody", "POST", "/uploads", { academyId: "org_kapiri", use: "message", name: "a.txt", size: 5 });
  const m = await say("user_chipo", GENERAL, "", { uploads: [mine] });
  assert.deepEqual([m.text, m.files[0].name, m.files[0].size], ["", "stall.txt", 5]);
  assert.equal((await room("user_kelvin", GENERAL)).last.text, "stall.txt");
  await ok("user_chipo", "DELETE", `/messages/${m.id}`);
  assert.equal((await fetch(m.files[0].url)).status, 404, "the file goes too");
});

test("older messages come a page at a time, each once", async () => {
  const made = await post("user_teacher", "/academies/org_kapiri/rooms", { name: `Long ${Date.now()}`, about: null, groupId: null }), at = `/rooms/${made.id}`;
  for (let i = 0; i < 95; i += 19) await Promise.all(Array.from({ length: 19 }, (_, j) => say("user_teacher", at, `${i + j}`)));
  assert.equal((await room("user_chipo", at)).unread, 95);
  const all = [];
  let page = await get("user_chipo", `${at}/messages`), pages = 1;
  all.unshift(...page.messages);
  while (page.more) { page = await get("user_chipo", `${at}/messages?before=${all[0].id}`); all.unshift(...page.messages); pages++; }
  assert.deepEqual([pages, all.length, new Set(all.map((m) => m.id)).size], [3, 95, 95]);
  assert.deepEqual(all.map((m) => m.at), all.map((m) => m.at).sort());
  await refused(409, "gone", "user_chipo", "GET", `${at}/messages?before=${randomUUID()}`);
  await refused(400, "bad_request", "user_chipo", "GET", `${at}/messages?before=nonsense`);
});

test("staff make and change rooms", async () => {
  const draft = { name: `Market day ${Date.now()}`, about: "Who is going where", groupId: GROUP }, make = "/academies/org_kapiri/rooms";
  for (const who of ["user_chipo", "user_other"]) await refused(403, "not_allowed", who, "POST", make, draft);
  const made = await post("user_teacher", make, draft), at = `/rooms/${made.id}`;
  assert.deepEqual([made.group, made.unread, made.last], ["Evening group", 0, null]);
  await refused(409, "same_name", "user_owner", "POST", make, draft);
  await refused(404, "not_found", "user_paul", "GET", `${at}/messages`);
  await refused(403, "not_allowed", "user_chipo", "PUT", at, draft);
  await refused(404, "not_found", "user_other", "PUT", at, draft);
  assert.equal((await ok("user_owner", "PUT", at, { ...draft, groupId: null })).group, null);
  await get("user_paul", `${at}/messages`);
});

const b64 = (v) => Buffer.from(JSON.stringify(v)).toString("base64url");
/** Straight to the database, past our API, the way the website's own pages can. */
const rest = async (claims, path, init = {}) => {
  const h = `${b64({ alg: "HS256", typ: "JWT" })}.${b64(claims)}`, jwt = `${h}.${createHmac("sha256", "local-only-secret-local-only-secret-1234").update(h).digest("base64url")}`;
  const r = await fetch(`http://127.0.0.1:5500/rest/v1/${path}`, { ...init, headers: { Authorization: `Bearer ${jwt}`, "Content-Type": "application/json", Prefer: "return=representation" } });
  return { status: r.status, body: await r.json() };
};

test("a new academy starts with the usual rooms, once", async () => {
  const id = `org_new${Date.now()}`;
  assert.equal((await rest({ role: "service_role" }, "companies", { method: "POST", body: JSON.stringify({ id, slug: id, name: "New academy", admin_id: "user_natasha" }) })).status, 201);
  const usual = ["General Discussion", "Homework & Assignment Help", "Project Showcase", "Study Resources"];
  const here = async () => (await rooms("user_natasha")).filter((r) => r.academyId === id);
  await Promise.all([here(), here(), here()]);
  assert.deepEqual((await here()).map((r) => r.name), usual);
  assert.equal((await say("user_natasha", `/rooms/${(await here())[0].id}`, "First")).by.staff, true, "the owner counts as staff without being on the list");
});

test("the database keeps the same rules by itself", async () => {
  const as = (sub, path, init) => rest({ role: "authenticated", sub }, path, init);
  const evening = `classroom_messages?channel_id=eq.${R}3&select=id`;
  assert.equal((await as("user_paul", evening)).body.length, 0, "not in the group");
  assert.ok((await as("user_chipo", evening)).body.length > 0);
  assert.ok((await as("user_owner", evening)).body.length > 0);
  assert.equal((await as("user_paul", `classroom_channels?id=eq.${R}3`)).body.length, 0);
  const insert = (sub, over = {}) => as(sub, "classroom_messages", { method: "POST", body: JSON.stringify({ channel_id: `${R}3`, company_id: "org_kapiri", user_id: sub, content: "hi", ...over }) });
  assert.equal((await insert("user_paul")).status, 403);
  assert.equal((await insert("user_chipo", { user_id: "user_owner" })).status, 403);
  assert.equal((await insert("user_chipo")).status, 201);
  await post("user_kelvin", `${GENERAL}/read`, { messageId: "98000000-0000-4000-8000-000000000001" });
  assert.equal((await as("user_chipo", "classroom_channel_reads?profile_id=eq.user_kelvin")).body.length, 0, "nobody sees what others have read");
  assert.ok((await as("user_chipo", "rpc/classroom_channel_news", { method: "POST", body: JSON.stringify({ p_profile: "user_kelvin", p_channels: [] }) })).status >= 401);
});
