/** Reporting a message, blocking a person and asking to delete an account. */
import test from "node:test";
import assert from "node:assert/strict";
import { get, ok, post, refused } from "./call.mjs";

const A = "/academies/org_kapiri";

test("a report reaches staff once, and they decide", async () => {
  const room = (await post("user_teacher", `${A}/rooms`, { name: `Care ${Date.now()}`, about: null, groupId: null })).id;
  const said = await post("user_kelvin", `/rooms/${room}/messages`, { text: "Rude words", replyTo: null, uploads: [] });
  await refused(400, "bad_request", "user_kelvin", "POST", `/messages/${said.id}/report`, { reason: null });
  await post("user_chipo", `/messages/${said.id}/report`, { reason: "It is rude" });
  await post("user_chipo", `/messages/${said.id}/report`, { reason: "again" });
  await post("user_paul", `/messages/${said.id}/report`, { reason: null });
  const [found] = (await get("user_teacher", `${A}/reports`)).messages.filter((m) => m.messageId === said.id);
  assert.deepEqual([found.text, found.reporters.length, found.reasons], ["Rude words", 2, ["It is rude"]]);
  await refused(403, "not_allowed", "user_chipo", "GET", `${A}/reports`);
  await refused(403, "not_allowed", "user_chipo", "POST", `/messages/${said.id}/report/dismiss`);
  await refused(404, "not_found", "user_other", "POST", `/messages/${said.id}/report`, { reason: null });
  await post("user_teacher", `/messages/${said.id}/report/dismiss`);
  assert.ok(!(await get("user_teacher", `${A}/reports`)).messages.some((m) => m.messageId === said.id));
});

test("blocking hides what someone says from one person only", async () => {
  const room = (await post("user_teacher", `${A}/rooms`, { name: `Quiet ${Date.now()}`, about: null, groupId: null })).id;
  await post("user_teacher", `/rooms/${room}/messages`, { text: "Welcome", replyTo: null, uploads: [] });
  await post("user_kelvin", `/rooms/${room}/messages`, { text: "Look at me", replyTo: null, uploads: [] });
  await post("user_chipo", "/people/user_kelvin/block");
  const mine = await get("user_chipo", `/rooms/${room}/messages`);
  const hidden = mine.messages.find((m) => m.by.id === "user_kelvin");
  assert.deepEqual([hidden.blocked, hidden.text], [true, ""]);
  assert.equal(mine.room.last.text, "Welcome", "the room list skips it too");
  assert.doesNotMatch(JSON.stringify(mine), /Look at me/);
  const theirs = await get("user_paul", `/rooms/${room}/messages`);
  assert.ok(theirs.messages.some((m) => m.text === "Look at me"));
  await ok("user_chipo", "DELETE", "/people/user_kelvin/block");
  assert.ok((await get("user_chipo", `/rooms/${room}/messages`)).messages.some((m) => m.text === "Look at me"));
  await refused(400, "bad_request", "user_chipo", "POST", "/people/user_chipo/block");
  await refused(404, "not_found", "user_chipo", "POST", "/people/user_other/block");
});

test("asking to delete an account can be said twice", async () => {
  assert.deepEqual(await post("user_natasha", "/account/deletion"), { ok: true });
  assert.deepEqual(await post("user_natasha", "/account/deletion"), { ok: true });
});
