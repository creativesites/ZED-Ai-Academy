/**
 * Checks /api/v1 through real HTTP, real sign-in tokens and the real database schema.
 * Start `npm run dev:local` first (it rebuilds the sample data), then `npm run test:api`.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

const API = process.env.API ?? "http://localhost:3100/api/v1", STACK = process.env.STACK ?? "http://127.0.0.1:5500";
for (const u of [API, STACK]) assert.match(u, /^http:\/\/(localhost|127\.0\.0\.1):/, "These tests change data. Local only.");
const FREE = "c0000000-0000-4000-8000-000000000001", PAID = "c0000000-0000-4000-8000-000000000002", DRAFT = "c0000000-0000-4000-8000-000000000003", ELSEWHERE = "c0000000-0000-4000-8000-000000000004";
const lesson = (n) => `e0000000-0000-4000-8000-000000000${n}`, QUIZ = "a0000000-0000-4000-8000-000000000001", Q = ["b0000000-0000-4000-8000-000000000001", "b0000000-0000-4000-8000-000000000002"];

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
const sent = { method: "mtn", phone: "097 555 0115", reference: "MM 4471 2093" };
const today = (user = "user_owner") => get(user, "/academies/org_kapiri/today");

test("config needs no sign-in, and only direct downloads sell", async () => {
  assert.equal((await get(null, "/config?channel=direct")).selling, true);
  assert.equal((await get(null, "/config?channel=play")).selling, false);
  const c = await get(null, "/config"); assert.equal(c.selling, false); assert.equal(c.gateway, false);
});

test("signed out, expired and forged tokens get JSON, not a redirect", async () => {
  await refused(401, "signed_out", null, "GET", "/me");
  const old = await token("user_chipo", -120);
  await refused(401, "signed_out", null, "GET", "/me", undefined, { Authorization: `Bearer ${old}` });
  const [h, , s] = (await token("user_chipo")).split("."), forged = Buffer.from(JSON.stringify({ iss: "https://local.clerk.accounts.dev", sub: "user_owner", exp: 9e9, iat: 1, nbf: 1 })).toString("base64url");
  await refused(401, "signed_out", null, "GET", "/me", undefined, { Authorization: `Bearer ${h}.${forged}.${s}` });
});

test("a first visit makes a profile, and roles are per academy", async () => {
  const me = await get("user_brandnew", "/me");
  assert.deepEqual([me.name, me.memberships], ["New Person", []]);
  assert.deepEqual((await get("user_owner", "/me")).memberships.map((m) => m.role), ["owner"]);
  assert.deepEqual((await get("user_chipo", "/me")).memberships.map((m) => [m.academy.id, m.role, m.academy.tint]), [["org_kapiri", "student", "#7c5c3c"]]);
});

test("learning: lessons, quiz, progress, certificate", async () => {
  const mine = (await get("user_chipo", "/courses")).courses;
  const c = mine.find((x) => x.id === FREE);
  assert.deepEqual([c.access, c.lessonCount, c.doneCount, c.next.title], ["open", 3, 0, "Costs that stay still"]);
  const { lessons } = await get("user_chipo", `/courses/${FREE}/bundle`);
  assert.equal(lessons.length, 3);
  assert.doesNotMatch(JSON.stringify(lessons), /correct|right|÷ 50/, "answers never travel with the questions");
  assert.deepEqual(lessons[1].quiz.questions.map((q) => q.several), [false, true]);

  await refused(409, "not_finished", "user_chipo", "POST", `/courses/${FREE}/certificate`);
  await post("user_chipo", `/lessons/${lesson(111)}/done`);
  await post("user_chipo", `/lessons/${lesson(111)}/done`);
  await post("user_chipo", `/lessons/${lesson(121)}/done`);
  const wrong = await post("user_chipo", `/quizzes/${QUIZ}/attempts`, { answers: { [Q[0]]: [0], [Q[1]]: [0, 2] } });
  assert.deepEqual([wrong.score, wrong.passed, wrong.attemptsLeft, wrong.answers], [50, false, 2, []]);
  const right = await post("user_chipo", `/quizzes/${QUIZ}/attempts`, { answers: { [Q[0]]: [1], [Q[1]]: [2, 0] } });
  assert.deepEqual([right.score, right.passed, right.lessonDone, right.answers.length], [100, true, true, 2]);
  assert.match(right.answers.find((a) => a.questionId === Q[0]).why, /= 40/);

  const cert = await post("user_chipo", `/courses/${FREE}/certificate`);
  assert.equal((await post("user_chipo", `/courses/${FREE}/certificate`)).id, cert.id);
  const after = (await get("user_chipo", `/courses/${FREE}`)).course;
  assert.deepEqual([after.doneCount, after.next, Boolean(after.certificateId)], [3, null, true]);
});

test("a repeated write is only done once", async () => {
  await post("user_paul", `/courses/${FREE}/start`);
  const key = randomUUID(), body = { answers: { [Q[0]]: [0] } }, send = () => call("user_paul", "POST", `/quizzes/${QUIZ}/attempts`, body, { "Idempotency-Key": key });
  const all = await Promise.all([send(), send(), send()]);
  assert.ok(all.some((r) => r.status === 200) && all.every((r) => r.status === 200 || r.body.code === "still_working"), JSON.stringify(all));
  assert.equal((await send()).body.attemptsLeft, 2);
  assert.equal((await get("user_paul", `/lessons/${lesson(112)}`)).quiz.attemptsLeft, 2);
  await refused(422, "key_reused", "user_paul", "POST", `/quizzes/${QUIZ}/attempts`, { answers: {} }, { "Idempotency-Key": key });
  // The same key from someone else is a different write.
  await post("user_chipo", `/quizzes/${QUIZ}/attempts`, body, { "Idempotency-Key": key });
  // A write that failed can be tried again with its key.
  const again = randomUUID();
  await refused(403, "not_allowed", "user_paul", "POST", `/lessons/${lesson(221)}/done`, undefined, { "Idempotency-Key": again });
  await refused(403, "not_allowed", "user_paul", "POST", `/lessons/${lesson(221)}/done`, undefined, { "Idempotency-Key": again });
});

test("quiz attempts run out", async () => {
  for (const left of [1, 0]) assert.equal((await post("user_paul", `/quizzes/${QUIZ}/attempts`, { answers: {} })).attemptsLeft, left);
  await refused(409, "no_attempts", "user_paul", "POST", `/quizzes/${QUIZ}/attempts`, { answers: {} });
});

test("paying: send, wait, confirm, undo, not found, send again", async () => {
  assert.equal((await get("user_paul", "/catalogue")).courses.find((c) => c.id === PAID).price.amount, 250);
  const checkout = await get("user_paul", `/courses/${PAID}/payment`);
  assert.deepEqual([checkout.accounts[0].number, checkout.payment], ["096 555 0101", null]);
  await refused(403, "not_allowed", "user_paul", "GET", `/lessons/${lesson(221)}`);

  const [a, b] = await Promise.all([post("user_paul", `/courses/${PAID}/payment`, sent), post("user_paul", `/courses/${PAID}/payment`, sent)]);
  assert.equal(a.id, b.id, "two taps are one payment");
  assert.equal((await post("user_paul", `/courses/${PAID}/payment`, { ...sent, reference: "MM 1" })).reference, "MM 1");
  let detail = await get("user_paul", `/courses/${PAID}`);
  assert.deepEqual([detail.course.access, detail.payment.status, detail.chapters.map((c) => c.lessons[0].locked)], ["waiting", "waiting", [false, true]]);
  assert.equal((await get("user_paul", `/courses/${PAID}/bundle`)).lessons.length, 1);

  const waiting = (await today()).payments;
  assert.deepEqual(waiting.map((p) => [p.person.name, p.courseTitle, p.payment.amount]), [["Paul Mumba", "Sell on WhatsApp", 250]]);
  const decide = (user, decision) => call(user, "POST", `/payments/${a.id}/decision`, { decision, note: null });
  for (const user of ["user_paul", "user_teacher", "user_other"]) assert.equal((await decide(user, "confirm")).status, 404, user);

  const both = await Promise.all([decide("user_owner", "confirm"), decide("user_owner", "confirm")]);
  assert.deepEqual(both.map((r) => r.body.status), ["confirmed", "confirmed"]);
  assert.equal((await get("user_paul", `/courses/${PAID}`)).course.access, "open");
  assert.equal((await get("user_paul", `/lessons/${lesson(221)}`)).title, "From hello to order");
  assert.deepEqual((await get("user_paul", "/notices")).notices.map((n) => n.type), ["payment_confirmed"]);
  assert.equal((await today()).payments.length, 0);
  assert.equal((await decide("user_owner", "notFound")).body.code, "already_decided");

  assert.equal((await decide("user_owner", "reopen")).body.status, "waiting");
  assert.equal((await get("user_paul", `/courses/${PAID}`)).course.access, "waiting");
  assert.equal((await get("user_paul", "/notices")).notices.length, 0);
  assert.equal((await decide("user_owner", "notFound")).body.status, "notFound");
  detail = await get("user_paul", `/courses/${PAID}`);
  assert.deepEqual([detail.course.access, detail.payment.status], ["waiting", "notFound"]);

  const second = await post("user_paul", `/courses/${PAID}/payment`, sent);
  assert.notEqual(second.id, a.id);
  assert.equal((await decide("user_owner", "reopen")).body.code, "already_decided", "a newer payment is waiting");
  assert.equal((await ok("user_owner", "POST", `/payments/${second.id}/decision`, { decision: "confirm", note: null })).status, "confirmed");
  await refused(409, "already_open", "user_paul", "POST", `/courses/${PAID}/payment`, sent);
});

test("one academy can't see into another", async () => {
  await refused(404, "not_found", "user_chipo", "GET", `/courses/${ELSEWHERE}`);
  await refused(404, "not_found", "user_chipo", "GET", `/lessons/${lesson(411)}`);
  await refused(404, "not_found", "user_chipo", "POST", `/courses/${ELSEWHERE}/payment`, sent);
  assert.ok(!(await get("user_chipo", "/catalogue")).courses.some((c) => c.id === ELSEWHERE));
  for (const path of ["today", "people", "courses", "people/user_chipo"]) {
    await refused(403, "not_allowed", "user_other", "GET", `/academies/org_kapiri/${path}`);
    await refused(403, "not_allowed", "user_chipo", "GET", `/academies/org_kapiri/${path}`);
  }
  await refused(403, "not_allowed", "user_other", "GET", "/academies/org_kapiri/payment-accounts");
  await refused(404, "not_found", "user_owner", "GET", "/academies/org_kapiri/people/user_other");
  await refused(404, "not_found", "user_owner", "POST", "/academies/org_kapiri/enrolments", { personId: "user_chipo", courseId: ELSEWHERE });
});

test("drafts are hidden from students and open to staff", async () => {
  await refused(404, "not_found", "user_chipo", "GET", `/courses/${DRAFT}`);
  assert.equal((await get("user_teacher", `/courses/${DRAFT}`)).chapters[0].lessons[0].locked, false);
});

test("teachers run classes but never see money", async () => {
  await post("user_grace", `/courses/${PAID}/payment`, sent);
  const [teacher, owner] = [await today("user_teacher"), await today()];
  assert.equal(teacher.payments.length, 0); assert.equal(owner.payments.length, 1);
  assert.deepEqual(teacher.classes, owner.classes);
  await refused(403, "not_allowed", "user_teacher", "GET", "/academies/org_kapiri/payment-accounts");
  await refused(403, "not_allowed", "user_teacher", "PUT", "/academies/org_kapiri/payment-accounts", { accounts: [] });
  await refused(403, "not_allowed", "user_teacher", "POST", "/academies/org_kapiri/enrolments", { personId: "user_chipo", courseId: PAID });
});

test("people: find, open, give a course", async () => {
  const people = async (q) => (await get("user_teacher", `/academies/org_kapiri/people?q=${encodeURIComponent(q)}`)).people.map((p) => p.person.name);
  assert.deepEqual(await people("chip"), ["Chipo Banda"]);
  assert.deepEqual(await people("joseph@example"), ["Joseph Zulu"]);
  assert.deepEqual(await people('zz",role.eq.x)%'), []);
  assert.deepEqual((await get("user_teacher", "/academies/org_kapiri/people?skip=50")).people, []);
  await refused(409, "payment_waiting", "user_owner", "POST", "/academies/org_kapiri/enrolments", { personId: "user_grace", courseId: PAID });
  const given = await post("user_owner", "/academies/org_kapiri/enrolments", { personId: "user_chipo", courseId: PAID });
  assert.equal(given.courses.find((c) => c.id === PAID).access, "open");
  const row = (await get("user_owner", "/academies/org_kapiri/courses")).courses.find((c) => c.id === PAID);
  assert.deepEqual([row.studentCount, row.waitingCount, row.lessonCount], [2, 1, 2]);
});

test("payment accounts are replaced as a whole", async () => {
  const path = "/academies/org_kapiri/payment-accounts", before = await get("user_owner", path);
  const next = { accounts: [{ method: "bank", name: "Kapiri Business School", number: "0012 3456" }, before.accounts[0]] };
  assert.deepEqual(await ok("user_owner", "PUT", path, next), next);
  await refused(400, "bad_request", "user_owner", "PUT", path, { accounts: [{ method: "paypal", name: "x", number: "1" }] });
  assert.deepEqual(await get("user_owner", path), next);
  await ok("user_owner", "PUT", path, before);
});

test("timetable shows only the student's own groups", async () => {
  assert.ok([6, 7].includes((await get("user_chipo", "/timetable")).classes.length));
  assert.equal((await get("user_paul", "/timetable")).classes.length, 0);
});

test("bad input is refused politely", async () => {
  await refused(404, "not_found", "user_chipo", "GET", "/courses/not-an-id");
  await refused(400, "bad_request", "user_chipo", "POST", `/courses/${PAID}/payment`, { method: "mtn" });
  await refused(400, "bad_request", "user_chipo", "POST", `/quizzes/${QUIZ}/attempts`, { answers: { x: ["a"] } });
});
