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
export const PersonDetail = z.object({ row: PersonRow, courses: z.array(PersonCourse) }).meta({ id: "PersonDetail" });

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

export const RegisterStatus = z.enum(["here", "late", "away"]);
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
  register: z.array(z.object({ personId: id, status: RegisterStatus }).meta({ id: "RegisterMark" })).max(500),
  answers: z.array(z.object({ questionId: uuid, text: text(1000) }).meta({ id: "QuestionReply" })).max(200),
}).meta({ id: "FinishClass" });
export const ClassRecap = z.object({
  time: ClassTime, teacher: z.string().nullable(), startedAt: when, endedAt: when,
  status: RegisterStatus, board: z.array(z.string()), log: z.array(LogRow),
  /** What this student chose, in the same order as `log`. */
  mine: z.array(z.int().nullable()),
  questions: z.array(LiveQuestion), notes: z.string(),
}).meta({ id: "ClassRecap" });

export type EndpointDef = {
  method: "GET" | "POST" | "PUT";
  path: string;
  summary: string;
  public?: boolean;
  /** Harmless to run twice, and sent often. The answer isn't kept for retries. */
  repeatable?: boolean;
  /** Query parameters. All are optional strings. */
  query?: readonly string[];
  body?: z.ZodType;
  response: z.ZodType;
};
const define = <T extends Record<string, EndpointDef>>(e: T) => e;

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

  getToday: { method: "GET", path: "/academies/{academyId}/today", summary: "What needs a decision, and today's classes", response: Today },
  decidePayment: { method: "POST", path: "/payments/{paymentId}/decision", summary: "Confirm a payment, or say it didn't arrive", body: PaymentDecision, response: Payment },
  getAcademyCourses: { method: "GET", path: "/academies/{academyId}/courses", summary: "All courses of an academy", response: AcademyCourseList },
  getPeople: { method: "GET", path: "/academies/{academyId}/people", summary: "People, 50 at a time", query: ["q", "skip"], response: PeoplePage },
  getPerson: { method: "GET", path: "/academies/{academyId}/people/{personId}", summary: "One person and their courses", response: PersonDetail },
  giveCourse: { method: "POST", path: "/academies/{academyId}/enrolments", summary: "Give a member a course", body: GiveCourse, response: PersonDetail },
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
