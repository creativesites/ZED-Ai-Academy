/** The timetable and past registers through real HTTP: who may change them, who hears about it, and what survives. */
import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { get, ok, post, refused } from "./call.mjs";

const TEACHER = "user_teacher", CHIPO = "user_chipo", PAUL = "user_paul", GROUP = "91000000-0000-4000-8000-000000000001";
const TIMETABLE = "/academies/org_kapiri/timetable", REGISTERS = "/academies/org_kapiri/registers", VISIT = "99000000-0000-4000-8000-000000000001";
const DAY = 86_400_000, name = `Bookkeeping ${Date.now() % 1e6}`;
const zambia = (t) => new Date(t + 2 * 3_600_000), weekday = (t) => zambia(t).getUTCDay() || 7, date = (t) => zambia(t).toISOString().slice(0, 10);
const draft = (over = {}) => ({ title: name, topic: null, groupId: null, teacherId: TEACHER, weekday: null, date: null, start: "10:00", end: "11:30", ...over });
const news = async (who) => (await get(who, "/notices")).notices.filter((n) => n.title.includes(name)).map((n) => [n.title, n.body]);
const mine = async (who) => (await get(who, "/timetable")).classes.filter((c) => c.title.startsWith(name));

test("only staff of the academy can see or change it", async () => {
  const [entry] = (await get(TEACHER, TIMETABLE)).entries, register = (await get(TEACHER, REGISTERS)).registers.find((r) => r.id === VISIT);
  const soon = draft({ weekday: 1 });
  for (const who of [CHIPO, "user_other", "user_nobody"]) {
    await refused(403, "not_allowed", who, "GET", TIMETABLE);
    await refused(403, "not_allowed", who, "POST", TIMETABLE, soon);
    await refused(403, "not_allowed", who, "GET", `/entries/${entry.id}`);
    await refused(403, "not_allowed", who, "PUT", `/entries/${entry.id}`, soon);
    await refused(403, "not_allowed", who, "DELETE", `/entries/${entry.id}`);
    await refused(403, "not_allowed", who, "POST", `/classes/${entry.next.key}/off`, { off: true });
    await refused(403, "not_allowed", who, "GET", REGISTERS);
    await refused(403, "not_allowed", who, "GET", `/registers/${register.id}`);
    await refused(403, "not_allowed", who, "PUT", `/registers/${register.id}`, { marks: [] });
  }
  await refused(404, "not_found", TEACHER, "GET", `/entries/${randomUUID()}`);
  await refused(403, "not_allowed", TEACHER, "GET", "/registers/99000000-0000-4000-8000-000000000003");
});

test("a weekly class: made, planned, called off, moved and removed", async () => {
  const day = Date.now() + 2 * DAY, before = (await news(CHIPO)).length;
  const { entry, coming } = await post(TEACHER, TIMETABLE, draft({ weekday: weekday(day), topic: "Cash in, cash out" }));
  assert.deepEqual([entry.weekday, entry.date, entry.start, entry.end, entry.teacher.name], [weekday(day), null, "10:00", "11:30", "Joseph Zulu"]);
  assert.equal(coming.length, 4);
  assert.equal(coming[0].time.startsAt.slice(0, 16), `${date(day)}T08:00`, "10:00 in Zambia");
  assert.equal((await get(TEACHER, TIMETABLE)).entries.filter((e) => e.id === entry.id).length, 1);
  assert.equal((await mine(CHIPO)).length, 1);
  const told = (await news(CHIPO))[0];
  assert.equal((await news(CHIPO)).length, before + 1);
  assert.match(told[1], /^Every \w+day, 10:00 to 11:30\.$/);
  assert.deepEqual(await news(TEACHER), [], "whoever did it isn't told");

  // A plan for the second one, and the first is off.
  const steps = [{ id: "a", kind: "talk", title: "Bring receipts", minutes: 90, slides: [], question: "", options: [], mix: false, note: "" }];
  await ok(TEACHER, "PUT", `/classes/${coming[1].time.key}/plan`, { steps });
  const off = await post(TEACHER, `/classes/${coming[0].time.key}/off`, { off: true });
  assert.deepEqual(off.coming.map((c) => c.off), [true, false, false, false]);
  assert.equal(off.entry.next.key, coming[1].time.key);
  assert.deepEqual(await mine(CHIPO), []);
  await refused(404, "not_found", CHIPO, "POST", `/classes/${coming[0].time.key}/here`, { here: true });
  assert.match((await news(CHIPO))[0].join(" "), /^No .* this time The class on .* is off\.$/);
  const heard = (await news(CHIPO)).length;
  await post(TEACHER, `/classes/${coming[0].time.key}/off`, { off: true });
  assert.equal((await news(CHIPO)).length, heard, "said once");
  await post(TEACHER, `/classes/${coming[0].time.key}/off`, { off: false });
  assert.equal((await mine(CHIPO)).length, 1);
  assert.equal((await get(TEACHER, `/classes/${coming[0].time.key}/room`)).plan.length, 4, "it still has a plan to start from");
  await refused(409, "past", TEACHER, "POST", `/classes/${entry.id}~1500000000/off`, { off: true });

  // An hour later. The plan goes with it.
  const moved = await ok(TEACHER, "PUT", `/entries/${entry.id}`, draft({ weekday: weekday(day), start: "11:00", end: "12:30" }));
  assert.equal((await get(TEACHER, `/classes/${moved.coming[1].time.key}/room`)).plan[0].title, "Bring receipts");
  await refused(404, "not_found", TEACHER, "GET", `/classes/${coming[1].time.key}/room`);
  assert.match((await news(CHIPO))[0].join(" "), /has moved Now every \w+day, 11:00 to 12:30\.$/);
  const quiet = (await news(CHIPO)).length;
  await ok(TEACHER, "PUT", `/entries/${entry.id}`, draft({ weekday: weekday(day), start: "11:00", end: "12:30", topic: "Receipts" }));
  assert.equal((await news(CHIPO)).length, quiet, "a new topic is not news");

  await ok(TEACHER, "DELETE", `/entries/${entry.id}`);
  assert.deepEqual(await mine(CHIPO), []);
  await refused(404, "not_found", TEACHER, "GET", `/classes/${moved.coming[1].time.key}/room`);
  assert.match((await news(CHIPO))[0][0], /has stopped$/);
});

test("a class that happens once, for one group", async () => {
  const day = date(Date.now() + 3 * DAY);
  const { entry, coming } = await post(TEACHER, TIMETABLE, draft({ date: day, groupId: GROUP, start: "22:30", end: "00:30" }));
  assert.deepEqual([entry.date, entry.start, entry.end, entry.group, coming], [day, "22:30", "00:30", "Evening group", []]);
  assert.equal(Date.parse(entry.next.endsAt) - Date.parse(entry.next.startsAt), 2 * 3_600_000, "past midnight");
  assert.deepEqual([(await mine(CHIPO)).length, (await mine(PAUL)).length], [1, 0]);
  assert.ok(!(await news(PAUL)).some(([, body]) => body.includes("22:30")));
  await ok(TEACHER, "DELETE", `/entries/${entry.id}`);
  assert.match((await news(CHIPO))[0][0], /is off$/);

  const bad = (over) => ["POST", TIMETABLE, draft(over)];
  await refused(409, "past", TEACHER, ...bad({ date: date(Date.now() - 2 * DAY) }));
  await refused(409, "too_long", TEACHER, ...bad({ weekday: 1, end: "09:00" }));
  await refused(409, "not_a_teacher", TEACHER, ...bad({ weekday: 1, teacherId: PAUL }));
  await refused(400, "bad_request", TEACHER, ...bad({}));
  await refused(400, "bad_request", TEACHER, ...bad({ weekday: 1, date: day }));
  await refused(400, "bad_request", TEACHER, ...bad({ weekday: 1, start: "25:00" }));
  await refused(403, "not_allowed", TEACHER, ...bad({ weekday: 1, groupId: randomUUID() }));
});

test("registers can be read, corrected, and outlive the timetable", async () => {
  const row = async () => (await get(TEACHER, REGISTERS)).registers.find((r) => r.id === VISIT);
  assert.deepEqual([(await row()).title, (await row()).here, (await row()).late, (await row()).away], ["Shop visit", 1, 1, 1]);
  const people = Object.fromEntries((await get(TEACHER, `/registers/${VISIT}`)).people.map((p) => [p.person.id, p.status]));
  assert.deepEqual([people[CHIPO], people[PAUL], people.user_kelvin, people.user_natasha], ["here", "away", "late", null]);
  const saved = await ok(TEACHER, "PUT", `/registers/${VISIT}`, { marks: [{ personId: PAUL, status: "here" }, { personId: "user_natasha", status: "late" }, { personId: "user_other", status: "here" }] });
  assert.deepEqual([saved.register.here, saved.register.late, saved.register.away], [2, 2, 0], "and nobody from outside gets in");

  await ok(TEACHER, "DELETE", "/entries/92000000-0000-4000-8000-000000000020");
  assert.deepEqual([(await row()).title, (await row()).here], ["Shop visit", 2], "the register is still there");
  await ok(TEACHER, "PUT", `/registers/${VISIT}`, { marks: [{ personId: PAUL, status: "away" }, { personId: "user_natasha", status: "here" }] });
  const { attendance } = await get(TEACHER, `/academies/org_kapiri/people/${PAUL}`);
  assert.ok(attendance.latest.some((c) => c.registerId === VISIT && c.title === "Shop visit" && c.status === "away"));
  const older = await get(TEACHER, `${REGISTERS}?before=${encodeURIComponent((await row()).at)}`);
  assert.ok(!older.registers.some((r) => r.id === VISIT));
});
