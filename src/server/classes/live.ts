import "server-only";
import { isDeepStrictEqual } from "node:util";
import { after } from "next/server";
import { canInTenant } from "@/lib/authz/context-server";
import type {
  CallPass, ClassPlan, ClassRecap, ClassTime, ClassWrap, FinishClass, LiveAct, LiveClass, LiveLead, LiveQuestion, LiveRoom, LogRow, RegisterStatus, Seat, T,
} from "../contract";
import { must, type Db } from "../db";
import { ApiError, conflict, notAllowed, notFound } from "../errors";
import { iso } from "../shapes";
import { callPass, closeCall, roomName, setVoices, tell } from "./call";
import { occurrences } from "./occurrences";
import { canStart, classKey, dealTables, emptiest, FORGOTTEN_MS, GONE_MS, LATE_MS, problem, readKey, startingPlan, tally, tidy, type Step } from "./rules";
import { schedules } from "./timetable";

type LogEntry = { stepId: string; title: string; kind: Step["kind"]; at: string; hard: boolean; slides: Step["slides"]; question: string; options: string[] };
type Row = {
  /** Null until something has been saved about this class. */
  id: string | null;
  company_id: string; schedule_id: string; title: string; topic: string | null; group_id: string | null;
  starts_at: string; ends_at: string; status: "planned" | "on" | "ended" | "done"; plan: Step[];
  leader_id: string | null; session_id: string | null; started_at: string | null; ended_at: string | null;
  step: number; step_at: string | null; slide: number; shown: boolean; again_at: string | null;
  speaker_id: string | null; open_mics: boolean; table_count: number; question_id: string | null;
  board: string[]; log: LogEntry[];
  /** Shown next to the title. Not saved: it can be renamed. */
  group: string | null;
};
type Profile = { id: string; full_name: string | null; email: string | null; avatar_url: string | null };
type Person = { profile_id: string; joined_at: string; seen_at: string | null; hand_at: string | null; lost_at: string | null; table_no: number | null; spoke: boolean; notes: string | null };
type Answer = { step_id: string; profile_id: string; value: number };
type Question = { id: string; profile_id: string; quiet: boolean; body: string; answered_at: string | null; answer: string | null; live_class_question_votes: { profile_id: string }[] };

const PROFILE = "id, full_name, email, avatar_url";
const COLUMNS = "*, classroom_groups(name)";
const nameOf = (p: Profile | undefined) => p?.full_name?.trim() || p?.email?.split("@")[0] || "Someone";
const read = (r: Record<string, unknown>) => ({ ...r, group: (r.classroom_groups as { name: string } | null)?.name ?? null }) as unknown as Row;
const stepNow = (c: Row): Step | null => (c.status === "on" ? c.plan[c.step] ?? null : null);
const inGroups = (c: Row) => stepNow(c)?.kind === "groups";
const time = (c: Row): T<typeof ClassTime> => ({
  id: c.schedule_id, key: classKey(c.schedule_id, c.starts_at), title: c.title, academyId: c.company_id, group: c.group, topic: c.topic,
  startsAt: iso(c.starts_at), endsAt: iso(c.ends_at), state: c.status,
});

// ---- finding a class, and who may see it ----

/** The class, and whether this person teaches here. Anyone who shouldn't know about it is told it doesn't exist. */
async function find(db: Db, userId: string, key: string): Promise<{ c: Row; staff: boolean }> {
  const { scheduleId, startsAt } = readKey(key);
  const saved = await must(db.from("live_classes").select(COLUMNS).eq("schedule_id", scheduleId).eq("starts_at", startsAt.toISOString()).maybeSingle());
  const c = saved ? await stopForgotten(db, read(saved)) : await planned(db, scheduleId, startsAt);
  const gone = notFound("That class");
  if (await canInTenant("tenant.run", c.company_id, userId)) return { c, staff: true };
  const [member, inGroup] = await Promise.all([
    must(db.from("company_members").select("companies!inner(status)").eq("company_id", c.company_id).eq("profile_id", userId).eq("status", "active").maybeSingle()),
    c.group_id ? must(db.from("classroom_group_members").select("group_id").eq("group_id", c.group_id).eq("profile_id", userId).maybeSingle()) : true,
  ]);
  if (!member || (member.companies as unknown as { status: string }).status === "suspended" || !inGroup) throw gone;
  return { c, staff: false };
}

/** A class from the timetable that nobody has touched yet. */
async function planned(db: Db, scheduleId: string, startsAt: Date): Promise<Row> {
  const entry = await must(db.from("class_schedules").select("company_id, instructor_id").eq("id", scheduleId).maybeSingle());
  const rows = entry ? (await schedules(db, [entry.company_id])).filter((r) => r.id === scheduleId) : [];
  const t = occurrences(rows, startsAt, new Date(startsAt.getTime() + 1)).find((x) => Date.parse(x.startsAt) === startsAt.getTime());
  if (!t) throw notFound("That class");
  return {
    id: null, company_id: t.academyId, schedule_id: t.id, title: t.title, topic: t.topic, group_id: rows[0].groupId, group: t.group,
    starts_at: t.startsAt, ends_at: t.endsAt, status: "planned", plan: startingPlan(t), leader_id: entry!.instructor_id,
    session_id: null, started_at: null, ended_at: null, step: 0, step_at: null, slide: 0, shown: false, again_at: null, speaker_id: null,
    open_mics: false, table_count: 0, question_id: null, board: [], log: [],
  };
}

async function save(db: Db, c: Row): Promise<Row> {
  if (c.id) return c;
  const row: Partial<Row> = { ...c };
  delete row.id;
  delete row.group;
  await must(db.from("live_classes").upsert(row, { onConflict: "schedule_id,starts_at", ignoreDuplicates: true }));
  return read((await must(db.from("live_classes").select(COLUMNS).eq("schedule_id", c.schedule_id).eq("starts_at", c.starts_at).single()))!);
}
async function change(db: Db, c: Row, patch: Partial<Omit<Row, "id" | "group">>): Promise<Row> {
  await must(db.from("live_classes").update(patch).eq("id", c.id!));
  return { ...c, ...patch };
}
async function stopForgotten(db: Db, c: Row) {
  return c.status === "on" && Date.now() > Date.parse(c.ends_at) + FORGOTTEN_MS ? close(db, c, c.ends_at) : c;
}
async function close(db: Db, c: Row, at: string) {
  // A class started late and forgotten can't end before it began.
  const ended = new Date(Math.max(Date.parse(at), Date.parse(c.started_at!))).toISOString();
  const done = await change(db, c, { status: "ended", ended_at: ended, speaker_id: null, question_id: null, log: marked(c, await lostCount(db, c)) });
  if (c.session_id) {
    await must(db.from("classroom_sessions").update({ ended_at: ended, duration_seconds: Math.round((Date.parse(ended) - Date.parse(c.started_at!)) / 1000) }).eq("id", c.session_id));
  }
  return done;
}

/** Everyone who should be in the class. */
async function roster(db: Db, c: Row): Promise<Profile[]> {
  const rows = c.group_id
    ? await must(db.from("classroom_group_members").select(`profiles!inner(${PROFILE})`).eq("group_id", c.group_id).limit(500))
    : await must(db.from("company_members").select(`profiles!inner(${PROFILE})`).eq("company_id", c.company_id).eq("role", "learner").eq("status", "active").limit(500));
  return ((rows ?? []) as unknown as { profiles: Profile }[]).map((r) => r.profiles).filter((p) => p.id !== c.leader_id)
    .sort((a, b) => nameOf(a).localeCompare(nameOf(b)) || a.id.localeCompare(b.id));
}

type Inside = { people: Map<string, Person>; answers: Answer[]; questions: Question[] };
async function inside(db: Db, c: Row): Promise<Inside> {
  if (!c.id) return { people: new Map(), answers: [], questions: [] };
  const [people, answers, questions] = await Promise.all([
    must(db.from("live_class_people").select("profile_id, joined_at, seen_at, hand_at, lost_at, table_no, spoke, notes").eq("class_id", c.id)),
    must(db.from("live_class_answers").select("step_id, profile_id, value").eq("class_id", c.id).limit(10_000)),
    must(db.from("live_class_questions").select("id, profile_id, quiet, body, answered_at, answer, live_class_question_votes(profile_id)").eq("class_id", c.id).order("created_at").limit(300)),
  ]);
  return { people: new Map((people as Person[]).map((p) => [p.profile_id, p])), answers: answers as Answer[], questions: questions as Question[] };
}

const isHere = (c: Row, p: Person | undefined) => c.status === "on" && !!p?.seen_at && Date.now() - Date.parse(p.seen_at) < GONE_MS;
/** "I'm lost" lasts until the class moves on or the teacher says it again. */
const isLost = (c: Row, p: Person | undefined) => !!p?.lost_at && Date.parse(p.lost_at) > Math.max(Date.parse(c.step_at ?? c.starts_at), c.again_at ? Date.parse(c.again_at) : 0);
const isLate = (c: Row, p: Person) => !!c.started_at && Date.parse(p.joined_at) > Math.max(Date.parse(c.started_at), Date.parse(c.starts_at)) + LATE_MS;

// ---- what the apps see ----

function question(q: Question, userId: string, names: Map<string, string>): T<typeof LiveQuestion> {
  return {
    id: q.id, text: q.body, by: q.quiet ? null : names.get(q.profile_id) ?? "Someone", mine: q.profile_id === userId,
    // Whoever asked it wants it answered too.
    votes: q.live_class_question_votes.length + 1, voted: q.live_class_question_votes.some((v) => v.profile_id === userId),
    answered: !!q.answered_at, answer: q.answer,
  };
}

async function view(db: Db, c: Row, userId: string, staff: boolean) {
  const [all, now, leader] = await Promise.all([
    roster(db, c), inside(db, c),
    c.leader_id ? must(db.from("profiles").select(PROFILE).eq("id", c.leader_id).maybeSingle()) : null,
  ]);
  const step = stepNow(c), groups = inGroups(c), me = now.people.get(userId);
  const current = new Map(now.answers.filter((a) => a.step_id === step?.id).map((a) => [a.profile_id, a.value]));
  const seat = (p: Profile): T<typeof Seat> => {
    const x = now.people.get(p.id), here = isHere(c, x);
    return { id: p.id, name: nameOf(p), avatarUrl: p.avatar_url, here, hand: here && !!x?.hand_at, table: groups ? x?.table_no ?? null : null };
  };
  const names = new Map(all.map((p) => [p.id, nameOf(p)]));
  const live: T<typeof LiveClass> = {
    time: time(c), now: new Date().toISOString(), startedAt: c.started_at && iso(c.started_at),
    teacher: leader && { id: leader.id, name: nameOf(leader), avatarUrl: leader.avatar_url, here: c.status === "on", hand: false, table: null },
    speakerId: c.speaker_id, steps: c.plan.length,
    step: step && {
      id: step.id, index: c.step, kind: step.kind, title: step.title, minutes: step.minutes, startedAt: iso(c.step_at!),
      slide: step.kind === "slides" ? step.slides[c.slide] ?? null : null, question: step.question, options: step.options,
      tally: step.kind === "poll" && c.shown ? tally(step.options.length, [...current.values()]) : null,
    },
    asking: c.question_id, seats: all.map(seat), board: c.board,
    questions: now.questions.map((q) => question(q, userId, names)).sort((a, b) => b.votes - a.votes),
    me: {
      teaching: staff, answer: current.get(userId) ?? null, hand: !!me?.hand_at, lost: isLost(c, me), table: groups && !staff ? me?.table_no ?? null : null,
      speaking: c.speaker_id === userId, mayTalk: staff || c.open_mics || groups || c.speaker_id === userId, notes: me?.notes ?? "",
    },
  };
  return { live, all, now, current };
}

async function room(db: Db, c: Row, userId: string): Promise<T<typeof LiveRoom>> {
  const { live, all, now, current } = await view(db, c, userId, true);
  return {
    live, plan: c.plan, slide: c.slide, openMics: c.open_mics, tables: c.table_count,
    canStart: c.status === "planned" && canStart(c.starts_at, c.ends_at, Date.now()),
    marks: all.map(({ id }) => {
      const p = now.people.get(id);
      return { id, answer: current.get(id) ?? null, lost: isLost(c, p), spoke: !!p?.spoke, late: !!p && isLate(c, p) };
    }),
  };
}

// ---- the teacher ----

async function lead(db: Db, userId: string, key: string) {
  const { c, staff } = await find(db, userId, key);
  if (!staff) throw notAllowed("Only teachers can open this.");
  return c;
}
export const getRoom = async (db: Db, userId: string, key: string) => room(db, await lead(db, userId, key), userId);

export async function setPlan(db: Db, userId: string, key: string, plan: T<typeof ClassPlan>) {
  const c = await lead(db, userId, key), steps = tidy(plan.steps);
  if (c.status === "ended" || c.status === "done") throw conflict("class_over", "This class is over.");
  // While teaching, what has been done stays as it was.
  const taught = c.plan.slice(0, c.step + 1);
  if (c.status === "on" && !isDeepStrictEqual(steps.slice(0, taught.length), taught)) throw conflict("already_taught", "You can only change the parts still to come.");
  if (c.status === "on" && steps.some(problem)) throw conflict("plan_unfinished", "Finish the new part before adding it.");
  const next = await change(db, await save(db, c), { plan: steps });
  if (next.status === "on") news(next);
  return room(db, next, userId);
}

async function lostCount(db: Db, c: Row) {
  const { data } = await db.from("live_class_people").select("lost_at").eq("class_id", c.id!).not("lost_at", "is", null);
  return ((data ?? []) as Person[]).filter((p) => isLost(c, p)).length;
}
/** The log, with the part that is ending marked if it was hard to follow. */
const marked = (c: Row, lost: number) => (lost < 2 ? c.log : c.log.map((l) => (l.stepId === c.plan[c.step]?.id ? { ...l, hard: true } : l)));
const enter = (log: LogEntry[], s: Step, at: string): LogEntry[] =>
  log.some((l) => l.stepId === s.id) ? log : [...log, { stepId: s.id, title: s.title, kind: s.kind, at, hard: false, slides: s.slides, question: s.question, options: s.options }];

/** Every call room this class is using, before or after a change. */
const roomsOf = (...cs: Row[]) => {
  const tables = Math.max(0, ...cs.filter(inGroups).map((c) => c.table_count));
  return [roomName(cs[0].id!, null), ...Array.from({ length: tables }, (_, t) => roomName(cs[0].id!, t))];
};
/** Apps look again when told to, and every few seconds anyway. So this can fail without harm. */
const news = (c: Row, before: Row = c, to?: string[]) => after(() => tell(roomsOf(before, c), to));

/** Lets the right people speak in the main room. In small groups everyone can. */
async function giveVoices(db: Db, c: Row) {
  const students = new Set((await roster(db, c)).map((p) => p.id));
  await setVoices(roomName(c.id!, null), (id) => ({ teaching: !students.has(id), mayTalk: c.open_mics || c.speaker_id === id }));
}

async function deal(db: Db, c: Row, mix: boolean) {
  const [all, { people, answers }] = await Promise.all([roster(db, c), inside(db, c)]);
  const here = all.map((p) => p.id).filter((id) => isHere(c, people.get(id)));
  const poll = c.plan.slice(0, c.step).findLast((s) => s.kind === "poll");
  const votes = mix && poll ? new Map(answers.filter((a) => a.step_id === poll.id).map((a) => [a.profile_id, a.value])) : null;
  const { count, table } = dealTables(here, votes);
  await must(db.from("live_class_people").update({ table_no: null }).eq("class_id", c.id!));
  if (here.length) {
    await must(db.from("live_class_people").upsert(here.map((id) => ({ class_id: c.id, profile_id: id, company_id: c.company_id, table_no: table.get(id) })), { onConflict: "class_id,profile_id" }));
  }
  return change(db, c, { table_count: count });
}

export async function leadClass(db: Db, userId: string, key: string, a: T<typeof LiveLead>) {
  const c = await lead(db, userId, key), at = new Date().toISOString(), here = a.personId ?? null;
  const need = <V>(v: V | null | undefined): V => {
    if (v === null || v === undefined) throw new ApiError(400, "bad_request", "That request couldn't be read.");
    return v;
  };
  const person = (patch: Partial<Person>, id: string) => must(db.from("live_class_people").update(patch).eq("class_id", c.id!).eq("profile_id", id));

  if (a.what === "start") {
    if (c.status === "on") return room(db, c, userId);
    if (c.status !== "planned") throw conflict("class_over", "This class is over.");
    if (!canStart(c.starts_at, c.ends_at, Date.now())) {
      throw conflict("not_time", Date.now() < Date.parse(c.starts_at) ? "You can start this class from half an hour before." : "The time for this class has passed.");
    }
    if (!c.plan.length || c.plan.some(problem)) throw conflict("plan_unfinished", "Finish the plan first.");
    const saved = await save(db, c);
    const session = await must(db.from("classroom_sessions").insert({ company_id: c.company_id, schedule_id: c.schedule_id, cohort_id: c.group_id, room_name: `live-${saved.id}`, started_at: at }).select("id").single());
    // Two teachers pressing at once: one of them starts it, and both are in.
    const won = await must(db.from("live_classes").update({
      status: "on", leader_id: userId, session_id: session!.id, started_at: at, step: 0, step_at: at, slide: 0, shown: false, log: enter([], c.plan[0], at),
    }).eq("id", saved.id!).eq("status", "planned").select("id"));
    if (!won?.length) await must(db.from("classroom_sessions").delete().eq("id", session!.id));
    let on = read((await must(db.from("live_classes").select(COLUMNS).eq("id", saved.id!).single()))!);
    if (inGroups(on)) on = await deal(db, on, on.plan[0].mix);
    return room(db, on, userId);
  }
  if (c.status !== "on") throw conflict("class_not_on", c.status === "planned" ? "This class hasn't started." : "This class is over.");

  let next = c, voices = false;
  switch (a.what) {
    case "step": {
      const i = need(a.index), s = c.plan[i];
      if (!s) throw conflict("no_such_step", "That part isn't in the plan any more.");
      if (i === c.step) break;
      next = await change(db, c, {
        step: i, step_at: at, slide: 0, shown: false, again_at: null, speaker_id: null, question_id: null, log: enter(marked(c, await lostCount(db, c)), s, at),
      });
      if (s.kind === "groups") next = await deal(db, next, s.mix);
      voices = c.speaker_id !== null;
      break;
    }
    case "slide": {
      const s = stepNow(c), i = need(a.index);
      if (s?.kind === "slides" && s.slides[i]) next = await change(db, c, { slide: i });
      break;
    }
    case "show": next = await change(db, c, { shown: true }); break;
    case "again": next = await change(db, c, { again_at: at, log: marked(c, 99) }); break;
    case "speaker": {
      if (here) {
        const { people } = await inside(db, c);
        if (!isHere(c, people.get(here))) throw conflict("not_here", "They aren't in the class at the moment.");
        await person({ hand_at: null, spoke: true }, here);
      }
      next = await change(db, c, { speaker_id: here });
      voices = true;
      break;
    }
    case "lowerHand": await person({ hand_at: null }, need(here)); break;
    case "talk": next = await change(db, c, { open_mics: need(a.on) }); voices = true; break;
    case "mix": if (inGroups(c)) next = await deal(db, c, need(a.on)); break;
    case "table": if (inGroups(c)) await person({ table_no: Math.min(need(a.index), c.table_count - 1) }, need(here)); break;
    case "board": next = await change(db, c, { board: [...c.board, need(a.text)].slice(-40) }); break;
    case "unboard": next = await change(db, c, { board: c.board.filter((_, i) => i !== need(a.index)) }); break;
    case "answering": next = await change(db, c, { question_id: a.questionId ?? null }); break;
    case "answered":
      await must(db.from("live_class_questions").update({ answered_at: at }).eq("class_id", c.id!).eq("id", need(a.questionId)));
      next = await change(db, c, { question_id: null });
      break;
    case "end": next = await close(db, c, at); after(async () => { await tell(roomsOf(c)); await closeCall(roomsOf(c)); }); return room(db, next, userId);
  }
  if (voices) {
    const on = next;
    after(async () => { await giveVoices(db, on); await tell(roomsOf(c, on)); });
  } else news(next, c);
  return room(db, next, userId);
}

// ---- a student ----

export async function attend(db: Db, userId: string, key: string, here: boolean): Promise<T<typeof LiveClass>> {
  const { c, staff } = await find(db, userId, key);
  if (c.status === "on" && !staff) {
    const mine = { class_id: c.id, profile_id: userId, company_id: c.company_id };
    const before = (await must(db.from("live_class_people").select("*").match({ class_id: c.id, profile_id: userId }).maybeSingle())) as Person | null;
    if (here) {
      let table = before?.table_no ?? null;
      if (inGroups(c) && table === null) table = emptiest([...(await inside(db, c)).people.values()].map((p) => p.table_no), c.table_count);
      await must(db.from("live_class_people").upsert({ ...mine, seen_at: new Date().toISOString(), table_no: table }, { onConflict: "class_id,profile_id" }));
      if (!isHere(c, before ?? undefined)) news(c);
    } else if (before) {
      await must(db.from("live_class_people").update({ seen_at: null, hand_at: null }).match({ class_id: c.id, profile_id: userId }));
      if (c.speaker_id === userId) await must(db.from("live_classes").update({ speaker_id: null }).eq("id", c.id!).eq("speaker_id", userId));
      news(c);
    }
  }
  return (await view(db, c, userId, staff)).live;
}

export async function act(db: Db, userId: string, key: string, a: T<typeof LiveAct>): Promise<T<typeof LiveClass>> {
  const { c, staff } = await find(db, userId, key);
  if (staff) throw notAllowed("You teach here, so you can't take part as a student.");
  const mine = { class_id: c.id, profile_id: userId, company_id: c.company_id }, at = new Date().toISOString();
  const seen = (patch: Partial<Person>) => must(db.from("live_class_people").upsert({ ...mine, seen_at: at, ...patch }, { onConflict: "class_id,profile_id" }));
  if (a.what === "notes" && c.id && c.status !== "planned") {
    // Notes can still be written once the class is over, by someone who was in it.
    await must(db.from("live_class_people").update({ notes: a.text ?? "" }).match({ class_id: c.id, profile_id: userId }));
    return (await view(db, c, userId, staff)).live;
  }
  if (c.status !== "on") throw conflict("class_not_on", c.status === "planned" ? "This class hasn't started." : "This class is over.");
  let next = c, everyone = false;
  switch (a.what) {
    case "answer": {
      const s = stepNow(c), most = s?.kind === "poll" ? s.options.length : s?.kind === "task" ? 2 : s?.kind === "close" ? 3 : 0;
      // The class can move on while a finger is on the way down. Then the answer is for nothing, and that's fine.
      if (s?.id === a.stepId && a.value != null && a.value < most) {
        await must(db.from("live_class_answers").upsert({ ...mine, step_id: s!.id, value: a.value, at }, { onConflict: "class_id,step_id,profile_id" }));
        everyone = c.shown;
      }
      break;
    }
    case "hand":
      await seen({ hand_at: a.on ? at : null });
      if (!a.on && c.speaker_id === userId) {
        next = await change(db, c, { speaker_id: null });
        const on = next;
        after(() => giveVoices(db, on));
      }
      everyone = true;
      break;
    case "lost": await seen({ lost_at: a.on ? at : null }); break;
    case "ask": {
      if (!a.text) throw new ApiError(400, "bad_request", "Write your question first.");
      const { count } = await db.from("live_class_questions").select("id", { count: "exact", head: true }).match({ class_id: c.id, profile_id: userId });
      if ((count ?? 0) >= 20) throw conflict("too_many", "That's a lot of questions. Let the teacher catch up first.");
      await must(db.from("live_class_questions").insert({ ...mine, body: a.text.slice(0, 300), quiet: !!a.on }));
      everyone = true;
      break;
    }
    case "vote": {
      const q = a.questionId && await must(db.from("live_class_questions").select("id, profile_id").eq("class_id", c.id!).eq("id", a.questionId).maybeSingle());
      if (!q || q.profile_id === userId) break;
      const vote = { question_id: q.id, profile_id: userId };
      await must(a.on ? db.from("live_class_question_votes").upsert({ ...vote, company_id: c.company_id }, { onConflict: "question_id,profile_id" })
        : db.from("live_class_question_votes").delete().match(vote));
      everyone = true;
    }
  }
  news(next, c, everyone || !c.leader_id ? undefined : [c.leader_id]);
  return (await view(db, next, userId, staff)).live;
}

export async function call(db: Db, userId: string, key: string, table: number | null): Promise<T<typeof CallPass>> {
  const { c, staff } = await find(db, userId, key);
  if (c.status !== "on") throw conflict("class_not_on", "This class isn't on.");
  const [profile, me] = await Promise.all([
    must(db.from("profiles").select(PROFILE).eq("id", userId).single()),
    staff ? null : must(db.from("live_class_people").select("table_no").match({ class_id: c.id, profile_id: userId }).maybeSingle()),
  ]);
  const groups = inGroups(c), where = !groups ? null : staff ? (table !== null && table < c.table_count ? table : null) : (me?.table_no as number | null) ?? null;
  return callPass(roomName(c.id!, where), { id: userId, name: nameOf(profile as Profile) }, { teaching: staff, mayTalk: c.open_mics || where !== null || c.speaker_id === userId });
}

// ---- afterwards ----

const registerStatus = (c: Row, p: Person | undefined): T<typeof RegisterStatus> => (!p ? "away" : isLate(c, p) ? "late" : "here");
const logRows = (c: Row, answers: Answer[]): T<typeof LogRow>[] => c.log.map((l) => ({
  title: l.title, kind: l.kind, at: iso(l.at), hard: l.hard, slides: l.kind === "slides" ? l.slides : [], question: l.question, options: l.options,
  tally: l.kind === "poll" ? tally(l.options.length, answers.filter((a) => a.step_id === l.stepId).map((a) => a.value)) : [],
}));

export async function getWrap(db: Db, userId: string, key: string): Promise<T<typeof ClassWrap>> {
  const c = await lead(db, userId, key);
  if (c.status !== "ended" && c.status !== "done") throw conflict("class_not_over", "This class isn't over yet.");
  const [all, { people, answers, questions }] = await Promise.all([roster(db, c), inside(db, c)]);
  const names = new Map(all.map((p) => [p.id, nameOf(p)])), closing = c.log.findLast((l) => l.kind === "close")?.stepId;
  return {
    time: time(c), startedAt: iso(c.started_at!), endedAt: iso(c.ended_at!), board: c.board, log: logRows(c, answers),
    questions: questions.map((q) => question(q, userId, names)).sort((a, b) => b.votes - a.votes),
    register: all.map((p) => ({
      person: { id: p.id, name: nameOf(p), avatarUrl: p.avatar_url, here: people.has(p.id), hand: false, table: null },
      status: registerStatus(c, people.get(p.id)), spoke: !!people.get(p.id)?.spoke,
      sure: answers.find((a) => a.profile_id === p.id && a.step_id === closing)?.value ?? null,
    })),
  };
}

const SITE_STATUS = { here: "present", late: "late", away: "absent" } as const;
export async function finish(db: Db, userId: string, key: string, body: T<typeof FinishClass>) {
  const c = await lead(db, userId, key);
  if (c.status === "done") return { ok: true };
  if (c.status !== "ended") throw conflict("class_not_over", "End the class first.");
  const [all, { people }] = await Promise.all([roster(db, c), inside(db, c)]);
  const said = new Map(body.register.map((r) => [r.personId, r.status]));
  const register = all.map((p) => ({ id: p.id, status: said.get(p.id) ?? registerStatus(c, people.get(p.id)) }));
  const date = new Date(Date.parse(c.starts_at) + 2 * 3_600_000).toISOString().slice(0, 10); // Zambia
  if (register.length) {
    await must(db.from("student_attendance").upsert(register.map((r) => ({
      company_id: c.company_id, schedule_id: c.schedule_id, profile_id: r.id, session_id: c.session_id, date, status: SITE_STATUS[r.status],
    })), { onConflict: "schedule_id,profile_id,date" }));
  }
  for (const a of body.answers) await must(db.from("live_class_questions").update({ answer: a.text, answered_at: new Date().toISOString() }).eq("class_id", c.id!).eq("id", a.questionId));
  // Only the one who finishes it sends the recap.
  const won = await must(db.from("live_classes").update({ status: "done" }).eq("id", c.id!).eq("status", "ended").select("id"));
  if (won?.length && register.length) {
    await must(db.from("notifications").insert(register.map((r) => ({
      user_id: r.id, type: "class_recap", title: `Recap: ${c.topic ?? c.title}`, data: { classKey: classKey(c.schedule_id, c.starts_at) },
      body: r.status === "away" ? "You missed this one. Here's what the class did." : "What the class did, and your notes.",
    }))));
  }
  return { ok: true };
}

export async function getRecap(db: Db, userId: string, key: string): Promise<T<typeof ClassRecap>> {
  const { c } = await find(db, userId, key);
  if (c.status !== "done") throw conflict("no_recap", "The recap isn't ready yet.");
  const [{ live }, { people, answers }, mark] = await Promise.all([
    view(db, c, userId, false), inside(db, c),
    must(db.from("student_attendance").select("status").match({ schedule_id: c.schedule_id, profile_id: userId, session_id: c.session_id }).maybeSingle()),
  ]);
  const status = Object.entries(SITE_STATUS).find(([, s]) => s === mark?.status)?.[0] as T<typeof RegisterStatus> | undefined;
  return {
    time: live.time, teacher: live.teacher?.name ?? null, startedAt: iso(c.started_at!), endedAt: iso(c.ended_at!), board: c.board,
    status: status ?? registerStatus(c, people.get(userId)), notes: live.me.notes, log: logRows(c, answers),
    mine: c.log.map((l) => answers.find((a) => a.profile_id === userId && a.step_id === l.stepId)?.value ?? null),
    questions: live.questions.filter((q) => q.mine || q.answered),
  };
}
