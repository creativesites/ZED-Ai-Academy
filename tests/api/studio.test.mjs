/** Making courses through real HTTP: who may, what is kept, and what is never lost. */
import test from "node:test";
import assert from "node:assert/strict";
import { get, ok, post, refused } from "./call.mjs";

const T = "user_teacher", A = "/academies/org_kapiri/courses", S = "/studio";
const put = (user, path, body) => ok(user, "PUT", path, body);
const outline = (c, change) => change(c.chapters.map((ch) => ({ id: ch.id, title: ch.title, lessons: ch.lessons.map((l) => ({ id: l.id, title: l.title })) })));
const save = (l, over = {}) => ({ title: l.title, preview: l.preview, rev: l.rev, quiz: l.quiz, blocks: l.blocks.map((b) => ({ id: b.id, type: b.type, content: b.editable ? b.content : null })), ...over });
const add = (type, content) => ({ id: null, type, content });

test("a teacher makes a course from nothing and publishes it", async () => {
  let c = await post(T, A, { title: "Keeping records" });
  assert.deepEqual([c.status, c.price, c.chapters.length], ["draft", null, 1]);
  const at = `${S}/courses/${c.id}`;

  await refused(400, "bad_request", T, "PUT", `${at}/status`, { published: true });
  c = await put(T, `${at}/outline`, { removed: [], chapters: outline(c, ([one]) => [{ ...one, title: "Start", lessons: [{ id: null, title: "Why write it down" }] }, { id: null, title: "Later", lessons: [] }]) });
  assert.deepEqual(c.chapters.map((x) => [x.title, x.lessons.length]), [["Start", 1], ["Later", 0]]);
  const lessonId = c.chapters[0].lessons[0].id;
  await refused(400, "bad_request", T, "PUT", `${at}/status`, { published: true });

  c = await post(T, `${at}/practices`, { title: "Explain your book", goal: "Say what goes in it.", minutes: 5 });
  const practice = c.practices.find((p) => p.title === "Explain your book");

  let l = await get(T, `${S}/lessons/${lessonId}`);
  l = await put(T, `${S}/lessons/${lessonId}`, save(l, {
    preview: true,
    blocks: [
      add("text", { text: "# Write it down\n\nMemory is **generous** to us.\n\n- sales\n- costs" }),
      add("video", { youtube_id: "https://youtu.be/dQw4w9WgXcQ", title: "A day" }),
      add("steps", { title: "Each evening", steps: [{ title: "Count", body: "The cash." }] }),
      add("tutor_session", { scenarioId: practice.id, required: true }),
    ],
    quiz: { passMark: 50, questions: [{ id: null, text: "When do you write?", options: ["Each day", "Once a year"], right: [0], why: null }] },
  }));
  assert.deepEqual(l.blocks.map((b) => b.type), ["text", "video", "steps", "tutor_session"]);
  assert.equal(l.blocks[0].content.text, "# Write it down\n\nMemory is **generous** to us.\n\n- sales\n- costs");
  assert.equal(l.blocks[1].content.youtube_id, "dQw4w9WgXcQ");
  assert.equal(l.blocks[3].content.style, "guided_lesson");
  assert.equal(l.quiz.questions.length, 1);

  c = await put(T, at, { title: "Keeping records", description: "A book and a pencil.", amount: 120 });
  assert.deepEqual(c.price, { amount: 120, currency: "ZMW" });
  c = await put(T, `${at}/status`, { published: true });
  assert.equal(c.status, "published");
  const student = await get("user_chipo", `/courses/${c.id}`);
  assert.equal(student.course.title, "Keeping records");
  assert.equal(c.chapters[0].lessons[0].parts, 5, "four parts and the quiz");
});

test("nothing is lost by accident", async () => {
  let c = await post(T, A, { title: "Careful" });
  const at = `${S}/courses/${c.id}`;
  c = await put(T, `${at}/outline`, { removed: [], chapters: outline(c, ([one]) => [{ ...one, lessons: [{ id: null, title: "One" }, { id: null, title: "Two" }] }]) });
  await refused(409, "changed", T, "PUT", `${at}/outline`, { removed: [], chapters: outline(c, ([one]) => [{ ...one, lessons: one.lessons.slice(1) }]) });
  const [first, second] = c.chapters[0].lessons;
  c = await put(T, `${at}/outline`, { removed: [first.id], chapters: outline(c, ([one]) => [{ ...one, lessons: one.lessons.slice(1) }]) });
  assert.deepEqual(c.chapters[0].lessons.map((l) => l.id), [second.id]);

  const l = await get(T, `${S}/lessons/${second.id}`);
  const edit = save(l, { blocks: [add("text", { text: "Hello" })] });
  await put(T, `${S}/lessons/${second.id}`, edit);
  await refused(409, "changed", T, "PUT", `${S}/lessons/${second.id}`, edit);

  const now = await get(T, `${S}/lessons/${second.id}`);
  await refused(400, "bad_request", T, "PUT", `${S}/lessons/${second.id}`, save(now, { blocks: [add("video", { youtube_id: "not a link" })] }));
  assert.equal((await get(T, `${S}/lessons/${second.id}`)).rev, now.rev, "a refused save writes nothing");
});

test("a lesson students have done stays", async () => {
  const course = "c0000000-0000-4000-8000-000000000001", at = `${S}/courses/${course}`;
  const c = await get(T, at);
  const lesson = c.chapters[0].lessons[0];
  await post("user_chipo", `/lessons/${lesson.id}/done`, {}).catch(() => {});
  await refused(409, "in_use", T, "PUT", `${at}/outline`, { removed: [lesson.id], chapters: outline(c, (chs) => chs.map((ch) => ({ ...ch, lessons: ch.lessons.filter((x) => x.id !== lesson.id) }))) });
});

test("only the people who run the academy may", async () => {
  const c = await get(T, `${S}/courses/c0000000-0000-4000-8000-000000000001`);
  const lesson = c.chapters[0].lessons[0].id;
  for (const who of ["user_chipo", "user_other"]) {
    await refused(403, "not_allowed", who, "GET", `${S}/courses/${c.id}`);
    await refused(403, "not_allowed", who, "GET", `${S}/lessons/${lesson}`);
    await refused(403, "not_allowed", who, "POST", A, { title: "Mine now" });
    await refused(403, "not_allowed", who, "PUT", `${S}/courses/${c.id}/status`, { published: false });
  }
});
