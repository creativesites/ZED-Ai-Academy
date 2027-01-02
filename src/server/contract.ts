/**
 * The /api/v1 contract: every request and response the apps can make. This file is the source of truth.
 * `npm run contract` writes contracts/openapi.json and the Dart client from it, and the tests fail if they drift.
 * Installed apps can't be rolled back, so only ever add to a response. Never rename or remove a field in v1.
 */
import { z } from "zod";

const id = z.string().min(1).max(64);
const uuid = z.uuid();
const text = (max: number) => z.string().trim().min(1).max(max);
const when = z.iso.datetime({ offset: true });

export const ApiErrorBody = z.object({
  code: z.string(),
  /** Plain words, ready to show. */
  message: z.string(),
}).meta({ id: "ApiErrorBody" });

export const Ok = z.object({ ok: z.boolean() }).meta({ id: "Ok" });

export const AppConfig = z.object({
  /** Older apps must update before they can carry on. */
  minVersion: z.string(),
  /** False in store versions: those show what someone already has and sell nothing. */
  selling: z.boolean(),
  /** False until a payment gateway is connected. Then money is sent by hand and the academy confirms it. */
  gateway: z.boolean(),
  liveClass: z.boolean(),
}).meta({ id: "AppConfig" });

export const AcademyRef = z.object({
  id, slug: z.string(), name: z.string(),
  logoUrl: z.string().nullable(),
  tint: z.string().nullable(),
}).meta({ id: "AcademyRef" });

export const Membership = z.object({
  academy: AcademyRef,
  role: z.enum(["owner", "admin", "teacher", "student"]),
}).meta({ id: "Membership" });

export const Me = z.object({
  id, name: z.string().nullable(), email: z.string().nullable(), avatarUrl: z.string().nullable(),
  memberships: z.array(Membership),
}).meta({ id: "Me" });

export const Price = z.object({ amount: z.number(), currency: z.string() }).meta({ id: "Price" });
export const LessonRef = z.object({ id, title: z.string() }).meta({ id: "LessonRef" });

export const Access = z.enum(["open", "waiting", "none"]);

export const CourseCard = z.object({
  id, slug: z.string(), title: z.string(),
  description: z.string().nullable(),
  coverUrl: z.string().nullable(),
  level: z.string().nullable(),
  academy: AcademyRef,
  /** Null means free. */
  price: Price.nullable(),
  access: Access,
  lessonCount: z.int(), doneCount: z.int(),
  next: LessonRef.nullable(),
  certificateId: z.string().nullable(),
}).meta({ id: "CourseCard" });

export const PaymentMethod = z.enum(["mtn", "airtel", "zamtel", "bank", "cash"]);

export const Payment = z.object({
  id, courseId: id, amount: z.number(), currency: z.string(),
  method: PaymentMethod.nullable(),
  phone: z.string().nullable(),
  reference: z.string().nullable(),
  status: z.enum(["waiting", "confirmed", "notFound"]),
  note: z.string().nullable(),
  sentAt: when,
}).meta({ id: "Payment" });

export const LessonRow = z.object({
  id, title: z.string(), done: z.boolean(), locked: z.boolean(),
}).meta({ id: "LessonRow" });
export const Chapter = z.object({ id, title: z.string(), lessons: z.array(LessonRow) }).meta({ id: "Chapter" });

export const CourseDetail = z.object({
  course: CourseCard,
  chapters: z.array(Chapter),
  payment: Payment.nullable(),
}).meta({ id: "CourseDetail" });

export const Block = z.object({
  id, type: z.string(),
  /** Its shape depends on the type. The app shows a link to the website for a type it doesn't know. */
  content: z.record(z.string(), z.unknown()),
}).meta({ id: "Block" });

export const Question = z.object({
  id, text: z.string(), options: z.array(z.string()),
  /** More than one option is right. */
  several: z.boolean(),
}).meta({ id: "Question" });

export const Quiz = z.object({
  id, title: z.string(), passMark: z.int(),
  /** Null means no limit. */
  attemptsLeft: z.int().nullable(),
  passed: z.boolean(), bestScore: z.int().nullable(),
  questions: z.array(Question),
}).meta({ id: "Quiz" });

export const Lesson = z.object({
  id, courseId: id, title: z.string(), done: z.boolean(),
  /** A required session with the tutor comes before this lesson can be finished. */
  needsTutor: z.boolean(),
  blocks: z.array(Block),
  quiz: Quiz.nullable(),
}).meta({ id: "Lesson" });

export const CourseBundle = z.object({ detail: CourseDetail, lessons: z.array(Lesson) }).meta({ id: "CourseBundle" });

export const QuizAnswer = z.object({ questionId: id, right: z.array(z.int()), why: z.string().nullable() }).meta({ id: "QuizAnswer" });
export const QuizResult = z.object({
  score: z.int(), passed: z.boolean(),
  attemptsLeft: z.int().nullable(),
  lessonDone: z.boolean(),
  /** Empty until the student has passed or has no attempts left. */
  answers: z.array(QuizAnswer),
}).meta({ id: "QuizResult" });

export const PaymentAccount = z.object({
  method: PaymentMethod, name: text(80), number: text(60),
}).meta({ id: "PaymentAccount" });

export const Checkout = z.object({
  price: Price, accounts: z.array(PaymentAccount), payment: Payment.nullable(),
}).meta({ id: "Checkout" });

export const PaymentRequest = z.object({
  method: PaymentMethod,
  phone: z.string().trim().max(20).nullable(),
  reference: z.string().trim().max(60).nullable(),
}).meta({ id: "PaymentRequest" });

export const Certificate = z.object({ id, courseId: id, issuedAt: when, url: z.string() }).meta({ id: "Certificate" });

export const ClassTime = z.object({
  id, title: z.string(), academyId: id,
  group: z.string().nullable(), topic: z.string().nullable(),
  startsAt: when, endsAt: when,
  /** Names this one class, not the weekly entry. Used in every /classes path. */
  key: z.string(),
  /** ended: over, but the teacher hasn't finished the register. done: there is a recap. */
  state: z.enum(["planned", "on", "ended", "done"]),
}).meta({ id: "ClassTime" });

export const Notice = z.object({
  id, type: z.string(), title: z.string(), body: z.string().nullable(),
  courseId: z.string().nullable(), read: z.boolean(), at: when,
  /** Opens this class's recap. */
  classKey: z.string().nullable(),
  /** Opens this homework. */
  homeworkId: z.string().nullable(),
  /** Opens this room. */
  roomId: z.string().nullable(),
}).meta({ id: "Notice" });

export const PersonRef = z.object({
  id, name: z.string(), email: z.string().nullable(), avatarUrl: z.string().nullable(),
}).meta({ id: "PersonRef" });

export const PaymentToDecide = z.object({
  payment: Payment, person: PersonRef, courseTitle: z.string(),
}).meta({ id: "PaymentToDecide" });

export const Today = z.object({
  /** Always empty for teachers, who don't handle money. */
  payments: z.array(PaymentToDecide),
  classes: z.array(ClassTime),
  /** Classes that are over, with a register to check. */
  toFinish: z.array(ClassTime),
  /** Answers to homework that nobody has marked yet. */
  toMark: z.int(),
}).meta({ id: "Today" });

export const AcademyCourse = z.object({
  id, title: z.string(), status: z.enum(["draft", "published", "archived"]),
  price: Price.nullable(), lessonCount: z.int(), studentCount: z.int(), waitingCount: z.int(),
}).meta({ id: "AcademyCourse" });

export const PersonRow = z.object({
  person: PersonRef, role: z.enum(["owner", "admin", "teacher", "student"]), courseCount: z.int(),
}).meta({ id: "PersonRow" });
export const PeoplePage = z.object({ people: z.array(PersonRow), total: z.int() }).meta({ id: "PeoplePage" });

export const PersonCourse = z.object({
  id, title: z.string(), access: Access, lessonCount: z.int(), doneCount: z.int(),
}).meta({ id: "PersonCourse" });
export const RegisterStatus = z.enum(["here", "late", "away"]);
export const RegisterMark = z.object({ personId: id, status: RegisterStatus }).meta({ id: "RegisterMark" });
export const PersonAttendance = z.object({
  here: z.int(), late: z.int(), away: z.int(),
  /** Newest first. */
  latest: z.array(z.object({
    /** Null when the website didn't say which class it was. */
    registerId: z.string().nullable(),
    title: z.string(), at: when, status: RegisterStatus,
  }).meta({ id: "AttendedClass" })),
}).meta({ id: "PersonAttendance" });
export const PersonDetail = z.object({ row: PersonRow, courses: z.array(PersonCourse), attendance: PersonAttendance }).meta({ id: "PersonDetail" });

export const CourseList = z.object({ courses: z.array(CourseCard) }).meta({ id: "CourseList" });
export const AcademyCourseList = z.object({ courses: z.array(AcademyCourse) }).meta({ id: "AcademyCourseList" });
export const NoticeList = z.object({ notices: z.array(Notice) }).meta({ id: "NoticeList" });
export const ClassList = z.object({
  classes: z.array(ClassTime),
  /** Finished in the last two weeks, newest first. Each has a recap. */
  recaps: z.array(ClassTime),
}).meta({ id: "ClassList" });
export const PaymentAccounts = z.object({ accounts: z.array(PaymentAccount).max(10) }).meta({ id: "PaymentAccounts" });
export const QuizAttempt = z.object({
  answers: z.record(z.string(), z.array(z.int().min(0).max(50)).max(20)),
}).meta({ id: "QuizAttempt" });
export const PaymentDecision = z.object({
  /** reopen undoes either of the others. */
  decision: z.enum(["confirm", "notFound", "reopen"]),
  note: z.string().trim().max(300).nullable(),
}).meta({ id: "PaymentDecision" });
export const GiveCourse = z.object({ personId: id, courseId: uuid }).meta({ id: "GiveCourse" });

// ---- Files and homework ----

/** Something to open. Its address stops working after a few hours, so get the page again rather than keep it. */
export const FileRef = z.object({
  /** The same for as long as the file is the same, so a copy on the device can be reused. */
  key: z.string(),
  name: z.string(), size: z.int(), url: z.string(),
}).meta({ id: "FileRef" });

export const UploadRequest = z.object({
  academyId: id,
  /** answer: a student's homework. message: anyone in the academy. The others are for staff. */
  use: z.enum(["answer", "homework", "file", "message"]),
  name: text(200), size: z.int().min(1).max(50 * 1024 * 1024),
}).meta({ id: "UploadRequest" });
/** Where to PUT the bytes, with this content type. Then send `path` with whatever the file belongs to. */
export const Upload = z.object({ path: z.string(), url: z.string(), type: z.string() }).meta({ id: "Upload" });
export const Uploaded = z.object({ path: z.string().min(1).max(500), name: text(200) }).meta({ id: "Uploaded" });
const link = z.string().trim().max(1000).regex(/^https?:\/\/[^\s]+$/i);

export const Group = z.object({ id, name: z.string(), count: z.int() }).meta({ id: "Group" });
export const GroupList = z.object({ groups: z.array(Group) }).meta({ id: "GroupList" });

export const FileKind = z.enum(["document", "slides", "sheet", "picture", "video", "audio", "link", "other"]);
export const ClassFile = z.object({
  id, academyId: id, title: z.string(), note: z.string().nullable(),
  folder: z.string().nullable(),
  /** Null when it is for everyone. */
  group: z.string().nullable(), groupId: z.string().nullable(),
  kind: FileKind, pinned: z.boolean(),
  /** False while only staff can see it. */
  shared: z.boolean(),
  at: when,
  /** One of these two. */
  file: FileRef.nullable(), link: z.string().nullable(),
  /** The academy wants each student to say they have read it. */
  mustConfirm: z.boolean(), confirmed: z.boolean(),
}).meta({ id: "ClassFile" });
export const ClassFileList = z.object({ files: z.array(ClassFile) }).meta({ id: "ClassFileList" });
export const ClassFileDraft = z.object({
  title: text(200), note: z.string().trim().max(1000).nullable(), folder: z.string().trim().max(60).nullable(),
  groupId: uuid.nullable(), pinned: z.boolean(), shared: z.boolean(),
  /** A new file or link. Both null keeps what is there. */
  upload: Uploaded.nullable(), link: link.nullable(),
}).meta({ id: "ClassFileDraft" });

/** A place in an academy where people write to each other. */
export const Room = z.object({
  id, academyId: id, academy: z.string(), name: z.string(), about: z.string().nullable(),
  /** Null when it is for everyone in the academy. */
  group: z.string().nullable(), groupId: z.string().nullable(),
  /** 100 means 100 or more. */
  unread: z.int(),
  last: z.object({ by: z.string(), mine: z.boolean(), text: z.string(), at: when }).meta({ id: "LastSaid" }).nullable(),
}).meta({ id: "Room" });
export const RoomList = z.object({ rooms: z.array(Room) }).meta({ id: "RoomList" });
export const RoomDraft = z.object({ name: text(60), about: z.string().trim().max(300).nullable(), groupId: uuid.nullable() }).meta({ id: "RoomDraft" });

/** No email here: students see each other's messages. */
export const Author = z.object({ id, name: z.string(), avatarUrl: z.string().nullable(), staff: z.boolean() }).meta({ id: "Author" });
export const Message = z.object({
  id, by: Author, mine: z.boolean(), canRemove: z.boolean(),
  /** Written by someone this person blocked. What it said is not sent. */
  blocked: z.boolean(), text: z.string(), files: z.array(FileRef),
  replyTo: z.object({ id, by: z.string(), text: z.string() }).meta({ id: "Quoted" }).nullable(), at: when,
}).meta({ id: "Message" });
export const MessagePage = z.object({
  room: Room,
  /** Oldest first. */
  messages: z.array(Message),
  /** There are more before these. Ask with `before` set to the first one's id. */
  more: z.boolean(),
  /** Changes when anything in the room does. */
  stamp: z.string(),
}).meta({ id: "MessagePage" });
export const RoomStamp = z.object({ stamp: z.string() }).meta({ id: "RoomStamp" });
export const MessageDraft = z.object({
  text: z.string().trim().max(4000), replyTo: uuid.nullable(), uploads: z.array(Uploaded).max(4),
}).meta({ id: "MessageDraft" });
export const ReadUpTo = z.object({ messageId: uuid }).meta({ id: "ReadUpTo" });

export const HomeworkState = z.enum(["todo", "sent", "again", "marked"]);
export const Homework = z.object({
  id, title: z.string(), academyId: id, group: z.string().nullable(),
  dueAt: when, points: z.int(),
  /** again: the teacher asked for another try. */
  state: HomeworkState, grade: z.number().nullable(),
}).meta({ id: "Homework" });
export const HomeworkList = z.object({ homework: z.array(Homework) }).meta({ id: "HomeworkList" });

/** What good work looks like. */
export const Criterion = z.object({ title: z.string().trim().max(120), points: z.int().min(0).max(1000), note: z.string().trim().max(300).nullable() }).meta({ id: "Criterion" });
/** What students may send. Words are always allowed. */
export const Accepts = z.enum(["file", "link", "both"]);
export const Answer = z.object({
  id, text: z.string().nullable(), link: z.string().nullable(), file: FileRef.nullable(),
  sentAt: when, late: z.boolean(), state: HomeworkState,
  grade: z.number().nullable(), feedback: z.string().nullable(), markedAt: when.nullable(),
}).meta({ id: "Answer" });
export const HomeworkPage = z.object({
  homework: Homework, text: z.string().nullable(), files: z.array(FileRef), criteria: z.array(Criterion), accepts: Accepts,
  answer: Answer.nullable(),
}).meta({ id: "HomeworkPage" });
export const AnswerDraft = z.object({
  text: z.string().trim().max(10_000).nullable(), link: link.nullable(), upload: Uploaded.nullable(),
  /** Send again with the file that is already there. */
  keepFile: z.boolean(),
}).meta({ id: "AnswerDraft" });

export const HomeworkRow = z.object({
  id, title: z.string(), group: z.string().nullable(), groupId: z.string().nullable(), dueAt: when, points: z.int(),
  studentCount: z.int(), sentCount: z.int(), toMarkCount: z.int(),
  /** False while only staff can see it. */
  shared: z.boolean(),
}).meta({ id: "HomeworkRow" });
export const HomeworkRowList = z.object({ homework: z.array(HomeworkRow) }).meta({ id: "HomeworkRowList" });
export const StudentAnswer = z.object({ person: PersonRef, answer: Answer.nullable() }).meta({ id: "StudentAnswer" });
export const MarkingPage = z.object({
  row: HomeworkRow, text: z.string().nullable(), files: z.array(FileRef), criteria: z.array(Criterion), accepts: Accepts,
  /** Everyone it was set for, by name. */
  answers: z.array(StudentAnswer),
}).meta({ id: "MarkingPage" });
export const HomeworkDraft = z.object({
  title: text(200), text: z.string().trim().max(10_000).nullable(), groupId: uuid.nullable(), dueAt: when,
  shared: z.boolean(), points: z.int().min(1).max(1000), accepts: Accepts, criteria: z.array(Criterion).max(12),
  /** Keys of files to keep, and new ones. */
  keep: z.array(z.string().max(64)).max(10), uploads: z.array(Uploaded).max(10),
}).meta({ id: "HomeworkDraft" });
export const Mark = z.object({
  /** Null only when asking for another try. */
  grade: z.number().min(0).max(1000).nullable(),
  feedback: z.string().trim().max(4000).nullable(), again: z.boolean(),
}).meta({ id: "Mark" });

// ---- Live class ----

export const Slide = z.object({
  title: z.string().trim().max(120),
  lines: z.array(z.string().trim().max(200)).max(8),
}).meta({ id: "Slide" });

/**
 * One part of a class plan.
 * talk: the teacher. slides: `slides`. poll: `question` and `options`. task: `question` is what to do.
 * groups: `question` is what to talk about. questions: the class's own. close: how sure everyone feels.
 */
export const StepKind = z.enum(["talk", "slides", "poll", "task", "groups", "questions", "close"]);
export const PlanStep = z.object({
  id: z.string().regex(/^[\w-]{1,40}$/), kind: StepKind,
  title: z.string().trim().max(60), minutes: z.int().min(1).max(180),
  slides: z.array(Slide).max(40),
  question: z.string().trim().max(200),
  options: z.array(z.string().trim().max(60)).max(6),
  /** Groups only: put people who voted differently together. */
  mix: z.boolean(),
  /** Only the teacher sees this. */
  note: z.string().trim().max(500),
}).meta({ id: "PlanStep" });
export const ClassPlan = z.object({ steps: z.array(PlanStep).max(30) }).meta({ id: "ClassPlan" });

/** Someone in a class. No email: students see this too. */
export const Seat = z.object({
  id, name: z.string(), avatarUrl: z.string().nullable(),
  here: z.boolean(), hand: z.boolean(),
  /** Counts from 0. Null outside small groups. */
  table: z.int().nullable(),
}).meta({ id: "Seat" });

export const LiveQuestion = z.object({
  id, text: z.string(),
  /** Null when it was asked quietly. */
  by: z.string().nullable(),
  mine: z.boolean(), votes: z.int(), voted: z.boolean(), answered: z.boolean(), answer: z.string().nullable(),
}).meta({ id: "LiveQuestion" });

/** What the class is doing now. */
export const LiveStep = z.object({
  id: z.string(), index: z.int(), kind: StepKind, title: z.string(), minutes: z.int(), startedAt: when,
  slide: Slide.nullable(), question: z.string(), options: z.array(z.string()),
  /** Votes for each option, once the teacher shows them. */
  tally: z.array(z.int()).nullable(),
}).meta({ id: "LiveStep" });

/** One person's place in a class. */
export const LiveMe = z.object({
  teaching: z.boolean(),
  answer: z.int().nullable(), hand: z.boolean(), lost: z.boolean(), table: z.int().nullable(),
  /** The teacher brought them in: everyone can hear them. */
  speaking: z.boolean(), mayTalk: z.boolean(),
  notes: z.string(),
}).meta({ id: "LiveMe" });

export const LiveClass = z.object({
  time: ClassTime,
  /** The server's clock, because phones are often wrong. */
  now: when, startedAt: when.nullable(),
  teacher: Seat.nullable(), speakerId: z.string().nullable(),
  /** How many parts the plan has. */
  steps: z.int(), step: LiveStep.nullable(),
  /** The question being answered out loud. */
  asking: z.string().nullable(),
  seats: z.array(Seat), questions: z.array(LiveQuestion), board: z.array(z.string()),
  me: LiveMe,
}).meta({ id: "LiveClass" });

/** What only the teacher sees about a person. */
export const SeatMark = z.object({
  id, answer: z.int().nullable(), lost: z.boolean(), spoke: z.boolean(), late: z.boolean(),
}).meta({ id: "SeatMark" });
export const LiveRoom = z.object({
  live: LiveClass, plan: z.array(PlanStep), marks: z.array(SeatMark), slide: z.int(), openMics: z.boolean(), tables: z.int(),
  /** False when it is too early, too late, or already over. */
  canStart: z.boolean(),
}).meta({ id: "LiveRoom" });

export const Here = z.object({ here: z.boolean() }).meta({ id: "Here" });
export const LiveAct = z.object({
  /**
   * answer: `stepId` and `value` (an option; for a task 0 done, 1 stuck; for close 0 sure, 1 nearly, 2 not yet).
   * hand, lost: `on`. ask: `text`, and `on` to ask quietly. vote: `questionId` and `on`. notes: `text`.
   */
  what: z.enum(["answer", "hand", "lost", "ask", "vote", "notes"]),
  stepId: z.string().max(40).nullish(), value: z.int().min(0).max(9).nullish(), on: z.boolean().nullish(),
  text: z.string().trim().max(4000).nullish(), questionId: uuid.nullish(),
}).meta({ id: "LiveAct" });
export const LiveLead = z.object({
  /**
   * start. step, slide: `index`. show: a poll's votes. again: said once more, so nobody is lost.
   * speaker: `personId`, or nobody. lowerHand: `personId`. talk: `on` lets everyone speak. mix: `on`, deals the tables again.
   * table: `personId` and `index`. board: `text`. unboard: `index`. answering, answered: `questionId`. end.
   */
  what: z.enum(["start", "step", "slide", "show", "again", "speaker", "lowerHand", "talk", "mix", "table", "board", "unboard", "answering", "answered", "end"]),
  index: z.int().min(0).max(100).nullish(), on: z.boolean().nullish(), personId: id.nullish(),
  questionId: uuid.nullish(), text: z.string().trim().min(1).max(200).nullish(),
}).meta({ id: "LiveLead" });

export const CallRequest = z.object({
  /** For a teacher dropping in on a small group. Students are always sent to their own. */
  table: z.int().min(0).max(100).nullish(),
}).meta({ id: "CallRequest" });
export const CallPass = z.object({
  /** Null when no call is set up. The class still works without sound and pictures. */
  url: z.string().nullable(), token: z.string().nullable(), room: z.string(),
}).meta({ id: "CallPass" });

export const RegisterRow = z.object({ person: Seat, status: RegisterStatus, sure: z.int().nullable(), spoke: z.boolean() }).meta({ id: "RegisterRow" });
/** One part of the class, as it happened. */
export const LogRow = z.object({
  title: z.string(), kind: StepKind, at: when,
  /** Several people were lost, or the teacher said it again. */
  hard: z.boolean(),
  slides: z.array(Slide), question: z.string(), options: z.array(z.string()), tally: z.array(z.int()),
}).meta({ id: "LogRow" });
export const ClassWrap = z.object({
  time: ClassTime, startedAt: when, endedAt: when,
  register: z.array(RegisterRow), questions: z.array(LiveQuestion), board: z.array(z.string()), log: z.array(LogRow),
}).meta({ id: "ClassWrap" });
export const FinishClass = z.object({
  register: z.array(RegisterMark).max(500),
  answers: z.array(z.object({ questionId: uuid, text: text(1000) }).meta({ id: "QuestionReply" })).max(200),
}).meta({ id: "FinishClass" });
export const ClassRecap = z.object({
  time: ClassTime, teacher: z.string().nullable(), startedAt: when, endedAt: when,
  status: RegisterStatus, board: z.array(z.string()), log: z.array(LogRow),
  /** What this student chose, in the same order as `log`. */
  mine: z.array(z.int().nullable()),
  questions: z.array(LiveQuestion), notes: z.string(),
}).meta({ id: "ClassRecap" });

// ---- the tutor ----

/** One thing the teacher does: speaks, writes on the board, or asks. */
export const TutorEvent = z.object({
  /** say, show_text, show_card, show_board, reveal_step, ask_choice, ask_order, ask_fill, ask_numeric, ask_confidence, listen, award, end_session. */
  type: z.string(),
  /** say and show_text: the words. show_board: an equation, code or a note. show_card: the word on the card. */
  text: z.string().nullable(),
  /** A heading, a question or a prompt. */
  title: z.string().nullable(),
  /** show_board: bullets, steps, equation, code, table, note and so on. */
  kind: z.string().nullable(),
  /** show_board: the lines. ask_order: what to put in order, shuffled. */
  items: z.array(z.string()).nullable(),
  /** show_board tables. The first row is the header. */
  rows: z.array(z.array(z.string())).nullable(),
  /** ask_choice: the answers. ask_fill: the words to choose from, if any. */
  options: z.array(z.string()).nullable(),
  /** Set on a question the server marks. Send it back with the answer. */
  checkId: z.string().nullable(),
  /** Meaning, translation, unit or a short detail, whichever fits the type. */
  detail: z.string().nullable(),
  /** show_board: how many lines to show at first. */
  revealed: z.int().nullable(),
}).meta({ id: "TutorEvent" });

export const TutorPractice = z.object({
  scenarioId: uuid, title: z.string(), goal: z.string(), minutes: z.int(), teacher: z.string(),
  /** Set when a lesson asks for this practice. */
  lessonId: uuid.nullable(), courseTitle: z.string().nullable(),
  /** The lesson can't be finished without it. */
  required: z.boolean(), done: z.boolean(),
}).meta({ id: "TutorPractice" });
export const TutorCourse = z.object({ courseId: uuid, title: z.string(), tint: z.string().nullable() }).meta({ id: "TutorCourse" });
export const TutorPast = z.object({ sessionId: uuid, title: z.string(), at: when, finished: z.boolean() }).meta({ id: "TutorPast" });
export const TutorHome = z.object({
  /** False when nothing is set up for this person yet. */
  available: z.boolean(),
  practice: z.array(TutorPractice), courses: z.array(TutorCourse), past: z.array(TutorPast),
}).meta({ id: "TutorHome" });

export const TutorStart = z.object({
  /** lesson needs lessonId. practice needs scenarioId. revision needs courseId. */
  origin: z.enum(["lesson", "practice", "revision"]),
  scenarioId: uuid.nullish(), lessonId: uuid.nullish(), courseId: uuid.nullish(),
  /** True when the student will speak. False for typing only. */
  voice: z.boolean(),
}).meta({ id: "TutorStart" });
export const TutorSession = z.object({
  sessionId: uuid, title: z.string(), goal: z.string(), teacher: z.string(), maxMinutes: z.int(), startedAt: when,
  events: z.array(TutorEvent), ended: z.boolean(),
}).meta({ id: "TutorSession" });

export const TutorAnswer = z.object({
  checkId: z.string().max(64),
  /** The chosen answers or the items in order (as text), the words in the blanks, or the number. */
  values: z.array(z.string().max(400)).min(1).max(8),
}).meta({ id: "TutorAnswer" });
export const TutorSay = z.object({
  /** One of text, audio or answer. */
  text: z.string().trim().max(1000).nullish(),
  /** A WAV recording, base64, at most about a minute. */
  audio: z.string().max(2_800_000).nullish(),
  answer: TutorAnswer.nullish(),
}).meta({ id: "TutorSay" });
export const TutorTurn = z.object({
  /** What the teacher heard, or what was typed. */
  heard: z.string().nullable(),
  events: z.array(TutorEvent), ended: z.boolean(),
}).meta({ id: "TutorTurn" });

export const TutorTime = z.object({ studentMs: z.int().min(0).max(21_600_000), teacherMs: z.int().min(0).max(21_600_000) }).meta({ id: "TutorTime" });
export const TutorScore = z.object({ name: z.string(), score: z.int() }).meta({ id: "TutorScore" });
export const TutorFix = z.object({ said: z.string(), correct: z.string(), note: z.string().nullable() }).meta({ id: "TutorFix" });
export const TutorReport = z.object({
  title: z.string(),
  /** Guidance only, out of 100. */
  scores: z.array(TutorScore),
  strengths: z.array(z.string()), fixes: z.array(TutorFix),
  /** One thing to do next. Empty when the session was too short to say. */
  next: z.string(),
}).meta({ id: "TutorReport" });

export const TutorLine = z.object({ text: z.string().trim().min(1).max(900) }).meta({ id: "TutorLine" });
/** Both null when a voice can't be made right now: show the words and carry on. */
export const TutorVoice = z.object({ url: z.string().nullable(), audio: z.string().nullable() }).meta({ id: "TutorVoice" });

export const TutorSettings = z.object({
  /** Whether students can practise on their own. */
  practiceOn: z.boolean(),
  /** Minutes of free practice for each student in a month. */
  minutesPerMonth: z.int().min(0).max(100_000),
}).meta({ id: "TutorSettings" });
export const TutorStuck = z.object({
  what: z.string(), students: z.int(),
  /** Something a student actually got wrong. */
  example: z.string().nullable(),
}).meta({ id: "TutorStuck" });
export const TutorStruggling = z.object({ person: PersonRef, about: z.array(z.string()) }).meta({ id: "TutorStruggling" });
export const TutorOverview = z.object({
  settings: TutorSettings,
  /** The last 30 days. */
  sessions: z.int(), students: z.int(), minutes: z.int(),
  stuck: z.array(TutorStuck), struggling: z.array(TutorStruggling),
}).meta({ id: "TutorOverview" });

// ---- the timetable, for the academy ----

/** Clock times are Zambian, as people say them: "18:00". */
const clock = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
export const TimetableEntry = z.object({
  id, title: z.string(), topic: z.string().nullable(), groupId: z.string().nullable(), group: z.string().nullable(), teacher: PersonRef.nullable(),
  /** 1 is Monday, 7 is Sunday. Null when it happens once. */
  weekday: z.int().nullable(),
  /** When it happens once: 2027-01-31. */
  date: z.string().nullable(),
  start: z.string(), end: z.string(),
  /** The next one that isn't off. */
  next: ClassTime.nullable(),
}).meta({ id: "TimetableEntry" });
export const TimetableEntries = z.object({ entries: z.array(TimetableEntry), teachers: z.array(PersonRef) }).meta({ id: "TimetableEntries" });
export const EntryPage = z.object({
  entry: TimetableEntry,
  /** The next four weeks of a weekly class. */
  coming: z.array(z.object({ time: ClassTime, off: z.boolean() }).meta({ id: "ComingClass" })),
}).meta({ id: "EntryPage" });
export const EntryDraft = z.object({
  title: text(120), topic: z.string().trim().max(300).nullable(), groupId: uuid.nullable(), teacherId: id.nullable(),
  /** One of these two. */
  weekday: z.int().min(1).max(7).nullable(), date: z.iso.date().nullable(),
  start: clock, end: clock,
}).meta({ id: "EntryDraft" });
export const ClassOff = z.object({ off: z.boolean() }).meta({ id: "ClassOff" });

export const PastRegister = z.object({
  id, title: z.string(), group: z.string().nullable(), at: when, here: z.int(), late: z.int(), away: z.int(),
  /** The class to finish first: its register hasn't been checked yet. */
  finish: z.string().nullable(),
}).meta({ id: "PastRegister" });
export const PastRegisterList = z.object({ registers: z.array(PastRegister), more: z.boolean() }).meta({ id: "PastRegisterList" });
export const PastRegisterPage = z.object({
  register: PastRegister,
  people: z.array(z.object({
    person: PersonRef,
    /** Null when nobody has said. */
    status: RegisterStatus.nullable(),
  }).meta({ id: "PastRegisterRow" })),
}).meta({ id: "PastRegisterPage" });
export const RegisterMarks = z.object({ marks: z.array(RegisterMark).max(2000) }).meta({ id: "RegisterMarks" });

export type EndpointDef = {
  method: "GET" | "POST" | "PUT" | "DELETE";
  path: string;
  summary: string;
  public?: boolean;
  /** Harmless to run twice, and sent often. The answer isn't kept for retries. */
  repeatable?: boolean;
  /** Only for bodies that carry a recording. */
  maxBody?: number;
  /** Query parameters. All are optional strings. */
  query?: readonly string[];
  body?: z.ZodType;
  response: z.ZodType;
};
const define = <T extends Record<string, EndpointDef>>(e: T) => e;

// ── Making courses ─────────────────────────────────────────────────────────────

export const StudioLessonRow = z.object({
  id, title: z.string(),
  /** How many parts it has, counting the quiz. */
  parts: z.int(),
}).meta({ id: "StudioLessonRow" });
export const StudioChapter = z.object({ id, title: z.string(), lessons: z.array(StudioLessonRow) }).meta({ id: "StudioChapter" });
export const Practice = z.object({ id, title: z.string() }).meta({ id: "Practice" });
export const StudioCourse = z.object({
  id, title: z.string(), description: z.string().nullable(),
  status: z.enum(["draft", "published", "archived"]),
  /** Null means free. */
  price: Price.nullable(),
  /** Sold in a way only the website can change, such as by subscription. */
  priceLocked: z.boolean(),
  chapters: z.array(StudioChapter),
  /** Sessions with the tutor that a lesson here can ask for. */
  practices: z.array(Practice),
}).meta({ id: "StudioCourse" });
export const CourseDraft = z.object({ title: z.string().trim().min(1).max(160) }).meta({ id: "CourseDraft" });
export const CourseEdit = z.object({
  title: z.string().trim().min(1).max(160),
  description: z.string().trim().max(4000).nullable(),
  /** In kwacha. Null or 0 means free. */
  amount: z.number().min(0).max(1_000_000).nullable(),
}).meta({ id: "CourseEdit" });
export const OutlineLesson = z.object({
  /** Missing for a new lesson. */
  id: id.nullable(), title: z.string().trim().min(1).max(160),
}).meta({ id: "OutlineLesson" });
export const OutlineChapter = z.object({
  id: id.nullable(), title: z.string().trim().min(1).max(160), lessons: z.array(OutlineLesson).max(100),
}).meta({ id: "OutlineChapter" });
export const Outline = z.object({
  chapters: z.array(OutlineChapter).max(50),
  /** Chapters and lessons to delete. Anything left out of both lists stops the save. */
  removed: z.array(id).max(500),
}).meta({ id: "Outline" });
export const Publishing = z.object({ published: z.boolean() }).meta({ id: "Publishing" });

export const StudioBlock = z.object({
  id, type: z.string(),
  /** False when it holds something the app can't change without losing part of it. */
  editable: z.boolean(),
  /** As stored, except that a `text` block has `text` in the app's plain marks. */
  content: z.record(z.string(), z.unknown()),
}).meta({ id: "StudioBlock" });
export const StudioQuestion = z.object({
  /** Missing for a new question. */
  id: id.nullable(),
  text: z.string().trim().min(1).max(600),
  options: z.array(z.string().trim().min(1).max(300)).min(2).max(8),
  right: z.array(z.int().min(0).max(7)).min(1),
  why: z.string().trim().max(1000).nullable(),
}).meta({ id: "StudioQuestion" });
export const StudioQuiz = z.object({ passMark: z.int().min(1).max(100), questions: z.array(StudioQuestion).min(1).max(50) }).meta({ id: "StudioQuiz" });
export const StudioLesson = z.object({
  id, courseId: id, title: z.string(),
  /** Anyone may read it before paying. */
  preview: z.boolean(),
  blocks: z.array(StudioBlock),
  quiz: StudioQuiz.nullable(),
  /** Send back when saving, so one person's changes don't wipe out another's. */
  rev: z.string(),
}).meta({ id: "StudioLesson" });
export const BlockEdit = z.object({
  id: id.nullable(), type: z.string().max(40),
  /** Left out to keep an existing block as it is. */
  content: z.record(z.string(), z.unknown()).nullable(),
}).meta({ id: "BlockEdit" });
export const LessonEdit = z.object({
  title: z.string().trim().min(1).max(160), preview: z.boolean(), rev: z.string().max(64),
  blocks: z.array(BlockEdit).max(60), quiz: StudioQuiz.nullable(),
}).meta({ id: "LessonEdit" });
export const PracticeDraft = z.object({
  title: z.string().trim().min(1).max(120),
  /** What the student should be able to do by the end. */
  goal: z.string().trim().min(1).max(600),
  minutes: z.int().min(1).max(30),
}).meta({ id: "PracticeDraft" });


// ── Reporting, blocking and leaving ───────────────────────────────────────────

export const ReportDraft = z.object({ reason: z.string().trim().max(500).nullable() }).meta({ id: "ReportDraft" });
export const Reported = z.object({
  messageId: id, roomId: id, room: z.string(), text: z.string(), by: z.string(),
  /** Everyone who reported it, and what they said. */
  reporters: z.array(z.string()), reasons: z.array(z.string()), at: when,
}).meta({ id: "Reported" });
export const ReportedList = z.object({ messages: z.array(Reported) }).meta({ id: "ReportedList" });

export const endpoints = define({
  getConfig: { method: "GET", path: "/config", summary: "Version check and feature switches", public: true, query: ["channel"], response: AppConfig },
  getMe: { method: "GET", path: "/me", summary: "The signed-in person and their academies", response: Me },
  getNotices: { method: "GET", path: "/notices", summary: "Newest notifications", response: NoticeList },
  readNotices: { method: "POST", path: "/notices/read", summary: "Mark all notifications as read", response: Ok },

  getMyCourses: { method: "GET", path: "/courses", summary: "Courses the student has, or is waiting for", response: CourseList },
  browseCourses: { method: "GET", path: "/catalogue", summary: "Courses the student could take", query: ["q"], response: CourseList },
  getCourse: { method: "GET", path: "/courses/{courseId}", summary: "One course and its contents", response: CourseDetail },
  downloadCourse: { method: "GET", path: "/courses/{courseId}/bundle", summary: "A course with every lesson the student may open", response: CourseBundle },
  startFreeCourse: { method: "POST", path: "/courses/{courseId}/start", summary: "Start a free course", response: CourseDetail },
  getCheckout: { method: "GET", path: "/courses/{courseId}/payment", summary: "The price, and where to send it", response: Checkout },
  sendPayment: { method: "POST", path: "/courses/{courseId}/payment", summary: "Tell the academy the money was sent", body: PaymentRequest, response: Payment },
  getCertificate: { method: "POST", path: "/courses/{courseId}/certificate", summary: "Get the certificate for a finished course", response: Certificate },
  getLesson: { method: "GET", path: "/lessons/{lessonId}", summary: "One lesson", response: Lesson },
  finishLesson: { method: "POST", path: "/lessons/{lessonId}/done", summary: "Mark a lesson as done", response: Ok },
  answerQuiz: { method: "POST", path: "/quizzes/{quizId}/attempts", summary: "Send quiz answers", body: QuizAttempt, response: QuizResult },
  getTimetable: { method: "GET", path: "/timetable", summary: "The student's classes in the next 7 days", response: ClassList },

  startUpload: { method: "POST", path: "/uploads", summary: "Get a place to send a file to", body: UploadRequest, response: Upload },
  getHomework: { method: "GET", path: "/homework", summary: "The student's homework, soonest first", response: HomeworkList },
  openHomework: { method: "GET", path: "/homework/{homeworkId}", summary: "One piece of homework, and the student's answer", response: HomeworkPage },
  sendHomework: { method: "POST", path: "/homework/{homeworkId}/answer", summary: "Send an answer, or send it again before it is marked", body: AnswerDraft, response: HomeworkPage },
  getFiles: { method: "GET", path: "/files", summary: "Files from the student's academies", response: ClassFileList },
  confirmFile: { method: "POST", path: "/files/{fileId}/confirm", summary: "Say it has been read", response: Ok },

  getGroups: { method: "GET", path: "/academies/{academyId}/groups", summary: "Groups of students", response: GroupList },
  getHomeworkToMark: { method: "GET", path: "/academies/{academyId}/homework", summary: "All homework of an academy, newest first", response: HomeworkRowList },
  setHomework: { method: "POST", path: "/academies/{academyId}/homework", summary: "Set homework, and tell the students", body: HomeworkDraft, response: MarkingPage },
  getMarking: { method: "GET", path: "/homework/{homeworkId}/answers", summary: "One piece of homework and everyone's answers", response: MarkingPage },
  changeHomework: { method: "PUT", path: "/homework/{homeworkId}", summary: "Change homework", body: HomeworkDraft, response: MarkingPage },
  removeHomework: { method: "DELETE", path: "/homework/{homeworkId}", summary: "Remove homework, with its answers", response: Ok },
  markAnswer: { method: "POST", path: "/answers/{answerId}/mark", summary: "Mark an answer, or ask for another try", body: Mark, response: Answer },
  getAcademyFiles: { method: "GET", path: "/academies/{academyId}/files", summary: "All files of an academy", response: ClassFileList },
  addFile: { method: "POST", path: "/academies/{academyId}/files", summary: "Add a file or link", body: ClassFileDraft, response: ClassFile },
  changeFile: { method: "PUT", path: "/files/{fileId}", summary: "Change a file, or replace it", body: ClassFileDraft, response: ClassFile },
  removeFile: { method: "DELETE", path: "/files/{fileId}", summary: "Remove a file", response: Ok },

  getRooms: { method: "GET", path: "/rooms", summary: "Rooms the person can write in, with what is new", response: RoomList },
  openRoom: { method: "GET", path: "/rooms/{roomId}/messages", summary: "The newest messages in a room, or the ones before a message", query: ["before"], response: MessagePage },
  checkRoom: { method: "GET", path: "/rooms/{roomId}/stamp", summary: "Cheap: has anything changed in this room?", response: RoomStamp },
  sendMessage: { method: "POST", path: "/rooms/{roomId}/messages", summary: "Say something", body: MessageDraft, response: Message },
  readRoom: { method: "POST", path: "/rooms/{roomId}/read", summary: "Everything up to this message has been seen", body: ReadUpTo, response: Ok, repeatable: true },
  removeMessage: { method: "DELETE", path: "/messages/{messageId}", summary: "Remove your own message, or any as staff", response: Ok },
  reportMessage: { method: "POST", path: "/messages/{messageId}/report", summary: "Tell the academy about a message", body: ReportDraft, response: Ok },
  getReports: { method: "GET", path: "/academies/{academyId}/reports", summary: "Reported messages waiting for staff", response: ReportedList },
  dismissReport: { method: "POST", path: "/messages/{messageId}/report/dismiss", summary: "Leave a reported message where it is", response: Ok },
  blockPerson: { method: "POST", path: "/people/{personId}/block", summary: "Stop seeing what someone writes", response: Ok },
  unblockPerson: { method: "DELETE", path: "/people/{personId}/block", summary: "See what they write again", response: Ok },
  askToDeleteAccount: { method: "POST", path: "/account/deletion", summary: "Ask for this account to be deleted", response: Ok },
  addRoom: { method: "POST", path: "/academies/{academyId}/rooms", summary: "Make a room", body: RoomDraft, response: Room },
  changeRoom: { method: "PUT", path: "/rooms/{roomId}", summary: "Rename a room, or change who it is for", body: RoomDraft, response: Room },

  getTutor: { method: "GET", path: "/tutor", summary: "What this person can practise with the tutor", response: TutorHome },
  startTutor: { method: "POST", path: "/tutor/sessions", summary: "Start a session with the tutor", body: TutorStart, response: TutorSession },
  sayToTutor: { method: "POST", path: "/tutor/sessions/{sessionId}/turns", summary: "Say, type or answer something", maxBody: 3_000_000, body: TutorSay, response: TutorTurn },
  finishTutor: { method: "POST", path: "/tutor/sessions/{sessionId}/finish", summary: "End the session and get the report", body: TutorTime, response: TutorReport },
  getTutorReport: { method: "GET", path: "/tutor/sessions/{sessionId}/report", summary: "The report of a finished session", response: TutorReport },
  voiceTutor: { method: "POST", path: "/tutor/sessions/{sessionId}/voice", summary: "The teacher's voice for one line", repeatable: true, body: TutorLine, response: TutorVoice },
  getTutorOverview: { method: "GET", path: "/academies/{academyId}/tutor", summary: "What students are stuck on, and the limits on use", response: TutorOverview },
  setTutorSettings: { method: "PUT", path: "/academies/{academyId}/tutor", summary: "Change the limits on the tutor", body: TutorSettings, response: TutorOverview },
  getToday: { method: "GET", path: "/academies/{academyId}/today", summary: "What needs a decision, and today's classes", response: Today },
  decidePayment: { method: "POST", path: "/payments/{paymentId}/decision", summary: "Confirm a payment, or say it didn't arrive", body: PaymentDecision, response: Payment },
  createCourse: { method: "POST", path: "/academies/{academyId}/courses", summary: "Start a new course", body: CourseDraft, response: StudioCourse },
  getStudioCourse: { method: "GET", path: "/studio/courses/{courseId}", summary: "A course as its makers see it", response: StudioCourse },
  saveStudioCourse: { method: "PUT", path: "/studio/courses/{courseId}", summary: "Change a course's name, words and price", body: CourseEdit, response: StudioCourse },
  saveOutline: { method: "PUT", path: "/studio/courses/{courseId}/outline", summary: "Change the chapters and lessons", body: Outline, response: StudioCourse },
  setPublished: { method: "PUT", path: "/studio/courses/{courseId}/status", summary: "Publish a course, or take it back", body: Publishing, response: StudioCourse },
  addPractice: { method: "POST", path: "/studio/courses/{courseId}/practices", summary: "Write a new session with the tutor", body: PracticeDraft, response: StudioCourse },
  getStudioLesson: { method: "GET", path: "/studio/lessons/{lessonId}", summary: "A lesson, to change it", response: StudioLesson },
  saveStudioLesson: { method: "PUT", path: "/studio/lessons/{lessonId}", summary: "Save a lesson", body: LessonEdit, response: StudioLesson },
  getAcademyCourses: { method: "GET", path: "/academies/{academyId}/courses", summary: "All courses of an academy", response: AcademyCourseList },
  getPeople: { method: "GET", path: "/academies/{academyId}/people", summary: "People, 50 at a time", query: ["q", "skip"], response: PeoplePage },
  getPerson: { method: "GET", path: "/academies/{academyId}/people/{personId}", summary: "One person and their courses", response: PersonDetail },
  giveCourse: { method: "POST", path: "/academies/{academyId}/enrolments", summary: "Give a member a course", body: GiveCourse, response: PersonDetail },
  getEntries: { method: "GET", path: "/academies/{academyId}/timetable", summary: "Every weekly class, and one-off classes to come", response: TimetableEntries },
  addEntry: { method: "POST", path: "/academies/{academyId}/timetable", summary: "Put a class on the timetable, and tell the students", body: EntryDraft, response: EntryPage },
  getEntry: { method: "GET", path: "/entries/{entryId}", summary: "One entry and its next classes", response: EntryPage },
  changeEntry: { method: "PUT", path: "/entries/{entryId}", summary: "Change an entry. Plans already made move with it", body: EntryDraft, response: EntryPage },
  removeEntry: { method: "DELETE", path: "/entries/{entryId}", summary: "Take it off the timetable. Registers and recaps stay", response: Ok },
  setClassOff: { method: "POST", path: "/classes/{classKey}/off", summary: "Call off one class, or put it back", body: ClassOff, response: EntryPage },
  getRegisters: { method: "GET", path: "/academies/{academyId}/registers", summary: "Classes that were held, newest first", query: ["before"], response: PastRegisterList },
  getRegister: { method: "GET", path: "/registers/{registerId}", summary: "Who came to one class", response: PastRegisterPage },
  saveRegister: { method: "PUT", path: "/registers/{registerId}", summary: "Correct a register", body: RegisterMarks, response: PastRegisterPage },
  getPaymentAccounts: { method: "GET", path: "/academies/{academyId}/payment-accounts", summary: "Where the academy receives money", response: PaymentAccounts },
  getRoom: { method: "GET", path: "/classes/{classKey}/room", summary: "A class as its teacher sees it", response: LiveRoom },
  setPlan: { method: "PUT", path: "/classes/{classKey}/plan", summary: "Change the plan for a class", body: ClassPlan, response: LiveRoom },
  leadClass: { method: "POST", path: "/classes/{classKey}/lead", summary: "Run the class: every student's screen follows", body: LiveLead, response: LiveRoom },
  attendClass: { method: "POST", path: "/classes/{classKey}/here", summary: "Be in the class, or leave. Sent every few seconds, and answers with the class as it is now", repeatable: true, body: Here, response: LiveClass },
  actInClass: { method: "POST", path: "/classes/{classKey}/act", summary: "Vote, raise a hand, ask", body: LiveAct, response: LiveClass },
  callClass: { method: "POST", path: "/classes/{classKey}/call", summary: "A short-lived pass for the sound and pictures", repeatable: true, body: CallRequest, response: CallPass },
  getWrap: { method: "GET", path: "/classes/{classKey}/wrap", summary: "The register and what is left over, for the teacher", response: ClassWrap },
  finishClass: { method: "POST", path: "/classes/{classKey}/finish", summary: "Save the register and send the recap", body: FinishClass, response: Ok },
  getRecap: { method: "GET", path: "/classes/{classKey}/recap", summary: "What happened, for a student", response: ClassRecap },
  setPaymentAccounts: { method: "PUT", path: "/academies/{academyId}/payment-accounts", summary: "Change where the academy receives money", body: PaymentAccounts, response: PaymentAccounts },
});
export type EndpointName = keyof typeof endpoints;
export type BodyOf<N extends EndpointName> = (typeof endpoints)[N] extends { body: infer B extends z.ZodType } ? z.output<B> : undefined;
export type ResponseOf<N extends EndpointName> = z.input<(typeof endpoints)[N]["response"]>;
export type T<S extends z.ZodType> = z.output<S>;
