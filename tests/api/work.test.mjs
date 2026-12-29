/** Homework and files through real HTTP: who may see what, uploads, marking. */
import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { call, get, ok, post, refused } from "./call.mjs";

const HW = "93000000-0000-4000-8000-00000000000", A = "/academies/org_kapiri", GROUP = "91000000-0000-4000-8000-000000000001", GONE = "93000000-0000-4000-8000-00000000abcd";
const PRICES = `/homework/${HW}1`, COSTS = `/homework/${HW}2`, DRAFT = `/homework/${HW}3`, ELSEWHERE = `/homework/${HW}4`;
const answer = (over = {}) => ({ text: null, link: null, upload: null, keepFile: false, ...over });
const work = (over = {}) => ({ title: "Talk to a customer", text: "Ask one customer why they chose you.", groupId: null, dueAt: new Date(Date.now() + 864e5).toISOString(), points: 10, shared: true, accepts: "both", criteria: [], keep: [], uploads: [], ...over });
const file = (over = {}) => ({ title: "Price list", note: null, folder: null, groupId: null, pinned: false, shared: true, upload: null, link: null, ...over });
const notices = async (user) => (await get(user, "/notices")).notices;

async function upload(user, use, name, bytes = "hello", academyId = "org_kapiri") {
  const { path, url, type } = await post(user, "/uploads", { academyId, use, name, size: Buffer.byteLength(bytes) });
  const put = await fetch(url, { method: "PUT", headers: { "Content-Type": type }, body: bytes });
  assert.equal(put.status, 200);
  return { path, name };
}
const read = async (ref) => { const r = await fetch(ref.url); return r.status === 200 ? r.text() : r.status; };

test("students see their own homework and nobody else's", async () => {
  const titles = async (u) => (await get(u, "/homework")).homework.map((h) => h.title);
  assert.deepEqual(await titles("user_chipo"), ["Your costs last month", "Price three things you sell"]);
  assert.deepEqual(await titles("user_paul"), ["Your costs last month"], "not in the evening group");
  assert.deepEqual(await titles("user_nobody"), [], "not in any academy");
  for (const [who, what] of [["user_paul", PRICES], ["user_chipo", DRAFT], ["user_chipo", ELSEWHERE], ["user_nobody", COSTS], ["user_chipo", `/homework/${GONE}`]]) {
    await refused(404, "not_found", who, "GET", what);
    await refused(404, "not_found", who, "POST", `${what}/answer`, answer({ text: "hi" }));
  }
  await refused(404, "not_found", "user_chipo", "GET", "/homework/not-an-id");
  const page = await get("user_chipo", COSTS);
  assert.deepEqual([page.homework.state, page.homework.grade, page.answer.grade, page.answer.late], ["marked", 8, 8, false]);
  assert.match(page.answer.feedback, /airtime/);
  const other = await get("user_paul", COSTS);
  assert.equal(other.answer.file.name, "costs.png");
  assert.doesNotMatch(JSON.stringify(other), /airtime|Chipo|late\./, "nothing of anyone else's");
});

test("send, look, send again, get marked", async () => {
  const before = await get("user_chipo", PRICES);
  assert.deepEqual([before.homework.state, before.answer, before.criteria.length, before.accepts], ["todo", null, 2, "both"]);
  assert.match(await read(before.files[0]), /^%PDF/);
  await refused(400, "empty", "user_chipo", "POST", `${PRICES}/answer`, answer());
  await refused(400, "bad_request", "user_chipo", "POST", `${PRICES}/answer`, answer({ link: "javascript:alert(1)" }));

  const one = await upload("user_chipo", "answer", "My prices (final).pdf", "one");
  const sent = await post("user_chipo", `${PRICES}/answer`, answer({ text: "Here it is", upload: one }));
  assert.deepEqual([sent.homework.state, sent.answer.file.name, sent.answer.file.size, sent.answer.late], ["sent", "My prices (final).pdf", 3, false]);
  assert.equal(await read(sent.answer.file), "one");
  const kept = await post("user_chipo", `${PRICES}/answer`, answer({ text: "Better words", keepFile: true }));
  assert.deepEqual([kept.answer.text, kept.answer.id, kept.answer.file.key], ["Better words", sent.answer.id, sent.answer.file.key]);
  const again = await post("user_chipo", `${PRICES}/answer`, answer({ upload: await upload("user_chipo", "answer", "new.pdf", "two") }));
  assert.equal(await read(again.answer.file), "two");
  assert.equal(await read(kept.answer.file), 404, "the replaced file is gone");

  const row = (await get("user_teacher", `${A}/homework`)).homework.find((h) => h.title.startsWith("Price"));
  assert.deepEqual([row.studentCount, row.sentCount, row.toMarkCount], [1, 1, 1]);
  const mark = `/answers/${again.answer.id}/mark`;
  await refused(400, "no_grade", "user_teacher", "POST", mark, { grade: null, feedback: null, again: false });
  await refused(400, "grade_too_high", "user_teacher", "POST", mark, { grade: 21, feedback: null, again: false });
  await refused(400, "no_feedback", "user_teacher", "POST", mark, { grade: null, feedback: "", again: true });
  assert.equal((await post("user_teacher", mark, { grade: null, feedback: "Add transport.", again: true })).state, "again");
  const redo = await get("user_chipo", PRICES);
  assert.deepEqual([redo.homework.state, redo.answer.feedback, redo.answer.grade], ["again", "Add transport.", null]);
  assert.equal((await post("user_chipo", `${PRICES}/answer`, answer({ text: "With transport" }))).homework.state, "sent");
  const done = await post("user_teacher", mark, { grade: 17.5, feedback: "Good.", again: false });
  assert.deepEqual([done.state, done.grade], ["marked", 17.5]);
  await refused(409, "already_marked", "user_chipo", "POST", `${PRICES}/answer`, answer({ text: "wait" }));
  const told = await notices("user_chipo");
  assert.deepEqual(told.filter((n) => n.homeworkId === `${HW}1`).map((n) => n.title), ["Marked: Price three things you sell", "Try again: Price three things you sell"]);
});

test("late work says so", async () => {
  const sent = await post("user_kelvin", `${COSTS}/answer`, answer({ text: "All of them" }));
  assert.equal(sent.answer.late, true);
  assert.equal((await post("user_teacher", `/answers/${sent.answer.id}/mark`, { grade: 5, feedback: null, again: false })).late, true);
});

test("a file must be yours, for this, and really there", async () => {
  await refused(403, "not_allowed", "user_nobody", "POST", "/uploads", { academyId: "org_kapiri", use: "answer", name: "a.pdf", size: 1 });
  await refused(403, "not_allowed", "user_chipo", "POST", "/uploads", { academyId: "org_kapiri", use: "file", name: "a.pdf", size: 1 });
  await refused(403, "not_allowed", "user_other", "POST", "/uploads", { academyId: "org_kapiri", use: "homework", name: "a.pdf", size: 1 });
  await refused(415, "file_type", "user_chipo", "POST", "/uploads", { academyId: "org_kapiri", use: "answer", name: "a.html", size: 1 });
  await refused(400, "bad_request", "user_chipo", "POST", "/uploads", { academyId: "org_kapiri", use: "answer", name: "a.pdf", size: 60 * 1024 * 1024 });
  const mine = "org_kapiri/submissions/user_natasha/";
  for (const path of ["org_kapiri/submissions/user_paul/costs.png", "org_kapiri/plan.txt", `${mine}../user_paul/costs.png`, `${mine}x/../../user_paul/costs.png`, mine, "org_ndola/submissions/user_natasha/a.pdf"]) {
    await refused(403, "not_allowed", "user_natasha", "POST", `${COSTS}/answer`, answer({ upload: { path, name: "x" } }));
  }
  await refused(409, "file_missing", "user_natasha", "POST", `${COSTS}/answer`, answer({ upload: { path: `${mine}never.pdf`, name: "never.pdf" } }));
  await refused(403, "not_allowed", "user_teacher", "POST", `${A}/files`, file({ upload: { path: "org_kapiri/submissions/user_paul/costs.png", name: "x" } }));
});

test("staff set, change and remove homework", async () => {
  const sheet = await upload("user_teacher", "homework", "Questions.docx", "ask"), body = work({ uploads: [sheet], criteria: [{ title: "Real words", points: 10, note: null }] });
  const key = { "Idempotency-Key": randomUUID() };
  const made = await post("user_teacher", `${A}/homework`, body, key);
  assert.equal((await post("user_teacher", `${A}/homework`, body, key)).row.id, made.row.id, "tapping twice sets it once");
  const names = made.answers.map((a) => a.person.name);
  assert.deepEqual(names, [...names].sort());
  // Someone may have joined in another test.
  assert.deepEqual(names.filter((n) => n !== "Grace Tembo"), ["Chipo Banda", "Kelvin Mwila", "Natasha Zimba", "Paul Mumba"]);
  assert.deepEqual([made.files[0].name, made.criteria[0].title], ["Questions.docx", "Real words"]);
  const at = `/homework/${made.row.id}`, news = (await notices("user_natasha")).find((n) => n.homeworkId === made.row.id);
  assert.equal(news.title, "Homework: Talk to a customer");
  await post("user_paul", `${at}/answer`, answer({ text: "She likes the colours" }));

  const changed = await ok("user_owner", "PUT", at, work({ groupId: GROUP, accepts: "link", points: 5 }));
  assert.deepEqual([changed.row.group, changed.files, changed.accepts], ["Evening group", [], "link"]);
  assert.deepEqual(changed.answers.map((a) => a.person.name), ["Chipo Banda", "Paul Mumba"], "work already sent still gets marked");
  assert.equal(await read(made.files[0]), 404);
  await refused(409, "link_only", "user_chipo", "POST", `${at}/answer`, answer({ upload: await upload("user_chipo", "answer", "a.pdf") }));
  const hidden = await ok("user_owner", "PUT", at, work({ shared: false })), told = (await notices("user_kelvin")).length;
  assert.equal(hidden.row.shared, false);
  await refused(404, "not_found", "user_kelvin", "GET", at);
  await ok("user_owner", "PUT", at, work());
  assert.equal((await notices("user_kelvin")).length, told + 1, "told when they can see it");
  await ok("user_owner", "DELETE", at);
  await refused(404, "not_found", "user_chipo", "GET", at);
  await refused(403, "not_allowed", "user_teacher", "POST", `${A}/homework`, work({ groupId: GONE }));
});

test("only this academy's staff can manage work and files", async () => {
  const id = "94000000-0000-4000-8000-000000000002", F = "/files/96000000-0000-4000-8000-000000000002";
  for (const who of ["user_chipo", "user_other"]) {
    for (const [m, p, b] of [["GET", `${A}/homework`], ["GET", `${A}/groups`], ["GET", `${A}/files`], ["POST", `${A}/homework`, work()], ["GET", `${COSTS}/answers`], ["PUT", COSTS, work()], ["DELETE", COSTS],
      ["POST", `/answers/${id}/mark`, { grade: 1, feedback: null, again: false }], ["POST", `${A}/files`, file({ link: "https://example.com" })], ["PUT", F, file()], ["DELETE", F]]) {
      await refused(403, "not_allowed", who, m, p, b);
    }
  }
  assert.deepEqual((await get("user_teacher", `${A}/groups`)).groups, [{ id: GROUP, name: "Evening group", count: 1 }]);
  assert.ok((await get("user_teacher", `${A}/today`)).toMark >= 2);
});

test("files: groups, drafts, links and reading", async () => {
  const titles = async (u) => (await get(u, "/files")).files.map((f) => f.title);
  assert.deepEqual(await titles("user_chipo"), ["How our classes work", "Notes from Monday", "Pricing worksheet", "Break-even calculator"]);
  assert.deepEqual(await titles("user_paul"), ["How our classes work", "Pricing worksheet", "Break-even calculator"]);
  const files = (await get("user_chipo", "/files")).files;
  assert.deepEqual(files.map((f) => [f.kind, f.folder, f.link !== null, f.mustConfirm]), [["document", null, false, true], ["document", null, false, false], ["document", "Worksheets", false, false], ["link", null, true, false]]);
  assert.match(await read(files[1].file), /number of sales/);
  await post("user_natasha", `/files/${files[0].id}/confirm`); await post("user_natasha", `/files/${files[0].id}/confirm`);
  assert.equal((await get("user_natasha", "/files")).files[0].confirmed, true);
  assert.equal((await get("user_paul", "/files")).files[0].confirmed, false);
  await refused(404, "not_found", "user_paul", "POST", `/files/${files[1].id}/confirm`);
});

test("staff add, replace and remove files", async () => {
  await refused(400, "empty", "user_teacher", "POST", `${A}/files`, file());
  const made = await post("user_teacher", `${A}/files`, file({ folder: " worksheets ", shared: false, upload: await upload("user_teacher", "file", "prices.xlsx", "v1") }));
  assert.deepEqual([made.kind, made.folder, made.shared], ["sheet", "Worksheets", false], "the folder that is already there");
  assert.ok(!(await get("user_paul", "/files")).files.some((f) => f.id === made.id));
  const at = `/files/${made.id}`, before = (await notices("user_paul")).length;
  const shared = await ok("user_teacher", "PUT", at, file({ title: "Prices 2" }));
  assert.deepEqual([shared.title, shared.file.key, shared.folder], ["Prices 2", made.file.key, null]);
  assert.equal((await notices("user_paul")).length, before + 1, "told when it is shared");
  await ok("user_teacher", "PUT", at, file({ title: "Prices 3" }));
  assert.equal((await notices("user_paul")).length, before + 1, "and not again");
  const link = await ok("user_teacher", "PUT", at, file({ link: "https://example.com/prices" }));
  assert.deepEqual([link.kind, link.file, link.link], ["link", null, "https://example.com/prices"]);
  assert.equal(await read(made.file), 404);
  await ok("user_teacher", "DELETE", at);
  assert.equal((await call("user_teacher", "DELETE", at)).status, 404);
});
