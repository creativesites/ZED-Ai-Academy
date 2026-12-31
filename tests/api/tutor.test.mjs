/** The tutor through real HTTP, with the stand-in model: a session from start to report, and who may see what. */
import test from "node:test";
import assert from "node:assert/strict";
import { get, ok, post, refused, call } from "./call.mjs";

const SCENARIO = "f0000000-0000-4000-8000-000000000001", COURSE = "c0000000-0000-4000-8000-000000000001", A = "/academies/org_kapiri/tutor";
const start = (over = {}) => ({ origin: "practice", scenarioId: SCENARIO, voice: false, ...over });
const wav = () => {
  const b = Buffer.alloc(44 + 3200);
  b.write("RIFF", 0); b.writeUInt32LE(36 + 3200, 4); b.write("WAVEfmt ", 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(16000, 24); b.writeUInt32LE(32000, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write("data", 36); b.writeUInt32LE(3200, 40);
  return b.toString("base64");
};

test("a student is offered the academy's practice and their courses", async () => {
  const home = await get("user_chipo", "/tutor");
  assert.ok(home.available);
  const mine = home.practice.find((p) => p.scenarioId === SCENARIO);
  assert.deepEqual([mine.teacher, mine.required, mine.courseTitle], ["Dr Tembo", false, "Pricing with confidence"]);
  assert.ok(home.courses.some((c) => c.courseId === COURSE));
});

test("a session: open, answer, speak, finish, and the report stays", async () => {
  const s = await post("user_chipo", "/tutor/sessions", start());
  assert.equal(s.teacher, "Dr Tembo");
  const asked = s.events.find((e) => e.type === "ask_choice");
  assert.ok(asked.checkId && asked.options.length === 2);
  assert.doesNotMatch(JSON.stringify(s), /"answer"/, "the key never leaves the server");
  const turns = `/tutor/sessions/${s.sessionId}/turns`;

  const picked = await post("user_chipo", turns, { answer: { checkId: asked.checkId, values: [asked.options[1]] } });
  assert.match(picked.heard, /compared/);
  const spoke = await post("user_chipo", turns, { audio: wav() });
  assert.equal(spoke.heard, "My price is fifty kwacha.");
  assert.ok(spoke.events.some((e) => e.type === "show_card" && e.text === "K50"));

  await refused(400, "bad_request", "user_chipo", "POST", turns, {});
  await refused(400, "bad_request", "user_chipo", "POST", turns, { audio: Buffer.from("not sound at all, just words pretending to be").toString("base64") });
  await refused(404, "not_found", "user_paul", "POST", turns, { text: "Let me in" });

  const voice = await post("user_chipo", `/tutor/sessions/${s.sessionId}/voice`, { text: "Hello." });
  assert.ok(voice.audio || voice.url);

  const report = await post("user_chipo", `/tutor/sessions/${s.sessionId}/finish`, { studentMs: 40000, teacherMs: 20000 });
  assert.equal(report.title, "Say your price");
  assert.ok(report.strengths.length && report.scores.length);
  assert.deepEqual(await get("user_chipo", `/tutor/sessions/${s.sessionId}/report`), report);
  await refused(409, "session_over", "user_chipo", "POST", turns, { text: "One more" });
  await refused(404, "not_found", "user_paul", "GET", `/tutor/sessions/${s.sessionId}/report`);

  const home = await get("user_chipo", "/tutor");
  assert.equal(home.past[0].sessionId, s.sessionId);
  assert.ok(home.practice.find((p) => p.scenarioId === SCENARIO));
});

test("going over a course, and refusals in plain words", async () => {
  const s = await post("user_chipo", "/tutor/sessions", start({ origin: "revision", scenarioId: null, courseId: COURSE }));
  assert.ok(s.events.length);
  await refused(400, "bad_request", "user_chipo", "POST", "/tutor/sessions", start({ scenarioId: null }));
  const res = await call("user_nobody", "POST", "/tutor/sessions", start());
  assert.ok([403, 404].includes(res.status), "someone outside the academy can't use its tutor");
});

test("the academy sees how it is used and sets the limits", async () => {
  await refused(403, "not_allowed", "user_chipo", "GET", A);
  const before = await get("user_teacher", A);
  assert.ok(before.sessions >= 1);
  const after = await ok("user_owner", "PUT", A, { practiceOn: false, minutesPerMonth: 30 });
  assert.deepEqual(after.settings, { practiceOn: false, minutesPerMonth: 30 });
  await refused(403, "practice_disabled", "user_chipo", "POST", "/tutor/sessions", start());
  await ok("user_owner", "PUT", A, { practiceOn: true, minutesPerMonth: 60 });
});
