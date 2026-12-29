/** A whole live class through /api/v1: planned, taught, attended and finished. Needs a fresh `npm run dev:local`. */
import test from "node:test";
import assert from "node:assert/strict";
import { get, ok, post, refused } from "./call.mjs";

const TEACHER = "user_teacher", [CHIPO, PAUL, KELVIN] = ["user_chipo", "user_paul", "user_kelvin"];
const s = (id, kind, title, minutes, more = {}) => ({ id, kind, title, minutes, slides: [], question: "", options: [], mix: false, note: "", ...more });
const PLAN = [
  s("hello", "talk", "Welcome", 5, { note: "Smile" }),
  s("costs", "slides", "Two kinds of cost", 10, { slides: [{ title: "Costs that stay", lines: ["Rent", "Salaries"] }, { title: "Costs that grow", lines: ["Flour"] }] }),
  s("vote", "poll", "Quick poll", 5, { question: "Which price?", options: ["K150", "K170", "K200"] }),
  s("try", "task", "Your turn", 10, { question: "Find your own price" }),
  s("talk", "groups", "Small groups", 10, { question: "Where does the K80 go?", mix: true }),
  s("ask", "questions", "Questions", 10), s("bye", "close", "Before you go", 5),
];
let key;
const lead = (body) => post(TEACHER, `/classes/${key}/lead`, body), act = (who, body) => post(who, `/classes/${key}/act`, body);
const here = (who, yes = true) => post(who, `/classes/${key}/here`, { here: yes });
const mark = (room, id) => room.marks.find((m) => m.id === id), seat = (live, id) => live.seats.find((x) => x.id === id);

test("a class is on both timetables, and only for the right people", async () => {
  const find = (list) => list.classes.find((c) => c.title === "Pricing workshop");
  const c = find(await get(CHIPO, "/timetable"));
  key = c.key;
  assert.equal(c.state, "planned");
  assert.equal(find(await get("user_owner", "/academies/org_kapiri/today")).key, key);
  assert.equal((await here(CHIPO)).step, null, "the waiting room works before anything is saved");
  for (const who of ["user_other", "user_brandnew"]) await refused(404, "not_found", who, "POST", `/classes/${key}/here`, { here: true });
  await refused(403, "not_allowed", CHIPO, "GET", `/classes/${key}/room`);
  await refused(404, "not_found", CHIPO, "POST", `/classes/${key.replace(/\d{10}$/, "1500000000")}/here`, { here: true });
  // The evening group's class is Chipo's, not Paul's.
  const group = (await get(CHIPO, "/timetable")).classes.find((x) => x.group);
  await refused(404, "not_found", PAUL, "POST", `/classes/${group.key}/here`, { here: true });
});

test("the plan starts ready, and an unfinished one can't be taught", async () => {
  const room = await get(TEACHER, `/classes/${key}/room`);
  assert.equal(room.canStart, true);
  assert.equal(room.plan.reduce((n, x) => n + x.minutes, 0), 60);
  const plan = (steps) => ok(TEACHER, "PUT", `/classes/${key}/plan`, { steps });
  await plan([s("p", "poll", "Poll", 5)]);
  await refused(409, "plan_unfinished", TEACHER, "POST", `/classes/${key}/lead`, { what: "start" });
  await refused(409, "class_not_on", CHIPO, "POST", `/classes/${key}/act`, { what: "hand", on: true });
  assert.deepEqual((await plan(PLAN)).plan, PLAN);
});

test("starting twice starts once, and students see where the class is", async () => {
  const [a, b] = await Promise.all([lead({ what: "start" }), lead({ what: "start" })]);
  assert.deepEqual([a.live.time.state, b.live.time.state, a.live.startedAt], ["on", "on", b.live.startedAt]);
  for (const who of [CHIPO, PAUL, KELVIN]) await here(who);
  const live = await here(CHIPO);
  assert.deepEqual([live.step.title, live.steps, live.teacher.name, live.me.mayTalk], ["Welcome", 7, "Joseph Zulu", false]);
  assert.deepEqual(live.seats.filter((x) => x.here).map((x) => x.name), ["Chipo Banda", "Kelvin Mwila", "Paul Mumba"]);
  assert.doesNotMatch(JSON.stringify(live), /@example|Smile/, "no emails, and no teacher's notes");
  assert.equal((await get(CHIPO, "/timetable")).classes[0].state, "on");
});

test("slides move every screen, and lost is only for the teacher", async () => {
  await lead({ what: "step", index: 1 });
  assert.equal((await here(PAUL)).step.slide.title, "Costs that stay");
  await lead({ what: "slide", index: 1 });
  await lead({ what: "slide", index: 9 });
  assert.equal((await here(PAUL)).step.slide.title, "Costs that grow");
  await act(CHIPO, { what: "lost", on: true });
  const paul = await act(PAUL, { what: "lost", on: true });
  assert.equal(paul.me.lost, true);
  assert.equal("lost" in seat(paul, CHIPO), false);
  assert.equal(mark(await get(TEACHER, `/classes/${key}/room`), CHIPO).lost, true);
  assert.equal(mark(await lead({ what: "again" }), CHIPO).lost, false, "saying it again clears it");
});

test("a hand goes up, they speak, and only they may", async () => {
  await act(CHIPO, { what: "hand", on: true });
  assert.equal(seat(await here(PAUL), CHIPO).hand, true);
  const room = await lead({ what: "speaker", personId: CHIPO });
  assert.deepEqual([room.live.speakerId, seat(room.live, CHIPO).hand, mark(room, CHIPO).spoke], [CHIPO, false, true]);
  assert.deepEqual([(await here(CHIPO)).me.mayTalk, (await here(PAUL)).me.mayTalk], [true, false]);
  assert.equal((await act(CHIPO, { what: "hand", on: false })).me.speaking, false);
  await refused(409, "not_here", TEACHER, "POST", `/classes/${key}/lead`, { what: "speaker", personId: "user_natasha" });
  await refused(403, "not_allowed", CHIPO, "POST", `/classes/${key}/lead`, { what: "end" });
});

test("votes stay hidden until shown, and late ones for another part are dropped", async () => {
  await lead({ what: "step", index: 2 });
  await act(CHIPO, { what: "answer", stepId: "vote", value: 0 });
  await act(CHIPO, { what: "answer", stepId: "vote", value: 1 });
  await act(PAUL, { what: "answer", stepId: "vote", value: 1 });
  await act(KELVIN, { what: "answer", stepId: "vote", value: 7 });
  const live = await act(KELVIN, { what: "answer", stepId: "costs", value: 0 });
  assert.deepEqual([live.step.tally, live.me.answer], [null, null]);
  await lead({ what: "show" });
  assert.deepEqual((await here(CHIPO)).step.tally, [0, 2, 0]);
  const room = await lead({ what: "step", index: 3 });
  assert.equal(mark(room, CHIPO).answer, null, "a new part starts clean");
  await act(PAUL, { what: "answer", stepId: "try", value: 1 });
  assert.equal(mark(await get(TEACHER, `/classes/${key}/room`), PAUL).answer, 1);
});

test("the call: one room for the class, and passes that only allow what they should", async () => {
  const claims = (t) => JSON.parse(Buffer.from(t.split(".")[1], "base64url")).video;
  const call = (who, table) => post(who, `/classes/${key}/call`, { table });
  const [t, c] = [await call(TEACHER), await call(CHIPO)];
  assert.equal(t.room, c.room);
  if (c.token) assert.deepEqual([claims(t.token).canPublish, claims(c.token).canPublish, claims(c.token).canPublishData, claims(c.token).room], [true, false, false, c.room]);
  await lead({ what: "step", index: 4 });
  const live = await here(CHIPO);
  assert.deepEqual([live.me.table, live.me.mayTalk], [0, true]);
  const g = await call(CHIPO);
  assert.equal(g.room, `${c.room}-0`);
  if (g.token) assert.equal(claims(g.token).canPublish, true);
  assert.equal((await call(CHIPO, 5)).room, g.room, "students can't choose a table");
  assert.deepEqual([(await call(TEACHER)).room, (await call(TEACHER, 0)).room], [c.room, g.room]);
  await here("user_natasha");
  assert.equal((await here("user_natasha")).me.table, 0, "someone late gets a table");
});

test("questions: quiet ones have no name, and votes count once", async () => {
  await lead({ what: "step", index: 5 });
  await act(CHIPO, { what: "ask", text: "Is a driver a fixed cost?", on: true });
  await act(PAUL, { what: "ask", text: "What if rent goes up?" });
  const find = (live, text) => live.questions.find((q) => q.text.includes(text));
  const driver = find(await here(PAUL), "driver");
  assert.deepEqual([driver.by, driver.mine, driver.votes], [null, false, 1]);
  assert.equal(find((await get(TEACHER, `/classes/${key}/room`)).live, "driver").by, null, "not even for the teacher");
  await act(PAUL, { what: "vote", questionId: driver.id, on: true });
  await act(PAUL, { what: "vote", questionId: driver.id, on: true });
  await act(CHIPO, { what: "vote", questionId: driver.id, on: true });
  assert.equal((await here(PAUL)).questions[0].votes, 2, "most votes first, and nobody votes for their own");
  await lead({ what: "answering", questionId: driver.id });
  assert.equal((await here(KELVIN)).asking, driver.id);
  const after = await lead({ what: "answered", questionId: driver.id });
  assert.deepEqual([after.live.asking, find(after.live, "driver").answered], [null, true]);
  await lead({ what: "board", text: "Rent stays the same" });
  await lead({ what: "board", text: "Oops" });
  assert.deepEqual((await lead({ what: "unboard", index: 1 })).live.board, ["Rent stays the same"]);
});

test("the plan can change ahead of the class, not behind it", async () => {
  await refused(409, "already_taught", TEACHER, "PUT", `/classes/${key}/plan`, { steps: PLAN.slice(1) });
  const more = [...PLAN.slice(0, 6), s("extra", "talk", "One more thing", 2), PLAN[6]];
  assert.equal((await ok(TEACHER, "PUT", `/classes/${key}/plan`, { steps: more })).plan.length, 8);
});

test("ending, the register, and the recap", async () => {
  await lead({ what: "step", index: 7 });
  await act(CHIPO, { what: "answer", stepId: "bye", value: 2 });
  await act(CHIPO, { what: "notes", text: "Ask about delivery" });
  await here(KELVIN, false);
  await refused(409, "class_not_over", TEACHER, "GET", `/classes/${key}/wrap`);
  await lead({ what: "end" });
  await refused(409, "class_not_on", CHIPO, "POST", `/classes/${key}/call`, {});
  assert.equal((await here(CHIPO)).time.state, "ended");
  await refused(409, "no_recap", CHIPO, "GET", `/classes/${key}/recap`);
  assert.deepEqual((await get("user_owner", "/academies/org_kapiri/today")).toFinish.map((c) => c.key), [key]);

  const wrap = await get(TEACHER, `/classes/${key}/wrap`);
  const row = (id) => wrap.register.find((r) => r.person.id === id);
  assert.deepEqual([row(CHIPO).status, row(CHIPO).sure, row(CHIPO).spoke, row(KELVIN).status], ["here", 2, true, "here"], "leaving early still counts as here");
  assert.deepEqual(wrap.log.filter((l) => l.hard).map((l) => l.title), ["Two kinds of cost"]);
  assert.deepEqual(wrap.log.find((l) => l.kind === "poll").tally, [0, 2, 0]);
  const rent = wrap.questions.find((q) => !q.answered);
  const body = { register: [{ personId: PAUL, status: "late" }], answers: [{ questionId: rent.id, text: "Then the price has to move too." }] };
  await Promise.all([post(TEACHER, `/classes/${key}/finish`, body), post(TEACHER, `/classes/${key}/finish`, body).catch(() => {})]);
  await post(TEACHER, `/classes/${key}/finish`, body);

  const recap = await get(CHIPO, `/classes/${key}/recap`);
  assert.deepEqual([recap.status, recap.notes, recap.mine[2], recap.board.length], ["here", "Ask about delivery", 1, 1]);
  assert.deepEqual([(await get(PAUL, `/classes/${key}/recap`)).status, (await get(PAUL, `/classes/${key}/recap`)).questions.find((q) => q.mine).answer], ["late", "Then the price has to move too."]);
  const notices = (await get(CHIPO, "/notices")).notices.filter((n) => n.classKey);
  assert.deepEqual(notices.map((n) => n.classKey), [key], "one recap message, however often finish is pressed");
  const t = await get(CHIPO, "/timetable");
  assert.deepEqual([t.recaps[0].key, t.classes.some((c) => c.key === key)], [key, false]);
  assert.equal((await get("user_owner", "/academies/org_kapiri/today")).toFinish.length, 0);
});
