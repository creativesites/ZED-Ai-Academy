// Generated from src/server/contract.ts by `npm run contract`. Do not edit.
// dart format off

enum MembershipRole {
  owner,
  admin,
  teacher,
  student,

  /// A value added after this app was built.
  unknown;

  static MembershipRole parse(String value) => values.asNameMap()[value] ?? unknown;
}

enum CourseCardAccess {
  open,
  waiting,
  none,

  /// A value added after this app was built.
  unknown;

  static CourseCardAccess parse(String value) => values.asNameMap()[value] ?? unknown;
}

enum PaymentMethod {
  mtn,
  airtel,
  zamtel,
  bank,
  cash,

  /// A value added after this app was built.
  unknown;

  static PaymentMethod parse(String value) => values.asNameMap()[value] ?? unknown;
}

enum PaymentStatus {
  waiting,
  confirmed,
  notFound,

  /// A value added after this app was built.
  unknown;

  static PaymentStatus parse(String value) => values.asNameMap()[value] ?? unknown;
}

enum ClassTimeState {
  planned,
  on,
  ended,
  done,

  /// A value added after this app was built.
  unknown;

  static ClassTimeState parse(String value) => values.asNameMap()[value] ?? unknown;
}

enum AcademyCourseStatus {
  draft,
  published,
  archived,

  /// A value added after this app was built.
  unknown;

  static AcademyCourseStatus parse(String value) => values.asNameMap()[value] ?? unknown;
}

enum RegisterMarkStatus {
  here,
  late,
  away,

  /// A value added after this app was built.
  unknown;

  static RegisterMarkStatus parse(String value) => values.asNameMap()[value] ?? unknown;
}

enum PaymentDecisionDecision {
  confirm,
  notFound,
  reopen,

  /// A value added after this app was built.
  unknown;

  static PaymentDecisionDecision parse(String value) => values.asNameMap()[value] ?? unknown;
}

enum UploadRequestUse {
  answer,
  homework,
  file,
  message,

  /// A value added after this app was built.
  unknown;

  static UploadRequestUse parse(String value) => values.asNameMap()[value] ?? unknown;
}

enum ClassFileKind {
  document,
  slides,
  sheet,
  picture,
  video,
  audio,
  link,
  other,

  /// A value added after this app was built.
  unknown;

  static ClassFileKind parse(String value) => values.asNameMap()[value] ?? unknown;
}

enum HomeworkState {
  todo,
  sent,
  again,
  marked,

  /// A value added after this app was built.
  unknown;

  static HomeworkState parse(String value) => values.asNameMap()[value] ?? unknown;
}

enum HomeworkPageAccepts {
  file,
  link,
  both,

  /// A value added after this app was built.
  unknown;

  static HomeworkPageAccepts parse(String value) => values.asNameMap()[value] ?? unknown;
}

enum PlanStepKind {
  talk,
  slides,
  poll,
  task,
  groups,
  questions,
  close,

  /// A value added after this app was built.
  unknown;

  static PlanStepKind parse(String value) => values.asNameMap()[value] ?? unknown;
}

enum LiveActWhat {
  answer,
  hand,
  lost,
  ask,
  vote,
  notes,

  /// A value added after this app was built.
  unknown;

  static LiveActWhat parse(String value) => values.asNameMap()[value] ?? unknown;
}

enum LiveLeadWhat {
  start,
  step,
  slide,
  show,
  again,
  speaker,
  lowerHand,
  talk,
  mix,
  table,
  board,
  unboard,
  answering,
  answered,
  end,

  /// A value added after this app was built.
  unknown;

  static LiveLeadWhat parse(String value) => values.asNameMap()[value] ?? unknown;
}

enum TutorStartOrigin {
  lesson,
  practice,
  revision,

  /// A value added after this app was built.
  unknown;

  static TutorStartOrigin parse(String value) => values.asNameMap()[value] ?? unknown;
}


class ApiErrorBody {
  const ApiErrorBody({
    required this.code,
    required this.message,
  });

  factory ApiErrorBody.fromJson(Map<String, dynamic> json) => ApiErrorBody(
    code: json['code'] as String,
    message: json['message'] as String,
  );

  final String code;
  final String message;

  Map<String, dynamic> toJson() => {
    'code': code,
    'message': message,
  };
}

class Ok {
  const Ok({
    required this.ok,
  });

  factory Ok.fromJson(Map<String, dynamic> json) => Ok(
    ok: json['ok'] as bool,
  );

  final bool ok;

  Map<String, dynamic> toJson() => {
    'ok': ok,
  };
}

class AppConfig {
  const AppConfig({
    required this.minVersion,
    required this.selling,
    required this.gateway,
    required this.liveClass,
  });

  factory AppConfig.fromJson(Map<String, dynamic> json) => AppConfig(
    minVersion: json['minVersion'] as String,
    selling: json['selling'] as bool,
    gateway: json['gateway'] as bool,
    liveClass: json['liveClass'] as bool,
  );

  final String minVersion;
  final bool selling;
  final bool gateway;
  final bool liveClass;

  Map<String, dynamic> toJson() => {
    'minVersion': minVersion,
    'selling': selling,
    'gateway': gateway,
    'liveClass': liveClass,
  };
}

class AcademyRef {
  const AcademyRef({
    required this.id,
    required this.slug,
    required this.name,
    this.logoUrl,
    this.tint,
  });

  factory AcademyRef.fromJson(Map<String, dynamic> json) => AcademyRef(
    id: json['id'] as String,
    slug: json['slug'] as String,
    name: json['name'] as String,
    logoUrl: json['logoUrl'] as String?,
    tint: json['tint'] as String?,
  );

  final String id;
  final String slug;
  final String name;
  final String? logoUrl;
  final String? tint;

  Map<String, dynamic> toJson() => {
    'id': id,
    'slug': slug,
    'name': name,
    'logoUrl': logoUrl,
    'tint': tint,
  };
}

class Membership {
  const Membership({
    required this.academy,
    required this.role,
  });

  factory Membership.fromJson(Map<String, dynamic> json) => Membership(
    academy: AcademyRef.fromJson(json['academy'] as Map<String, dynamic>),
    role: MembershipRole.parse(json['role'] as String),
  );

  final AcademyRef academy;
  final MembershipRole role;

  Map<String, dynamic> toJson() => {
    'academy': academy.toJson(),
    'role': role.name,
  };
}

class Me {
  const Me({
    required this.id,
    this.name,
    this.email,
    this.avatarUrl,
    required this.memberships,
  });

  factory Me.fromJson(Map<String, dynamic> json) => Me(
    id: json['id'] as String,
    name: json['name'] as String?,
    email: json['email'] as String?,
    avatarUrl: json['avatarUrl'] as String?,
    memberships: [for (final e in json['memberships'] as List) Membership.fromJson(e as Map<String, dynamic>)],
  );

  final String id;
  final String? name;
  final String? email;
  final String? avatarUrl;
  final List<Membership> memberships;

  Map<String, dynamic> toJson() => {
    'id': id,
    'name': name,
    'email': email,
    'avatarUrl': avatarUrl,
    'memberships': [for (final e in memberships) e.toJson()],
  };
}

class Price {
  const Price({
    required this.amount,
    required this.currency,
  });

  factory Price.fromJson(Map<String, dynamic> json) => Price(
    amount: json['amount'] as num,
    currency: json['currency'] as String,
  );

  final num amount;
  final String currency;

  Map<String, dynamic> toJson() => {
    'amount': amount,
    'currency': currency,
  };
}

class LessonRef {
  const LessonRef({
    required this.id,
    required this.title,
  });

  factory LessonRef.fromJson(Map<String, dynamic> json) => LessonRef(
    id: json['id'] as String,
    title: json['title'] as String,
  );

  final String id;
  final String title;

  Map<String, dynamic> toJson() => {
    'id': id,
    'title': title,
  };
}

class CourseCard {
  const CourseCard({
    required this.id,
    required this.slug,
    required this.title,
    this.description,
    this.coverUrl,
    this.level,
    required this.academy,
    this.price,
    required this.access,
    required this.lessonCount,
    required this.doneCount,
    this.next,
    this.certificateId,
  });

  factory CourseCard.fromJson(Map<String, dynamic> json) => CourseCard(
    id: json['id'] as String,
    slug: json['slug'] as String,
    title: json['title'] as String,
    description: json['description'] as String?,
    coverUrl: json['coverUrl'] as String?,
    level: json['level'] as String?,
    academy: AcademyRef.fromJson(json['academy'] as Map<String, dynamic>),
    price: json['price'] == null ? null : Price.fromJson(json['price'] as Map<String, dynamic>),
    access: CourseCardAccess.parse(json['access'] as String),
    lessonCount: json['lessonCount'] as int,
    doneCount: json['doneCount'] as int,
    next: json['next'] == null ? null : LessonRef.fromJson(json['next'] as Map<String, dynamic>),
    certificateId: json['certificateId'] as String?,
  );

  final String id;
  final String slug;
  final String title;
  final String? description;
  final String? coverUrl;
  final String? level;
  final AcademyRef academy;
  final Price? price;
  final CourseCardAccess access;
  final int lessonCount;
  final int doneCount;
  final LessonRef? next;
  final String? certificateId;

  Map<String, dynamic> toJson() => {
    'id': id,
    'slug': slug,
    'title': title,
    'description': description,
    'coverUrl': coverUrl,
    'level': level,
    'academy': academy.toJson(),
    'price': price?.toJson(),
    'access': access.name,
    'lessonCount': lessonCount,
    'doneCount': doneCount,
    'next': next?.toJson(),
    'certificateId': certificateId,
  };
}

class Payment {
  const Payment({
    required this.id,
    required this.courseId,
    required this.amount,
    required this.currency,
    this.method,
    this.phone,
    this.reference,
    required this.status,
    this.note,
    required this.sentAt,
  });

  factory Payment.fromJson(Map<String, dynamic> json) => Payment(
    id: json['id'] as String,
    courseId: json['courseId'] as String,
    amount: json['amount'] as num,
    currency: json['currency'] as String,
    method: json['method'] == null ? null : PaymentMethod.parse(json['method'] as String),
    phone: json['phone'] as String?,
    reference: json['reference'] as String?,
    status: PaymentStatus.parse(json['status'] as String),
    note: json['note'] as String?,
    sentAt: DateTime.parse(json['sentAt'] as String),
  );

  final String id;
  final String courseId;
  final num amount;
  final String currency;
  final PaymentMethod? method;
  final String? phone;
  final String? reference;
  final PaymentStatus status;
  final String? note;
  final DateTime sentAt;

  Map<String, dynamic> toJson() => {
    'id': id,
    'courseId': courseId,
    'amount': amount,
    'currency': currency,
    'method': method?.name,
    'phone': phone,
    'reference': reference,
    'status': status.name,
    'note': note,
    'sentAt': sentAt.toUtc().toIso8601String(),
  };
}

class LessonRow {
  const LessonRow({
    required this.id,
    required this.title,
    required this.done,
    required this.locked,
  });

  factory LessonRow.fromJson(Map<String, dynamic> json) => LessonRow(
    id: json['id'] as String,
    title: json['title'] as String,
    done: json['done'] as bool,
    locked: json['locked'] as bool,
  );

  final String id;
  final String title;
  final bool done;
  final bool locked;

  Map<String, dynamic> toJson() => {
    'id': id,
    'title': title,
    'done': done,
    'locked': locked,
  };
}

class Chapter {
  const Chapter({
    required this.id,
    required this.title,
    required this.lessons,
  });

  factory Chapter.fromJson(Map<String, dynamic> json) => Chapter(
    id: json['id'] as String,
    title: json['title'] as String,
    lessons: [for (final e in json['lessons'] as List) LessonRow.fromJson(e as Map<String, dynamic>)],
  );

  final String id;
  final String title;
  final List<LessonRow> lessons;

  Map<String, dynamic> toJson() => {
    'id': id,
    'title': title,
    'lessons': [for (final e in lessons) e.toJson()],
  };
}

class CourseDetail {
  const CourseDetail({
    required this.course,
    required this.chapters,
    this.payment,
  });

  factory CourseDetail.fromJson(Map<String, dynamic> json) => CourseDetail(
    course: CourseCard.fromJson(json['course'] as Map<String, dynamic>),
    chapters: [for (final e in json['chapters'] as List) Chapter.fromJson(e as Map<String, dynamic>)],
    payment: json['payment'] == null ? null : Payment.fromJson(json['payment'] as Map<String, dynamic>),
  );

  final CourseCard course;
  final List<Chapter> chapters;
  final Payment? payment;

  Map<String, dynamic> toJson() => {
    'course': course.toJson(),
    'chapters': [for (final e in chapters) e.toJson()],
    'payment': payment?.toJson(),
  };
}

class Block {
  const Block({
    required this.id,
    required this.type,
    required this.content,
  });

  factory Block.fromJson(Map<String, dynamic> json) => Block(
    id: json['id'] as String,
    type: json['type'] as String,
    content: json['content'] as Map<String, dynamic>,
  );

  final String id;
  final String type;
  final Map<String, dynamic> content;

  Map<String, dynamic> toJson() => {
    'id': id,
    'type': type,
    'content': content,
  };
}

class Question {
  const Question({
    required this.id,
    required this.text,
    required this.options,
    required this.several,
  });

  factory Question.fromJson(Map<String, dynamic> json) => Question(
    id: json['id'] as String,
    text: json['text'] as String,
    options: [for (final e in json['options'] as List) e as String],
    several: json['several'] as bool,
  );

  final String id;
  final String text;
  final List<String> options;
  final bool several;

  Map<String, dynamic> toJson() => {
    'id': id,
    'text': text,
    'options': options,
    'several': several,
  };
}

class Quiz {
  const Quiz({
    required this.id,
    required this.title,
    required this.passMark,
    this.attemptsLeft,
    required this.passed,
    this.bestScore,
    required this.questions,
  });

  factory Quiz.fromJson(Map<String, dynamic> json) => Quiz(
    id: json['id'] as String,
    title: json['title'] as String,
    passMark: json['passMark'] as int,
    attemptsLeft: json['attemptsLeft'] as int?,
    passed: json['passed'] as bool,
    bestScore: json['bestScore'] as int?,
    questions: [for (final e in json['questions'] as List) Question.fromJson(e as Map<String, dynamic>)],
  );

  final String id;
  final String title;
  final int passMark;
  final int? attemptsLeft;
  final bool passed;
  final int? bestScore;
  final List<Question> questions;

  Map<String, dynamic> toJson() => {
    'id': id,
    'title': title,
    'passMark': passMark,
    'attemptsLeft': attemptsLeft,
    'passed': passed,
    'bestScore': bestScore,
    'questions': [for (final e in questions) e.toJson()],
  };
}

class Lesson {
  const Lesson({
    required this.id,
    required this.courseId,
    required this.title,
    required this.done,
    required this.needsTutor,
    required this.blocks,
    this.quiz,
  });

  factory Lesson.fromJson(Map<String, dynamic> json) => Lesson(
    id: json['id'] as String,
    courseId: json['courseId'] as String,
    title: json['title'] as String,
    done: json['done'] as bool,
    needsTutor: json['needsTutor'] as bool,
    blocks: [for (final e in json['blocks'] as List) Block.fromJson(e as Map<String, dynamic>)],
    quiz: json['quiz'] == null ? null : Quiz.fromJson(json['quiz'] as Map<String, dynamic>),
  );

  final String id;
  final String courseId;
  final String title;
  final bool done;
  final bool needsTutor;
  final List<Block> blocks;
  final Quiz? quiz;

  Map<String, dynamic> toJson() => {
    'id': id,
    'courseId': courseId,
    'title': title,
    'done': done,
    'needsTutor': needsTutor,
    'blocks': [for (final e in blocks) e.toJson()],
    'quiz': quiz?.toJson(),
  };
}

class CourseBundle {
  const CourseBundle({
    required this.detail,
    required this.lessons,
  });

  factory CourseBundle.fromJson(Map<String, dynamic> json) => CourseBundle(
    detail: CourseDetail.fromJson(json['detail'] as Map<String, dynamic>),
    lessons: [for (final e in json['lessons'] as List) Lesson.fromJson(e as Map<String, dynamic>)],
  );

  final CourseDetail detail;
  final List<Lesson> lessons;

  Map<String, dynamic> toJson() => {
    'detail': detail.toJson(),
    'lessons': [for (final e in lessons) e.toJson()],
  };
}

class QuizAnswer {
  const QuizAnswer({
    required this.questionId,
    required this.right,
    this.why,
  });

  factory QuizAnswer.fromJson(Map<String, dynamic> json) => QuizAnswer(
    questionId: json['questionId'] as String,
    right: [for (final e in json['right'] as List) e as int],
    why: json['why'] as String?,
  );

  final String questionId;
  final List<int> right;
  final String? why;

  Map<String, dynamic> toJson() => {
    'questionId': questionId,
    'right': right,
    'why': why,
  };
}

class QuizResult {
  const QuizResult({
    required this.score,
    required this.passed,
    this.attemptsLeft,
    required this.lessonDone,
    required this.answers,
  });

  factory QuizResult.fromJson(Map<String, dynamic> json) => QuizResult(
    score: json['score'] as int,
    passed: json['passed'] as bool,
    attemptsLeft: json['attemptsLeft'] as int?,
    lessonDone: json['lessonDone'] as bool,
    answers: [for (final e in json['answers'] as List) QuizAnswer.fromJson(e as Map<String, dynamic>)],
  );

  final int score;
  final bool passed;
  final int? attemptsLeft;
  final bool lessonDone;
  final List<QuizAnswer> answers;

  Map<String, dynamic> toJson() => {
    'score': score,
    'passed': passed,
    'attemptsLeft': attemptsLeft,
    'lessonDone': lessonDone,
    'answers': [for (final e in answers) e.toJson()],
  };
}

class PaymentAccount {
  const PaymentAccount({
    required this.method,
    required this.name,
    required this.number,
  });

  factory PaymentAccount.fromJson(Map<String, dynamic> json) => PaymentAccount(
    method: PaymentMethod.parse(json['method'] as String),
    name: json['name'] as String,
    number: json['number'] as String,
  );

  final PaymentMethod method;
  final String name;
  final String number;

  Map<String, dynamic> toJson() => {
    'method': method.name,
    'name': name,
    'number': number,
  };
}

class Checkout {
  const Checkout({
    required this.price,
    required this.accounts,
    this.payment,
  });

  factory Checkout.fromJson(Map<String, dynamic> json) => Checkout(
    price: Price.fromJson(json['price'] as Map<String, dynamic>),
    accounts: [for (final e in json['accounts'] as List) PaymentAccount.fromJson(e as Map<String, dynamic>)],
    payment: json['payment'] == null ? null : Payment.fromJson(json['payment'] as Map<String, dynamic>),
  );

  final Price price;
  final List<PaymentAccount> accounts;
  final Payment? payment;

  Map<String, dynamic> toJson() => {
    'price': price.toJson(),
    'accounts': [for (final e in accounts) e.toJson()],
    'payment': payment?.toJson(),
  };
}

class PaymentRequest {
  const PaymentRequest({
    required this.method,
    this.phone,
    this.reference,
  });

  factory PaymentRequest.fromJson(Map<String, dynamic> json) => PaymentRequest(
    method: PaymentMethod.parse(json['method'] as String),
    phone: json['phone'] as String?,
    reference: json['reference'] as String?,
  );

  final PaymentMethod method;
  final String? phone;
  final String? reference;

  Map<String, dynamic> toJson() => {
    'method': method.name,
    'phone': phone,
    'reference': reference,
  };
}

class Certificate {
  const Certificate({
    required this.id,
    required this.courseId,
    required this.issuedAt,
    required this.url,
  });

  factory Certificate.fromJson(Map<String, dynamic> json) => Certificate(
    id: json['id'] as String,
    courseId: json['courseId'] as String,
    issuedAt: DateTime.parse(json['issuedAt'] as String),
    url: json['url'] as String,
  );

  final String id;
  final String courseId;
  final DateTime issuedAt;
  final String url;

  Map<String, dynamic> toJson() => {
    'id': id,
    'courseId': courseId,
    'issuedAt': issuedAt.toUtc().toIso8601String(),
    'url': url,
  };
}

class ClassTime {
  const ClassTime({
    required this.id,
    required this.title,
    required this.academyId,
    this.group,
    this.topic,
    required this.startsAt,
    required this.endsAt,
    required this.key,
    required this.state,
  });

  factory ClassTime.fromJson(Map<String, dynamic> json) => ClassTime(
    id: json['id'] as String,
    title: json['title'] as String,
    academyId: json['academyId'] as String,
    group: json['group'] as String?,
    topic: json['topic'] as String?,
    startsAt: DateTime.parse(json['startsAt'] as String),
    endsAt: DateTime.parse(json['endsAt'] as String),
    key: json['key'] as String,
    state: ClassTimeState.parse(json['state'] as String),
  );

  final String id;
  final String title;
  final String academyId;
  final String? group;
  final String? topic;
  final DateTime startsAt;
  final DateTime endsAt;
  final String key;
  final ClassTimeState state;

  Map<String, dynamic> toJson() => {
    'id': id,
    'title': title,
    'academyId': academyId,
    'group': group,
    'topic': topic,
    'startsAt': startsAt.toUtc().toIso8601String(),
    'endsAt': endsAt.toUtc().toIso8601String(),
    'key': key,
    'state': state.name,
  };
}

class Notice {
  const Notice({
    required this.id,
    required this.type,
    required this.title,
    this.body,
    this.courseId,
    required this.read,
    required this.at,
    this.classKey,
    this.homeworkId,
    this.roomId,
  });

  factory Notice.fromJson(Map<String, dynamic> json) => Notice(
    id: json['id'] as String,
    type: json['type'] as String,
    title: json['title'] as String,
    body: json['body'] as String?,
    courseId: json['courseId'] as String?,
    read: json['read'] as bool,
    at: DateTime.parse(json['at'] as String),
    classKey: json['classKey'] as String?,
    homeworkId: json['homeworkId'] as String?,
    roomId: json['roomId'] as String?,
  );

  final String id;
  final String type;
  final String title;
  final String? body;
  final String? courseId;
  final bool read;
  final DateTime at;
  final String? classKey;
  final String? homeworkId;
  final String? roomId;

  Map<String, dynamic> toJson() => {
    'id': id,
    'type': type,
    'title': title,
    'body': body,
    'courseId': courseId,
    'read': read,
    'at': at.toUtc().toIso8601String(),
    'classKey': classKey,
    'homeworkId': homeworkId,
    'roomId': roomId,
  };
}

class PersonRef {
  const PersonRef({
    required this.id,
    required this.name,
    this.email,
    this.avatarUrl,
  });

  factory PersonRef.fromJson(Map<String, dynamic> json) => PersonRef(
    id: json['id'] as String,
    name: json['name'] as String,
    email: json['email'] as String?,
    avatarUrl: json['avatarUrl'] as String?,
  );

  final String id;
  final String name;
  final String? email;
  final String? avatarUrl;

  Map<String, dynamic> toJson() => {
    'id': id,
    'name': name,
    'email': email,
    'avatarUrl': avatarUrl,
  };
}

class PaymentToDecide {
  const PaymentToDecide({
    required this.payment,
    required this.person,
    required this.courseTitle,
  });

  factory PaymentToDecide.fromJson(Map<String, dynamic> json) => PaymentToDecide(
    payment: Payment.fromJson(json['payment'] as Map<String, dynamic>),
    person: PersonRef.fromJson(json['person'] as Map<String, dynamic>),
    courseTitle: json['courseTitle'] as String,
  );

  final Payment payment;
  final PersonRef person;
  final String courseTitle;

  Map<String, dynamic> toJson() => {
    'payment': payment.toJson(),
    'person': person.toJson(),
    'courseTitle': courseTitle,
  };
}

class Today {
  const Today({
    required this.payments,
    required this.classes,
    required this.toFinish,
    required this.toMark,
  });

  factory Today.fromJson(Map<String, dynamic> json) => Today(
    payments: [for (final e in json['payments'] as List) PaymentToDecide.fromJson(e as Map<String, dynamic>)],
    classes: [for (final e in json['classes'] as List) ClassTime.fromJson(e as Map<String, dynamic>)],
    toFinish: [for (final e in json['toFinish'] as List) ClassTime.fromJson(e as Map<String, dynamic>)],
    toMark: json['toMark'] as int,
  );

  final List<PaymentToDecide> payments;
  final List<ClassTime> classes;
  final List<ClassTime> toFinish;
  final int toMark;

  Map<String, dynamic> toJson() => {
    'payments': [for (final e in payments) e.toJson()],
    'classes': [for (final e in classes) e.toJson()],
    'toFinish': [for (final e in toFinish) e.toJson()],
    'toMark': toMark,
  };
}

class AcademyCourse {
  const AcademyCourse({
    required this.id,
    required this.title,
    required this.status,
    this.price,
    required this.lessonCount,
    required this.studentCount,
    required this.waitingCount,
  });

  factory AcademyCourse.fromJson(Map<String, dynamic> json) => AcademyCourse(
    id: json['id'] as String,
    title: json['title'] as String,
    status: AcademyCourseStatus.parse(json['status'] as String),
    price: json['price'] == null ? null : Price.fromJson(json['price'] as Map<String, dynamic>),
    lessonCount: json['lessonCount'] as int,
    studentCount: json['studentCount'] as int,
    waitingCount: json['waitingCount'] as int,
  );

  final String id;
  final String title;
  final AcademyCourseStatus status;
  final Price? price;
  final int lessonCount;
  final int studentCount;
  final int waitingCount;

  Map<String, dynamic> toJson() => {
    'id': id,
    'title': title,
    'status': status.name,
    'price': price?.toJson(),
    'lessonCount': lessonCount,
    'studentCount': studentCount,
    'waitingCount': waitingCount,
  };
}

class PersonRow {
  const PersonRow({
    required this.person,
    required this.role,
    required this.courseCount,
  });

  factory PersonRow.fromJson(Map<String, dynamic> json) => PersonRow(
    person: PersonRef.fromJson(json['person'] as Map<String, dynamic>),
    role: MembershipRole.parse(json['role'] as String),
    courseCount: json['courseCount'] as int,
  );

  final PersonRef person;
  final MembershipRole role;
  final int courseCount;

  Map<String, dynamic> toJson() => {
    'person': person.toJson(),
    'role': role.name,
    'courseCount': courseCount,
  };
}

class PeoplePage {
  const PeoplePage({
    required this.people,
    required this.total,
  });

  factory PeoplePage.fromJson(Map<String, dynamic> json) => PeoplePage(
    people: [for (final e in json['people'] as List) PersonRow.fromJson(e as Map<String, dynamic>)],
    total: json['total'] as int,
  );

  final List<PersonRow> people;
  final int total;

  Map<String, dynamic> toJson() => {
    'people': [for (final e in people) e.toJson()],
    'total': total,
  };
}

class PersonCourse {
  const PersonCourse({
    required this.id,
    required this.title,
    required this.access,
    required this.lessonCount,
    required this.doneCount,
  });

  factory PersonCourse.fromJson(Map<String, dynamic> json) => PersonCourse(
    id: json['id'] as String,
    title: json['title'] as String,
    access: CourseCardAccess.parse(json['access'] as String),
    lessonCount: json['lessonCount'] as int,
    doneCount: json['doneCount'] as int,
  );

  final String id;
  final String title;
  final CourseCardAccess access;
  final int lessonCount;
  final int doneCount;

  Map<String, dynamic> toJson() => {
    'id': id,
    'title': title,
    'access': access.name,
    'lessonCount': lessonCount,
    'doneCount': doneCount,
  };
}

class RegisterMark {
  const RegisterMark({
    required this.personId,
    required this.status,
  });

  factory RegisterMark.fromJson(Map<String, dynamic> json) => RegisterMark(
    personId: json['personId'] as String,
    status: RegisterMarkStatus.parse(json['status'] as String),
  );

  final String personId;
  final RegisterMarkStatus status;

  Map<String, dynamic> toJson() => {
    'personId': personId,
    'status': status.name,
  };
}

class AttendedClass {
  const AttendedClass({
    this.registerId,
    required this.title,
    required this.at,
    required this.status,
  });

  factory AttendedClass.fromJson(Map<String, dynamic> json) => AttendedClass(
    registerId: json['registerId'] as String?,
    title: json['title'] as String,
    at: DateTime.parse(json['at'] as String),
    status: RegisterMarkStatus.parse(json['status'] as String),
  );

  final String? registerId;
  final String title;
  final DateTime at;
  final RegisterMarkStatus status;

  Map<String, dynamic> toJson() => {
    'registerId': registerId,
    'title': title,
    'at': at.toUtc().toIso8601String(),
    'status': status.name,
  };
}

class PersonAttendance {
  const PersonAttendance({
    required this.here,
    required this.late,
    required this.away,
    required this.latest,
  });

  factory PersonAttendance.fromJson(Map<String, dynamic> json) => PersonAttendance(
    here: json['here'] as int,
    late: json['late'] as int,
    away: json['away'] as int,
    latest: [for (final e in json['latest'] as List) AttendedClass.fromJson(e as Map<String, dynamic>)],
  );

  final int here;
  final int late;
  final int away;
  final List<AttendedClass> latest;

  Map<String, dynamic> toJson() => {
    'here': here,
    'late': late,
    'away': away,
    'latest': [for (final e in latest) e.toJson()],
  };
}

class PersonDetail {
  const PersonDetail({
    required this.row,
    required this.courses,
    required this.attendance,
  });

  factory PersonDetail.fromJson(Map<String, dynamic> json) => PersonDetail(
    row: PersonRow.fromJson(json['row'] as Map<String, dynamic>),
    courses: [for (final e in json['courses'] as List) PersonCourse.fromJson(e as Map<String, dynamic>)],
    attendance: PersonAttendance.fromJson(json['attendance'] as Map<String, dynamic>),
  );

  final PersonRow row;
  final List<PersonCourse> courses;
  final PersonAttendance attendance;

  Map<String, dynamic> toJson() => {
    'row': row.toJson(),
    'courses': [for (final e in courses) e.toJson()],
    'attendance': attendance.toJson(),
  };
}

class CourseList {
  const CourseList({
    required this.courses,
  });

  factory CourseList.fromJson(Map<String, dynamic> json) => CourseList(
    courses: [for (final e in json['courses'] as List) CourseCard.fromJson(e as Map<String, dynamic>)],
  );

  final List<CourseCard> courses;

  Map<String, dynamic> toJson() => {
    'courses': [for (final e in courses) e.toJson()],
  };
}

class AcademyCourseList {
  const AcademyCourseList({
    required this.courses,
  });

  factory AcademyCourseList.fromJson(Map<String, dynamic> json) => AcademyCourseList(
    courses: [for (final e in json['courses'] as List) AcademyCourse.fromJson(e as Map<String, dynamic>)],
  );

  final List<AcademyCourse> courses;

  Map<String, dynamic> toJson() => {
    'courses': [for (final e in courses) e.toJson()],
  };
}

class NoticeList {
  const NoticeList({
    required this.notices,
  });

  factory NoticeList.fromJson(Map<String, dynamic> json) => NoticeList(
    notices: [for (final e in json['notices'] as List) Notice.fromJson(e as Map<String, dynamic>)],
  );

  final List<Notice> notices;

  Map<String, dynamic> toJson() => {
    'notices': [for (final e in notices) e.toJson()],
  };
}

class ClassList {
  const ClassList({
    required this.classes,
    required this.recaps,
  });

  factory ClassList.fromJson(Map<String, dynamic> json) => ClassList(
    classes: [for (final e in json['classes'] as List) ClassTime.fromJson(e as Map<String, dynamic>)],
    recaps: [for (final e in json['recaps'] as List) ClassTime.fromJson(e as Map<String, dynamic>)],
  );

  final List<ClassTime> classes;
  final List<ClassTime> recaps;

  Map<String, dynamic> toJson() => {
    'classes': [for (final e in classes) e.toJson()],
    'recaps': [for (final e in recaps) e.toJson()],
  };
}

class PaymentAccounts {
  const PaymentAccounts({
    required this.accounts,
  });

  factory PaymentAccounts.fromJson(Map<String, dynamic> json) => PaymentAccounts(
    accounts: [for (final e in json['accounts'] as List) PaymentAccount.fromJson(e as Map<String, dynamic>)],
  );

  final List<PaymentAccount> accounts;

  Map<String, dynamic> toJson() => {
    'accounts': [for (final e in accounts) e.toJson()],
  };
}

class QuizAttempt {
  const QuizAttempt({
    required this.answers,
  });

  factory QuizAttempt.fromJson(Map<String, dynamic> json) => QuizAttempt(
    answers: {for (final e in (json['answers'] as Map<String, dynamic>).entries) e.key: [for (final e in e.value as List) e as int]},
  );

  final Map<String, List<int>> answers;

  Map<String, dynamic> toJson() => {
    'answers': answers,
  };
}

class PaymentDecision {
  const PaymentDecision({
    required this.decision,
    this.note,
  });

  factory PaymentDecision.fromJson(Map<String, dynamic> json) => PaymentDecision(
    decision: PaymentDecisionDecision.parse(json['decision'] as String),
    note: json['note'] as String?,
  );

  final PaymentDecisionDecision decision;
  final String? note;

  Map<String, dynamic> toJson() => {
    'decision': decision.name,
    'note': note,
  };
}

class GiveCourse {
  const GiveCourse({
    required this.personId,
    required this.courseId,
  });

  factory GiveCourse.fromJson(Map<String, dynamic> json) => GiveCourse(
    personId: json['personId'] as String,
    courseId: json['courseId'] as String,
  );

  final String personId;
  final String courseId;

  Map<String, dynamic> toJson() => {
    'personId': personId,
    'courseId': courseId,
  };
}

class FileRef {
  const FileRef({
    required this.key,
    required this.name,
    required this.size,
    required this.url,
  });

  factory FileRef.fromJson(Map<String, dynamic> json) => FileRef(
    key: json['key'] as String,
    name: json['name'] as String,
    size: json['size'] as int,
    url: json['url'] as String,
  );

  final String key;
  final String name;
  final int size;
  final String url;

  Map<String, dynamic> toJson() => {
    'key': key,
    'name': name,
    'size': size,
    'url': url,
  };
}

class UploadRequest {
  const UploadRequest({
    required this.academyId,
    required this.use,
    required this.name,
    required this.size,
  });

  factory UploadRequest.fromJson(Map<String, dynamic> json) => UploadRequest(
    academyId: json['academyId'] as String,
    use: UploadRequestUse.parse(json['use'] as String),
    name: json['name'] as String,
    size: json['size'] as int,
  );

  final String academyId;
  final UploadRequestUse use;
  final String name;
  final int size;

  Map<String, dynamic> toJson() => {
    'academyId': academyId,
    'use': use.name,
    'name': name,
    'size': size,
  };
}

class Upload {
  const Upload({
    required this.path,
    required this.url,
    required this.type,
  });

  factory Upload.fromJson(Map<String, dynamic> json) => Upload(
    path: json['path'] as String,
    url: json['url'] as String,
    type: json['type'] as String,
  );

  final String path;
  final String url;
  final String type;

  Map<String, dynamic> toJson() => {
    'path': path,
    'url': url,
    'type': type,
  };
}

class Uploaded {
  const Uploaded({
    required this.path,
    required this.name,
  });

  factory Uploaded.fromJson(Map<String, dynamic> json) => Uploaded(
    path: json['path'] as String,
    name: json['name'] as String,
  );

  final String path;
  final String name;

  Map<String, dynamic> toJson() => {
    'path': path,
    'name': name,
  };
}

class Group {
  const Group({
    required this.id,
    required this.name,
    required this.count,
  });

  factory Group.fromJson(Map<String, dynamic> json) => Group(
    id: json['id'] as String,
    name: json['name'] as String,
    count: json['count'] as int,
  );

  final String id;
  final String name;
  final int count;

  Map<String, dynamic> toJson() => {
    'id': id,
    'name': name,
    'count': count,
  };
}

class GroupList {
  const GroupList({
    required this.groups,
  });

  factory GroupList.fromJson(Map<String, dynamic> json) => GroupList(
    groups: [for (final e in json['groups'] as List) Group.fromJson(e as Map<String, dynamic>)],
  );

  final List<Group> groups;

  Map<String, dynamic> toJson() => {
    'groups': [for (final e in groups) e.toJson()],
  };
}

class ClassFile {
  const ClassFile({
    required this.id,
    required this.academyId,
    required this.title,
    this.note,
    this.folder,
    this.group,
    this.groupId,
    required this.kind,
    required this.pinned,
    required this.shared,
    required this.at,
    this.file,
    this.link,
    required this.mustConfirm,
    required this.confirmed,
  });

  factory ClassFile.fromJson(Map<String, dynamic> json) => ClassFile(
    id: json['id'] as String,
    academyId: json['academyId'] as String,
    title: json['title'] as String,
    note: json['note'] as String?,
    folder: json['folder'] as String?,
    group: json['group'] as String?,
    groupId: json['groupId'] as String?,
    kind: ClassFileKind.parse(json['kind'] as String),
    pinned: json['pinned'] as bool,
    shared: json['shared'] as bool,
    at: DateTime.parse(json['at'] as String),
    file: json['file'] == null ? null : FileRef.fromJson(json['file'] as Map<String, dynamic>),
    link: json['link'] as String?,
    mustConfirm: json['mustConfirm'] as bool,
    confirmed: json['confirmed'] as bool,
  );

  final String id;
  final String academyId;
  final String title;
  final String? note;
  final String? folder;
  final String? group;
  final String? groupId;
  final ClassFileKind kind;
  final bool pinned;
  final bool shared;
  final DateTime at;
  final FileRef? file;
  final String? link;
  final bool mustConfirm;
  final bool confirmed;

  Map<String, dynamic> toJson() => {
    'id': id,
    'academyId': academyId,
    'title': title,
    'note': note,
    'folder': folder,
    'group': group,
    'groupId': groupId,
    'kind': kind.name,
    'pinned': pinned,
    'shared': shared,
    'at': at.toUtc().toIso8601String(),
    'file': file?.toJson(),
    'link': link,
    'mustConfirm': mustConfirm,
    'confirmed': confirmed,
  };
}

class ClassFileList {
  const ClassFileList({
    required this.files,
  });

  factory ClassFileList.fromJson(Map<String, dynamic> json) => ClassFileList(
    files: [for (final e in json['files'] as List) ClassFile.fromJson(e as Map<String, dynamic>)],
  );

  final List<ClassFile> files;

  Map<String, dynamic> toJson() => {
    'files': [for (final e in files) e.toJson()],
  };
}

class ClassFileDraft {
  const ClassFileDraft({
    required this.title,
    this.note,
    this.folder,
    this.groupId,
    required this.pinned,
    required this.shared,
    this.upload,
    this.link,
  });

  factory ClassFileDraft.fromJson(Map<String, dynamic> json) => ClassFileDraft(
    title: json['title'] as String,
    note: json['note'] as String?,
    folder: json['folder'] as String?,
    groupId: json['groupId'] as String?,
    pinned: json['pinned'] as bool,
    shared: json['shared'] as bool,
    upload: json['upload'] == null ? null : Uploaded.fromJson(json['upload'] as Map<String, dynamic>),
    link: json['link'] as String?,
  );

  final String title;
  final String? note;
  final String? folder;
  final String? groupId;
  final bool pinned;
  final bool shared;
  final Uploaded? upload;
  final String? link;

  Map<String, dynamic> toJson() => {
    'title': title,
    'note': note,
    'folder': folder,
    'groupId': groupId,
    'pinned': pinned,
    'shared': shared,
    'upload': upload?.toJson(),
    'link': link,
  };
}

class LastSaid {
  const LastSaid({
    required this.by,
    required this.mine,
    required this.text,
    required this.at,
  });

  factory LastSaid.fromJson(Map<String, dynamic> json) => LastSaid(
    by: json['by'] as String,
    mine: json['mine'] as bool,
    text: json['text'] as String,
    at: DateTime.parse(json['at'] as String),
  );

  final String by;
  final bool mine;
  final String text;
  final DateTime at;

  Map<String, dynamic> toJson() => {
    'by': by,
    'mine': mine,
    'text': text,
    'at': at.toUtc().toIso8601String(),
  };
}

class Room {
  const Room({
    required this.id,
    required this.academyId,
    required this.academy,
    required this.name,
    this.about,
    this.group,
    this.groupId,
    required this.unread,
    this.last,
  });

  factory Room.fromJson(Map<String, dynamic> json) => Room(
    id: json['id'] as String,
    academyId: json['academyId'] as String,
    academy: json['academy'] as String,
    name: json['name'] as String,
    about: json['about'] as String?,
    group: json['group'] as String?,
    groupId: json['groupId'] as String?,
    unread: json['unread'] as int,
    last: json['last'] == null ? null : LastSaid.fromJson(json['last'] as Map<String, dynamic>),
  );

  final String id;
  final String academyId;
  final String academy;
  final String name;
  final String? about;
  final String? group;
  final String? groupId;
  final int unread;
  final LastSaid? last;

  Map<String, dynamic> toJson() => {
    'id': id,
    'academyId': academyId,
    'academy': academy,
    'name': name,
    'about': about,
    'group': group,
    'groupId': groupId,
    'unread': unread,
    'last': last?.toJson(),
  };
}

class RoomList {
  const RoomList({
    required this.rooms,
  });

  factory RoomList.fromJson(Map<String, dynamic> json) => RoomList(
    rooms: [for (final e in json['rooms'] as List) Room.fromJson(e as Map<String, dynamic>)],
  );

  final List<Room> rooms;

  Map<String, dynamic> toJson() => {
    'rooms': [for (final e in rooms) e.toJson()],
  };
}

class RoomDraft {
  const RoomDraft({
    required this.name,
    this.about,
    this.groupId,
  });

  factory RoomDraft.fromJson(Map<String, dynamic> json) => RoomDraft(
    name: json['name'] as String,
    about: json['about'] as String?,
    groupId: json['groupId'] as String?,
  );

  final String name;
  final String? about;
  final String? groupId;

  Map<String, dynamic> toJson() => {
    'name': name,
    'about': about,
    'groupId': groupId,
  };
}

class Author {
  const Author({
    required this.id,
    required this.name,
    this.avatarUrl,
    required this.staff,
  });

  factory Author.fromJson(Map<String, dynamic> json) => Author(
    id: json['id'] as String,
    name: json['name'] as String,
    avatarUrl: json['avatarUrl'] as String?,
    staff: json['staff'] as bool,
  );

  final String id;
  final String name;
  final String? avatarUrl;
  final bool staff;

  Map<String, dynamic> toJson() => {
    'id': id,
    'name': name,
    'avatarUrl': avatarUrl,
    'staff': staff,
  };
}

class Quoted {
  const Quoted({
    required this.id,
    required this.by,
    required this.text,
  });

  factory Quoted.fromJson(Map<String, dynamic> json) => Quoted(
    id: json['id'] as String,
    by: json['by'] as String,
    text: json['text'] as String,
  );

  final String id;
  final String by;
  final String text;

  Map<String, dynamic> toJson() => {
    'id': id,
    'by': by,
    'text': text,
  };
}

class Message {
  const Message({
    required this.id,
    required this.by,
    required this.mine,
    required this.canRemove,
    required this.blocked,
    required this.text,
    required this.files,
    this.replyTo,
    required this.at,
  });

  factory Message.fromJson(Map<String, dynamic> json) => Message(
    id: json['id'] as String,
    by: Author.fromJson(json['by'] as Map<String, dynamic>),
    mine: json['mine'] as bool,
    canRemove: json['canRemove'] as bool,
    blocked: json['blocked'] as bool,
    text: json['text'] as String,
    files: [for (final e in json['files'] as List) FileRef.fromJson(e as Map<String, dynamic>)],
    replyTo: json['replyTo'] == null ? null : Quoted.fromJson(json['replyTo'] as Map<String, dynamic>),
    at: DateTime.parse(json['at'] as String),
  );

  final String id;
  final Author by;
  final bool mine;
  final bool canRemove;
  final bool blocked;
  final String text;
  final List<FileRef> files;
  final Quoted? replyTo;
  final DateTime at;

  Map<String, dynamic> toJson() => {
    'id': id,
    'by': by.toJson(),
    'mine': mine,
    'canRemove': canRemove,
    'blocked': blocked,
    'text': text,
    'files': [for (final e in files) e.toJson()],
    'replyTo': replyTo?.toJson(),
    'at': at.toUtc().toIso8601String(),
  };
}

class MessagePage {
  const MessagePage({
    required this.room,
    required this.messages,
    required this.more,
    required this.stamp,
  });

  factory MessagePage.fromJson(Map<String, dynamic> json) => MessagePage(
    room: Room.fromJson(json['room'] as Map<String, dynamic>),
    messages: [for (final e in json['messages'] as List) Message.fromJson(e as Map<String, dynamic>)],
    more: json['more'] as bool,
    stamp: json['stamp'] as String,
  );

  final Room room;
  final List<Message> messages;
  final bool more;
  final String stamp;

  Map<String, dynamic> toJson() => {
    'room': room.toJson(),
    'messages': [for (final e in messages) e.toJson()],
    'more': more,
    'stamp': stamp,
  };
}

class RoomStamp {
  const RoomStamp({
    required this.stamp,
  });

  factory RoomStamp.fromJson(Map<String, dynamic> json) => RoomStamp(
    stamp: json['stamp'] as String,
  );

  final String stamp;

  Map<String, dynamic> toJson() => {
    'stamp': stamp,
  };
}

class MessageDraft {
  const MessageDraft({
    required this.text,
    this.replyTo,
    required this.uploads,
  });

  factory MessageDraft.fromJson(Map<String, dynamic> json) => MessageDraft(
    text: json['text'] as String,
    replyTo: json['replyTo'] as String?,
    uploads: [for (final e in json['uploads'] as List) Uploaded.fromJson(e as Map<String, dynamic>)],
  );

  final String text;
  final String? replyTo;
  final List<Uploaded> uploads;

  Map<String, dynamic> toJson() => {
    'text': text,
    'replyTo': replyTo,
    'uploads': [for (final e in uploads) e.toJson()],
  };
}

class ReadUpTo {
  const ReadUpTo({
    required this.messageId,
  });

  factory ReadUpTo.fromJson(Map<String, dynamic> json) => ReadUpTo(
    messageId: json['messageId'] as String,
  );

  final String messageId;

  Map<String, dynamic> toJson() => {
    'messageId': messageId,
  };
}

class Homework {
  const Homework({
    required this.id,
    required this.title,
    required this.academyId,
    this.group,
    required this.dueAt,
    required this.points,
    required this.state,
    this.grade,
  });

  factory Homework.fromJson(Map<String, dynamic> json) => Homework(
    id: json['id'] as String,
    title: json['title'] as String,
    academyId: json['academyId'] as String,
    group: json['group'] as String?,
    dueAt: DateTime.parse(json['dueAt'] as String),
    points: json['points'] as int,
    state: HomeworkState.parse(json['state'] as String),
    grade: json['grade'] as num?,
  );

  final String id;
  final String title;
  final String academyId;
  final String? group;
  final DateTime dueAt;
  final int points;
  final HomeworkState state;
  final num? grade;

  Map<String, dynamic> toJson() => {
    'id': id,
    'title': title,
    'academyId': academyId,
    'group': group,
    'dueAt': dueAt.toUtc().toIso8601String(),
    'points': points,
    'state': state.name,
    'grade': grade,
  };
}

class HomeworkList {
  const HomeworkList({
    required this.homework,
  });

  factory HomeworkList.fromJson(Map<String, dynamic> json) => HomeworkList(
    homework: [for (final e in json['homework'] as List) Homework.fromJson(e as Map<String, dynamic>)],
  );

  final List<Homework> homework;

  Map<String, dynamic> toJson() => {
    'homework': [for (final e in homework) e.toJson()],
  };
}

class Criterion {
  const Criterion({
    required this.title,
    required this.points,
    this.note,
  });

  factory Criterion.fromJson(Map<String, dynamic> json) => Criterion(
    title: json['title'] as String,
    points: json['points'] as int,
    note: json['note'] as String?,
  );

  final String title;
  final int points;
  final String? note;

  Map<String, dynamic> toJson() => {
    'title': title,
    'points': points,
    'note': note,
  };
}

class Answer {
  const Answer({
    required this.id,
    this.text,
    this.link,
    this.file,
    required this.sentAt,
    required this.late,
    required this.state,
    this.grade,
    this.feedback,
    this.markedAt,
  });

  factory Answer.fromJson(Map<String, dynamic> json) => Answer(
    id: json['id'] as String,
    text: json['text'] as String?,
    link: json['link'] as String?,
    file: json['file'] == null ? null : FileRef.fromJson(json['file'] as Map<String, dynamic>),
    sentAt: DateTime.parse(json['sentAt'] as String),
    late: json['late'] as bool,
    state: HomeworkState.parse(json['state'] as String),
    grade: json['grade'] as num?,
    feedback: json['feedback'] as String?,
    markedAt: json['markedAt'] == null ? null : DateTime.parse(json['markedAt'] as String),
  );

  final String id;
  final String? text;
  final String? link;
  final FileRef? file;
  final DateTime sentAt;
  final bool late;
  final HomeworkState state;
  final num? grade;
  final String? feedback;
  final DateTime? markedAt;

  Map<String, dynamic> toJson() => {
    'id': id,
    'text': text,
    'link': link,
    'file': file?.toJson(),
    'sentAt': sentAt.toUtc().toIso8601String(),
    'late': late,
    'state': state.name,
    'grade': grade,
    'feedback': feedback,
    'markedAt': markedAt?.toUtc().toIso8601String(),
  };
}

class HomeworkPage {
  const HomeworkPage({
    required this.homework,
    this.text,
    required this.files,
    required this.criteria,
    required this.accepts,
    this.answer,
  });

  factory HomeworkPage.fromJson(Map<String, dynamic> json) => HomeworkPage(
    homework: Homework.fromJson(json['homework'] as Map<String, dynamic>),
    text: json['text'] as String?,
    files: [for (final e in json['files'] as List) FileRef.fromJson(e as Map<String, dynamic>)],
    criteria: [for (final e in json['criteria'] as List) Criterion.fromJson(e as Map<String, dynamic>)],
    accepts: HomeworkPageAccepts.parse(json['accepts'] as String),
    answer: json['answer'] == null ? null : Answer.fromJson(json['answer'] as Map<String, dynamic>),
  );

  final Homework homework;
  final String? text;
  final List<FileRef> files;
  final List<Criterion> criteria;
  final HomeworkPageAccepts accepts;
  final Answer? answer;

  Map<String, dynamic> toJson() => {
    'homework': homework.toJson(),
    'text': text,
    'files': [for (final e in files) e.toJson()],
    'criteria': [for (final e in criteria) e.toJson()],
    'accepts': accepts.name,
    'answer': answer?.toJson(),
  };
}

class AnswerDraft {
  const AnswerDraft({
    this.text,
    this.link,
    this.upload,
    required this.keepFile,
  });

  factory AnswerDraft.fromJson(Map<String, dynamic> json) => AnswerDraft(
    text: json['text'] as String?,
    link: json['link'] as String?,
    upload: json['upload'] == null ? null : Uploaded.fromJson(json['upload'] as Map<String, dynamic>),
    keepFile: json['keepFile'] as bool,
  );

  final String? text;
  final String? link;
  final Uploaded? upload;
  final bool keepFile;

  Map<String, dynamic> toJson() => {
    'text': text,
    'link': link,
    'upload': upload?.toJson(),
    'keepFile': keepFile,
  };
}

class HomeworkRow {
  const HomeworkRow({
    required this.id,
    required this.title,
    this.group,
    this.groupId,
    required this.dueAt,
    required this.points,
    required this.studentCount,
    required this.sentCount,
    required this.toMarkCount,
    required this.shared,
  });

  factory HomeworkRow.fromJson(Map<String, dynamic> json) => HomeworkRow(
    id: json['id'] as String,
    title: json['title'] as String,
    group: json['group'] as String?,
    groupId: json['groupId'] as String?,
    dueAt: DateTime.parse(json['dueAt'] as String),
    points: json['points'] as int,
    studentCount: json['studentCount'] as int,
    sentCount: json['sentCount'] as int,
    toMarkCount: json['toMarkCount'] as int,
    shared: json['shared'] as bool,
  );

  final String id;
  final String title;
  final String? group;
  final String? groupId;
  final DateTime dueAt;
  final int points;
  final int studentCount;
  final int sentCount;
  final int toMarkCount;
  final bool shared;

  Map<String, dynamic> toJson() => {
    'id': id,
    'title': title,
    'group': group,
    'groupId': groupId,
    'dueAt': dueAt.toUtc().toIso8601String(),
    'points': points,
    'studentCount': studentCount,
    'sentCount': sentCount,
    'toMarkCount': toMarkCount,
    'shared': shared,
  };
}

class HomeworkRowList {
  const HomeworkRowList({
    required this.homework,
  });

  factory HomeworkRowList.fromJson(Map<String, dynamic> json) => HomeworkRowList(
    homework: [for (final e in json['homework'] as List) HomeworkRow.fromJson(e as Map<String, dynamic>)],
  );

  final List<HomeworkRow> homework;

  Map<String, dynamic> toJson() => {
    'homework': [for (final e in homework) e.toJson()],
  };
}

class StudentAnswer {
  const StudentAnswer({
    required this.person,
    this.answer,
  });

  factory StudentAnswer.fromJson(Map<String, dynamic> json) => StudentAnswer(
    person: PersonRef.fromJson(json['person'] as Map<String, dynamic>),
    answer: json['answer'] == null ? null : Answer.fromJson(json['answer'] as Map<String, dynamic>),
  );

  final PersonRef person;
  final Answer? answer;

  Map<String, dynamic> toJson() => {
    'person': person.toJson(),
    'answer': answer?.toJson(),
  };
}

class MarkingPage {
  const MarkingPage({
    required this.row,
    this.text,
    required this.files,
    required this.criteria,
    required this.accepts,
    required this.answers,
  });

  factory MarkingPage.fromJson(Map<String, dynamic> json) => MarkingPage(
    row: HomeworkRow.fromJson(json['row'] as Map<String, dynamic>),
    text: json['text'] as String?,
    files: [for (final e in json['files'] as List) FileRef.fromJson(e as Map<String, dynamic>)],
    criteria: [for (final e in json['criteria'] as List) Criterion.fromJson(e as Map<String, dynamic>)],
    accepts: HomeworkPageAccepts.parse(json['accepts'] as String),
    answers: [for (final e in json['answers'] as List) StudentAnswer.fromJson(e as Map<String, dynamic>)],
  );

  final HomeworkRow row;
  final String? text;
  final List<FileRef> files;
  final List<Criterion> criteria;
  final HomeworkPageAccepts accepts;
  final List<StudentAnswer> answers;

  Map<String, dynamic> toJson() => {
    'row': row.toJson(),
    'text': text,
    'files': [for (final e in files) e.toJson()],
    'criteria': [for (final e in criteria) e.toJson()],
    'accepts': accepts.name,
    'answers': [for (final e in answers) e.toJson()],
  };
}

class HomeworkDraft {
  const HomeworkDraft({
    required this.title,
    this.text,
    this.groupId,
    required this.dueAt,
    required this.shared,
    required this.points,
    required this.accepts,
    required this.criteria,
    required this.keep,
    required this.uploads,
  });

  factory HomeworkDraft.fromJson(Map<String, dynamic> json) => HomeworkDraft(
    title: json['title'] as String,
    text: json['text'] as String?,
    groupId: json['groupId'] as String?,
    dueAt: DateTime.parse(json['dueAt'] as String),
    shared: json['shared'] as bool,
    points: json['points'] as int,
    accepts: HomeworkPageAccepts.parse(json['accepts'] as String),
    criteria: [for (final e in json['criteria'] as List) Criterion.fromJson(e as Map<String, dynamic>)],
    keep: [for (final e in json['keep'] as List) e as String],
    uploads: [for (final e in json['uploads'] as List) Uploaded.fromJson(e as Map<String, dynamic>)],
  );

  final String title;
  final String? text;
  final String? groupId;
  final DateTime dueAt;
  final bool shared;
  final int points;
  final HomeworkPageAccepts accepts;
  final List<Criterion> criteria;
  final List<String> keep;
  final List<Uploaded> uploads;

  Map<String, dynamic> toJson() => {
    'title': title,
    'text': text,
    'groupId': groupId,
    'dueAt': dueAt.toUtc().toIso8601String(),
    'shared': shared,
    'points': points,
    'accepts': accepts.name,
    'criteria': [for (final e in criteria) e.toJson()],
    'keep': keep,
    'uploads': [for (final e in uploads) e.toJson()],
  };
}

class Mark {
  const Mark({
    this.grade,
    this.feedback,
    required this.again,
  });

  factory Mark.fromJson(Map<String, dynamic> json) => Mark(
    grade: json['grade'] as num?,
    feedback: json['feedback'] as String?,
    again: json['again'] as bool,
  );

  final num? grade;
  final String? feedback;
  final bool again;

  Map<String, dynamic> toJson() => {
    'grade': grade,
    'feedback': feedback,
    'again': again,
  };
}

class Slide {
  const Slide({
    required this.title,
    required this.lines,
  });

  factory Slide.fromJson(Map<String, dynamic> json) => Slide(
    title: json['title'] as String,
    lines: [for (final e in json['lines'] as List) e as String],
  );

  final String title;
  final List<String> lines;

  Map<String, dynamic> toJson() => {
    'title': title,
    'lines': lines,
  };
}

class PlanStep {
  const PlanStep({
    required this.id,
    required this.kind,
    required this.title,
    required this.minutes,
    required this.slides,
    required this.question,
    required this.options,
    required this.mix,
    required this.note,
  });

  factory PlanStep.fromJson(Map<String, dynamic> json) => PlanStep(
    id: json['id'] as String,
    kind: PlanStepKind.parse(json['kind'] as String),
    title: json['title'] as String,
    minutes: json['minutes'] as int,
    slides: [for (final e in json['slides'] as List) Slide.fromJson(e as Map<String, dynamic>)],
    question: json['question'] as String,
    options: [for (final e in json['options'] as List) e as String],
    mix: json['mix'] as bool,
    note: json['note'] as String,
  );

  final String id;
  final PlanStepKind kind;
  final String title;
  final int minutes;
  final List<Slide> slides;
  final String question;
  final List<String> options;
  final bool mix;
  final String note;

  Map<String, dynamic> toJson() => {
    'id': id,
    'kind': kind.name,
    'title': title,
    'minutes': minutes,
    'slides': [for (final e in slides) e.toJson()],
    'question': question,
    'options': options,
    'mix': mix,
    'note': note,
  };
}

class ClassPlan {
  const ClassPlan({
    required this.steps,
  });

  factory ClassPlan.fromJson(Map<String, dynamic> json) => ClassPlan(
    steps: [for (final e in json['steps'] as List) PlanStep.fromJson(e as Map<String, dynamic>)],
  );

  final List<PlanStep> steps;

  Map<String, dynamic> toJson() => {
    'steps': [for (final e in steps) e.toJson()],
  };
}

class Seat {
  const Seat({
    required this.id,
    required this.name,
    this.avatarUrl,
    required this.here,
    required this.hand,
    this.table,
  });

  factory Seat.fromJson(Map<String, dynamic> json) => Seat(
    id: json['id'] as String,
    name: json['name'] as String,
    avatarUrl: json['avatarUrl'] as String?,
    here: json['here'] as bool,
    hand: json['hand'] as bool,
    table: json['table'] as int?,
  );

  final String id;
  final String name;
  final String? avatarUrl;
  final bool here;
  final bool hand;
  final int? table;

  Map<String, dynamic> toJson() => {
    'id': id,
    'name': name,
    'avatarUrl': avatarUrl,
    'here': here,
    'hand': hand,
    'table': table,
  };
}

class LiveQuestion {
  const LiveQuestion({
    required this.id,
    required this.text,
    this.by,
    required this.mine,
    required this.votes,
    required this.voted,
    required this.answered,
    this.answer,
  });

  factory LiveQuestion.fromJson(Map<String, dynamic> json) => LiveQuestion(
    id: json['id'] as String,
    text: json['text'] as String,
    by: json['by'] as String?,
    mine: json['mine'] as bool,
    votes: json['votes'] as int,
    voted: json['voted'] as bool,
    answered: json['answered'] as bool,
    answer: json['answer'] as String?,
  );

  final String id;
  final String text;
  final String? by;
  final bool mine;
  final int votes;
  final bool voted;
  final bool answered;
  final String? answer;

  Map<String, dynamic> toJson() => {
    'id': id,
    'text': text,
    'by': by,
    'mine': mine,
    'votes': votes,
    'voted': voted,
    'answered': answered,
    'answer': answer,
  };
}

class LiveStep {
  const LiveStep({
    required this.id,
    required this.index,
    required this.kind,
    required this.title,
    required this.minutes,
    required this.startedAt,
    this.slide,
    required this.question,
    required this.options,
    this.tally,
  });

  factory LiveStep.fromJson(Map<String, dynamic> json) => LiveStep(
    id: json['id'] as String,
    index: json['index'] as int,
    kind: PlanStepKind.parse(json['kind'] as String),
    title: json['title'] as String,
    minutes: json['minutes'] as int,
    startedAt: DateTime.parse(json['startedAt'] as String),
    slide: json['slide'] == null ? null : Slide.fromJson(json['slide'] as Map<String, dynamic>),
    question: json['question'] as String,
    options: [for (final e in json['options'] as List) e as String],
    tally: json['tally'] == null ? null : [for (final e in json['tally'] as List) e as int],
  );

  final String id;
  final int index;
  final PlanStepKind kind;
  final String title;
  final int minutes;
  final DateTime startedAt;
  final Slide? slide;
  final String question;
  final List<String> options;
  final List<int>? tally;

  Map<String, dynamic> toJson() => {
    'id': id,
    'index': index,
    'kind': kind.name,
    'title': title,
    'minutes': minutes,
    'startedAt': startedAt.toUtc().toIso8601String(),
    'slide': slide?.toJson(),
    'question': question,
    'options': options,
    'tally': tally,
  };
}

class LiveMe {
  const LiveMe({
    required this.teaching,
    this.answer,
    required this.hand,
    required this.lost,
    this.table,
    required this.speaking,
    required this.mayTalk,
    required this.notes,
  });

  factory LiveMe.fromJson(Map<String, dynamic> json) => LiveMe(
    teaching: json['teaching'] as bool,
    answer: json['answer'] as int?,
    hand: json['hand'] as bool,
    lost: json['lost'] as bool,
    table: json['table'] as int?,
    speaking: json['speaking'] as bool,
    mayTalk: json['mayTalk'] as bool,
    notes: json['notes'] as String,
  );

  final bool teaching;
  final int? answer;
  final bool hand;
  final bool lost;
  final int? table;
  final bool speaking;
  final bool mayTalk;
  final String notes;

  Map<String, dynamic> toJson() => {
    'teaching': teaching,
    'answer': answer,
    'hand': hand,
    'lost': lost,
    'table': table,
    'speaking': speaking,
    'mayTalk': mayTalk,
    'notes': notes,
  };
}

class LiveClass {
  const LiveClass({
    required this.time,
    required this.now,
    this.startedAt,
    this.teacher,
    this.speakerId,
    required this.steps,
    this.step,
    this.asking,
    required this.seats,
    required this.questions,
    required this.board,
    required this.me,
  });

  factory LiveClass.fromJson(Map<String, dynamic> json) => LiveClass(
    time: ClassTime.fromJson(json['time'] as Map<String, dynamic>),
    now: DateTime.parse(json['now'] as String),
    startedAt: json['startedAt'] == null ? null : DateTime.parse(json['startedAt'] as String),
    teacher: json['teacher'] == null ? null : Seat.fromJson(json['teacher'] as Map<String, dynamic>),
    speakerId: json['speakerId'] as String?,
    steps: json['steps'] as int,
    step: json['step'] == null ? null : LiveStep.fromJson(json['step'] as Map<String, dynamic>),
    asking: json['asking'] as String?,
    seats: [for (final e in json['seats'] as List) Seat.fromJson(e as Map<String, dynamic>)],
    questions: [for (final e in json['questions'] as List) LiveQuestion.fromJson(e as Map<String, dynamic>)],
    board: [for (final e in json['board'] as List) e as String],
    me: LiveMe.fromJson(json['me'] as Map<String, dynamic>),
  );

  final ClassTime time;
  final DateTime now;
  final DateTime? startedAt;
  final Seat? teacher;
  final String? speakerId;
  final int steps;
  final LiveStep? step;
  final String? asking;
  final List<Seat> seats;
  final List<LiveQuestion> questions;
  final List<String> board;
  final LiveMe me;

  Map<String, dynamic> toJson() => {
    'time': time.toJson(),
    'now': now.toUtc().toIso8601String(),
    'startedAt': startedAt?.toUtc().toIso8601String(),
    'teacher': teacher?.toJson(),
    'speakerId': speakerId,
    'steps': steps,
    'step': step?.toJson(),
    'asking': asking,
    'seats': [for (final e in seats) e.toJson()],
    'questions': [for (final e in questions) e.toJson()],
    'board': board,
    'me': me.toJson(),
  };
}

class SeatMark {
  const SeatMark({
    required this.id,
    this.answer,
    required this.lost,
    required this.spoke,
    required this.late,
  });

  factory SeatMark.fromJson(Map<String, dynamic> json) => SeatMark(
    id: json['id'] as String,
    answer: json['answer'] as int?,
    lost: json['lost'] as bool,
    spoke: json['spoke'] as bool,
    late: json['late'] as bool,
  );

  final String id;
  final int? answer;
  final bool lost;
  final bool spoke;
  final bool late;

  Map<String, dynamic> toJson() => {
    'id': id,
    'answer': answer,
    'lost': lost,
    'spoke': spoke,
    'late': late,
  };
}

class LiveRoom {
  const LiveRoom({
    required this.live,
    required this.plan,
    required this.marks,
    required this.slide,
    required this.openMics,
    required this.tables,
    required this.canStart,
  });

  factory LiveRoom.fromJson(Map<String, dynamic> json) => LiveRoom(
    live: LiveClass.fromJson(json['live'] as Map<String, dynamic>),
    plan: [for (final e in json['plan'] as List) PlanStep.fromJson(e as Map<String, dynamic>)],
    marks: [for (final e in json['marks'] as List) SeatMark.fromJson(e as Map<String, dynamic>)],
    slide: json['slide'] as int,
    openMics: json['openMics'] as bool,
    tables: json['tables'] as int,
    canStart: json['canStart'] as bool,
  );

  final LiveClass live;
  final List<PlanStep> plan;
  final List<SeatMark> marks;
  final int slide;
  final bool openMics;
  final int tables;
  final bool canStart;

  Map<String, dynamic> toJson() => {
    'live': live.toJson(),
    'plan': [for (final e in plan) e.toJson()],
    'marks': [for (final e in marks) e.toJson()],
    'slide': slide,
    'openMics': openMics,
    'tables': tables,
    'canStart': canStart,
  };
}

class Here {
  const Here({
    required this.here,
  });

  factory Here.fromJson(Map<String, dynamic> json) => Here(
    here: json['here'] as bool,
  );

  final bool here;

  Map<String, dynamic> toJson() => {
    'here': here,
  };
}

class LiveAct {
  const LiveAct({
    required this.what,
    this.stepId,
    this.value,
    this.on,
    this.text,
    this.questionId,
  });

  factory LiveAct.fromJson(Map<String, dynamic> json) => LiveAct(
    what: LiveActWhat.parse(json['what'] as String),
    stepId: json['stepId'] as String?,
    value: json['value'] as int?,
    on: json['on'] as bool?,
    text: json['text'] as String?,
    questionId: json['questionId'] as String?,
  );

  final LiveActWhat what;
  final String? stepId;
  final int? value;
  final bool? on;
  final String? text;
  final String? questionId;

  Map<String, dynamic> toJson() => {
    'what': what.name,
    'stepId': stepId,
    'value': value,
    'on': on,
    'text': text,
    'questionId': questionId,
  };
}

class LiveLead {
  const LiveLead({
    required this.what,
    this.index,
    this.on,
    this.personId,
    this.questionId,
    this.text,
  });

  factory LiveLead.fromJson(Map<String, dynamic> json) => LiveLead(
    what: LiveLeadWhat.parse(json['what'] as String),
    index: json['index'] as int?,
    on: json['on'] as bool?,
    personId: json['personId'] as String?,
    questionId: json['questionId'] as String?,
    text: json['text'] as String?,
  );

  final LiveLeadWhat what;
  final int? index;
  final bool? on;
  final String? personId;
  final String? questionId;
  final String? text;

  Map<String, dynamic> toJson() => {
    'what': what.name,
    'index': index,
    'on': on,
    'personId': personId,
    'questionId': questionId,
    'text': text,
  };
}

class CallRequest {
  const CallRequest({
    this.table,
  });

  factory CallRequest.fromJson(Map<String, dynamic> json) => CallRequest(
    table: json['table'] as int?,
  );

  final int? table;

  Map<String, dynamic> toJson() => {
    'table': table,
  };
}

class CallPass {
  const CallPass({
    this.url,
    this.token,
    required this.room,
  });

  factory CallPass.fromJson(Map<String, dynamic> json) => CallPass(
    url: json['url'] as String?,
    token: json['token'] as String?,
    room: json['room'] as String,
  );

  final String? url;
  final String? token;
  final String room;

  Map<String, dynamic> toJson() => {
    'url': url,
    'token': token,
    'room': room,
  };
}

class RegisterRow {
  const RegisterRow({
    required this.person,
    required this.status,
    this.sure,
    required this.spoke,
  });

  factory RegisterRow.fromJson(Map<String, dynamic> json) => RegisterRow(
    person: Seat.fromJson(json['person'] as Map<String, dynamic>),
    status: RegisterMarkStatus.parse(json['status'] as String),
    sure: json['sure'] as int?,
    spoke: json['spoke'] as bool,
  );

  final Seat person;
  final RegisterMarkStatus status;
  final int? sure;
  final bool spoke;

  Map<String, dynamic> toJson() => {
    'person': person.toJson(),
    'status': status.name,
    'sure': sure,
    'spoke': spoke,
  };
}

class LogRow {
  const LogRow({
    required this.title,
    required this.kind,
    required this.at,
    required this.hard,
    required this.slides,
    required this.question,
    required this.options,
    required this.tally,
  });

  factory LogRow.fromJson(Map<String, dynamic> json) => LogRow(
    title: json['title'] as String,
    kind: PlanStepKind.parse(json['kind'] as String),
    at: DateTime.parse(json['at'] as String),
    hard: json['hard'] as bool,
    slides: [for (final e in json['slides'] as List) Slide.fromJson(e as Map<String, dynamic>)],
    question: json['question'] as String,
    options: [for (final e in json['options'] as List) e as String],
    tally: [for (final e in json['tally'] as List) e as int],
  );

  final String title;
  final PlanStepKind kind;
  final DateTime at;
  final bool hard;
  final List<Slide> slides;
  final String question;
  final List<String> options;
  final List<int> tally;

  Map<String, dynamic> toJson() => {
    'title': title,
    'kind': kind.name,
    'at': at.toUtc().toIso8601String(),
    'hard': hard,
    'slides': [for (final e in slides) e.toJson()],
    'question': question,
    'options': options,
    'tally': tally,
  };
}

class ClassWrap {
  const ClassWrap({
    required this.time,
    required this.startedAt,
    required this.endedAt,
    required this.register,
    required this.questions,
    required this.board,
    required this.log,
  });

  factory ClassWrap.fromJson(Map<String, dynamic> json) => ClassWrap(
    time: ClassTime.fromJson(json['time'] as Map<String, dynamic>),
    startedAt: DateTime.parse(json['startedAt'] as String),
    endedAt: DateTime.parse(json['endedAt'] as String),
    register: [for (final e in json['register'] as List) RegisterRow.fromJson(e as Map<String, dynamic>)],
    questions: [for (final e in json['questions'] as List) LiveQuestion.fromJson(e as Map<String, dynamic>)],
    board: [for (final e in json['board'] as List) e as String],
    log: [for (final e in json['log'] as List) LogRow.fromJson(e as Map<String, dynamic>)],
  );

  final ClassTime time;
  final DateTime startedAt;
  final DateTime endedAt;
  final List<RegisterRow> register;
  final List<LiveQuestion> questions;
  final List<String> board;
  final List<LogRow> log;

  Map<String, dynamic> toJson() => {
    'time': time.toJson(),
    'startedAt': startedAt.toUtc().toIso8601String(),
    'endedAt': endedAt.toUtc().toIso8601String(),
    'register': [for (final e in register) e.toJson()],
    'questions': [for (final e in questions) e.toJson()],
    'board': board,
    'log': [for (final e in log) e.toJson()],
  };
}

class QuestionReply {
  const QuestionReply({
    required this.questionId,
    required this.text,
  });

  factory QuestionReply.fromJson(Map<String, dynamic> json) => QuestionReply(
    questionId: json['questionId'] as String,
    text: json['text'] as String,
  );

  final String questionId;
  final String text;

  Map<String, dynamic> toJson() => {
    'questionId': questionId,
    'text': text,
  };
}

class FinishClass {
  const FinishClass({
    required this.register,
    required this.answers,
  });

  factory FinishClass.fromJson(Map<String, dynamic> json) => FinishClass(
    register: [for (final e in json['register'] as List) RegisterMark.fromJson(e as Map<String, dynamic>)],
    answers: [for (final e in json['answers'] as List) QuestionReply.fromJson(e as Map<String, dynamic>)],
  );

  final List<RegisterMark> register;
  final List<QuestionReply> answers;

  Map<String, dynamic> toJson() => {
    'register': [for (final e in register) e.toJson()],
    'answers': [for (final e in answers) e.toJson()],
  };
}

class ClassRecap {
  const ClassRecap({
    required this.time,
    this.teacher,
    required this.startedAt,
    required this.endedAt,
    required this.status,
    required this.board,
    required this.log,
    required this.mine,
    required this.questions,
    required this.notes,
  });

  factory ClassRecap.fromJson(Map<String, dynamic> json) => ClassRecap(
    time: ClassTime.fromJson(json['time'] as Map<String, dynamic>),
    teacher: json['teacher'] as String?,
    startedAt: DateTime.parse(json['startedAt'] as String),
    endedAt: DateTime.parse(json['endedAt'] as String),
    status: RegisterMarkStatus.parse(json['status'] as String),
    board: [for (final e in json['board'] as List) e as String],
    log: [for (final e in json['log'] as List) LogRow.fromJson(e as Map<String, dynamic>)],
    mine: [for (final e in json['mine'] as List) e as int?],
    questions: [for (final e in json['questions'] as List) LiveQuestion.fromJson(e as Map<String, dynamic>)],
    notes: json['notes'] as String,
  );

  final ClassTime time;
  final String? teacher;
  final DateTime startedAt;
  final DateTime endedAt;
  final RegisterMarkStatus status;
  final List<String> board;
  final List<LogRow> log;
  final List<int?> mine;
  final List<LiveQuestion> questions;
  final String notes;

  Map<String, dynamic> toJson() => {
    'time': time.toJson(),
    'teacher': teacher,
    'startedAt': startedAt.toUtc().toIso8601String(),
    'endedAt': endedAt.toUtc().toIso8601String(),
    'status': status.name,
    'board': board,
    'log': [for (final e in log) e.toJson()],
    'mine': mine,
    'questions': [for (final e in questions) e.toJson()],
    'notes': notes,
  };
}

class TutorEvent {
  const TutorEvent({
    required this.type,
    this.text,
    this.title,
    this.kind,
    this.items,
    this.rows,
    this.options,
    this.checkId,
    this.detail,
    this.revealed,
  });

  factory TutorEvent.fromJson(Map<String, dynamic> json) => TutorEvent(
    type: json['type'] as String,
    text: json['text'] as String?,
    title: json['title'] as String?,
    kind: json['kind'] as String?,
    items: json['items'] == null ? null : [for (final e in json['items'] as List) e as String],
    rows: json['rows'] == null ? null : [for (final e in json['rows'] as List) [for (final e in e as List) e as String]],
    options: json['options'] == null ? null : [for (final e in json['options'] as List) e as String],
    checkId: json['checkId'] as String?,
    detail: json['detail'] as String?,
    revealed: json['revealed'] as int?,
  );

  final String type;
  final String? text;
  final String? title;
  final String? kind;
  final List<String>? items;
  final List<List<String>>? rows;
  final List<String>? options;
  final String? checkId;
  final String? detail;
  final int? revealed;

  Map<String, dynamic> toJson() => {
    'type': type,
    'text': text,
    'title': title,
    'kind': kind,
    'items': items,
    'rows': rows == null ? null : [for (final e in rows!) e],
    'options': options,
    'checkId': checkId,
    'detail': detail,
    'revealed': revealed,
  };
}

class TutorPractice {
  const TutorPractice({
    required this.scenarioId,
    required this.title,
    required this.goal,
    required this.minutes,
    required this.teacher,
    this.lessonId,
    this.courseTitle,
    required this.required,
    required this.done,
  });

  factory TutorPractice.fromJson(Map<String, dynamic> json) => TutorPractice(
    scenarioId: json['scenarioId'] as String,
    title: json['title'] as String,
    goal: json['goal'] as String,
    minutes: json['minutes'] as int,
    teacher: json['teacher'] as String,
    lessonId: json['lessonId'] as String?,
    courseTitle: json['courseTitle'] as String?,
    required: json['required'] as bool,
    done: json['done'] as bool,
  );

  final String scenarioId;
  final String title;
  final String goal;
  final int minutes;
  final String teacher;
  final String? lessonId;
  final String? courseTitle;
  final bool required;
  final bool done;

  Map<String, dynamic> toJson() => {
    'scenarioId': scenarioId,
    'title': title,
    'goal': goal,
    'minutes': minutes,
    'teacher': teacher,
    'lessonId': lessonId,
    'courseTitle': courseTitle,
    'required': required,
    'done': done,
  };
}

class TutorCourse {
  const TutorCourse({
    required this.courseId,
    required this.title,
    this.tint,
  });

  factory TutorCourse.fromJson(Map<String, dynamic> json) => TutorCourse(
    courseId: json['courseId'] as String,
    title: json['title'] as String,
    tint: json['tint'] as String?,
  );

  final String courseId;
  final String title;
  final String? tint;

  Map<String, dynamic> toJson() => {
    'courseId': courseId,
    'title': title,
    'tint': tint,
  };
}

class TutorPast {
  const TutorPast({
    required this.sessionId,
    required this.title,
    required this.at,
    required this.finished,
  });

  factory TutorPast.fromJson(Map<String, dynamic> json) => TutorPast(
    sessionId: json['sessionId'] as String,
    title: json['title'] as String,
    at: DateTime.parse(json['at'] as String),
    finished: json['finished'] as bool,
  );

  final String sessionId;
  final String title;
  final DateTime at;
  final bool finished;

  Map<String, dynamic> toJson() => {
    'sessionId': sessionId,
    'title': title,
    'at': at.toUtc().toIso8601String(),
    'finished': finished,
  };
}

class TutorHome {
  const TutorHome({
    required this.available,
    required this.practice,
    required this.courses,
    required this.past,
  });

  factory TutorHome.fromJson(Map<String, dynamic> json) => TutorHome(
    available: json['available'] as bool,
    practice: [for (final e in json['practice'] as List) TutorPractice.fromJson(e as Map<String, dynamic>)],
    courses: [for (final e in json['courses'] as List) TutorCourse.fromJson(e as Map<String, dynamic>)],
    past: [for (final e in json['past'] as List) TutorPast.fromJson(e as Map<String, dynamic>)],
  );

  final bool available;
  final List<TutorPractice> practice;
  final List<TutorCourse> courses;
  final List<TutorPast> past;

  Map<String, dynamic> toJson() => {
    'available': available,
    'practice': [for (final e in practice) e.toJson()],
    'courses': [for (final e in courses) e.toJson()],
    'past': [for (final e in past) e.toJson()],
  };
}

class TutorStart {
  const TutorStart({
    required this.origin,
    this.scenarioId,
    this.lessonId,
    this.courseId,
    required this.voice,
  });

  factory TutorStart.fromJson(Map<String, dynamic> json) => TutorStart(
    origin: TutorStartOrigin.parse(json['origin'] as String),
    scenarioId: json['scenarioId'] as String?,
    lessonId: json['lessonId'] as String?,
    courseId: json['courseId'] as String?,
    voice: json['voice'] as bool,
  );

  final TutorStartOrigin origin;
  final String? scenarioId;
  final String? lessonId;
  final String? courseId;
  final bool voice;

  Map<String, dynamic> toJson() => {
    'origin': origin.name,
    'scenarioId': scenarioId,
    'lessonId': lessonId,
    'courseId': courseId,
    'voice': voice,
  };
}

class TutorSession {
  const TutorSession({
    required this.sessionId,
    required this.title,
    required this.goal,
    required this.teacher,
    required this.maxMinutes,
    required this.startedAt,
    required this.events,
    required this.ended,
  });

  factory TutorSession.fromJson(Map<String, dynamic> json) => TutorSession(
    sessionId: json['sessionId'] as String,
    title: json['title'] as String,
    goal: json['goal'] as String,
    teacher: json['teacher'] as String,
    maxMinutes: json['maxMinutes'] as int,
    startedAt: DateTime.parse(json['startedAt'] as String),
    events: [for (final e in json['events'] as List) TutorEvent.fromJson(e as Map<String, dynamic>)],
    ended: json['ended'] as bool,
  );

  final String sessionId;
  final String title;
  final String goal;
  final String teacher;
  final int maxMinutes;
  final DateTime startedAt;
  final List<TutorEvent> events;
  final bool ended;

  Map<String, dynamic> toJson() => {
    'sessionId': sessionId,
    'title': title,
    'goal': goal,
    'teacher': teacher,
    'maxMinutes': maxMinutes,
    'startedAt': startedAt.toUtc().toIso8601String(),
    'events': [for (final e in events) e.toJson()],
    'ended': ended,
  };
}

class TutorAnswer {
  const TutorAnswer({
    required this.checkId,
    required this.values,
  });

  factory TutorAnswer.fromJson(Map<String, dynamic> json) => TutorAnswer(
    checkId: json['checkId'] as String,
    values: [for (final e in json['values'] as List) e as String],
  );

  final String checkId;
  final List<String> values;

  Map<String, dynamic> toJson() => {
    'checkId': checkId,
    'values': values,
  };
}

class TutorSay {
  const TutorSay({
    this.text,
    this.audio,
    this.answer,
  });

  factory TutorSay.fromJson(Map<String, dynamic> json) => TutorSay(
    text: json['text'] as String?,
    audio: json['audio'] as String?,
    answer: json['answer'] == null ? null : TutorAnswer.fromJson(json['answer'] as Map<String, dynamic>),
  );

  final String? text;
  final String? audio;
  final TutorAnswer? answer;

  Map<String, dynamic> toJson() => {
    'text': text,
    'audio': audio,
    'answer': answer?.toJson(),
  };
}

class TutorTurn {
  const TutorTurn({
    this.heard,
    required this.events,
    required this.ended,
  });

  factory TutorTurn.fromJson(Map<String, dynamic> json) => TutorTurn(
    heard: json['heard'] as String?,
    events: [for (final e in json['events'] as List) TutorEvent.fromJson(e as Map<String, dynamic>)],
    ended: json['ended'] as bool,
  );

  final String? heard;
  final List<TutorEvent> events;
  final bool ended;

  Map<String, dynamic> toJson() => {
    'heard': heard,
    'events': [for (final e in events) e.toJson()],
    'ended': ended,
  };
}

class TutorTime {
  const TutorTime({
    required this.studentMs,
    required this.teacherMs,
  });

  factory TutorTime.fromJson(Map<String, dynamic> json) => TutorTime(
    studentMs: json['studentMs'] as int,
    teacherMs: json['teacherMs'] as int,
  );

  final int studentMs;
  final int teacherMs;

  Map<String, dynamic> toJson() => {
    'studentMs': studentMs,
    'teacherMs': teacherMs,
  };
}

class TutorScore {
  const TutorScore({
    required this.name,
    required this.score,
  });

  factory TutorScore.fromJson(Map<String, dynamic> json) => TutorScore(
    name: json['name'] as String,
    score: json['score'] as int,
  );

  final String name;
  final int score;

  Map<String, dynamic> toJson() => {
    'name': name,
    'score': score,
  };
}

class TutorFix {
  const TutorFix({
    required this.said,
    required this.correct,
    this.note,
  });

  factory TutorFix.fromJson(Map<String, dynamic> json) => TutorFix(
    said: json['said'] as String,
    correct: json['correct'] as String,
    note: json['note'] as String?,
  );

  final String said;
  final String correct;
  final String? note;

  Map<String, dynamic> toJson() => {
    'said': said,
    'correct': correct,
    'note': note,
  };
}

class TutorReport {
  const TutorReport({
    required this.title,
    required this.scores,
    required this.strengths,
    required this.fixes,
    required this.next,
  });

  factory TutorReport.fromJson(Map<String, dynamic> json) => TutorReport(
    title: json['title'] as String,
    scores: [for (final e in json['scores'] as List) TutorScore.fromJson(e as Map<String, dynamic>)],
    strengths: [for (final e in json['strengths'] as List) e as String],
    fixes: [for (final e in json['fixes'] as List) TutorFix.fromJson(e as Map<String, dynamic>)],
    next: json['next'] as String,
  );

  final String title;
  final List<TutorScore> scores;
  final List<String> strengths;
  final List<TutorFix> fixes;
  final String next;

  Map<String, dynamic> toJson() => {
    'title': title,
    'scores': [for (final e in scores) e.toJson()],
    'strengths': strengths,
    'fixes': [for (final e in fixes) e.toJson()],
    'next': next,
  };
}

class TutorLine {
  const TutorLine({
    required this.text,
  });

  factory TutorLine.fromJson(Map<String, dynamic> json) => TutorLine(
    text: json['text'] as String,
  );

  final String text;

  Map<String, dynamic> toJson() => {
    'text': text,
  };
}

class TutorVoice {
  const TutorVoice({
    this.url,
    this.audio,
  });

  factory TutorVoice.fromJson(Map<String, dynamic> json) => TutorVoice(
    url: json['url'] as String?,
    audio: json['audio'] as String?,
  );

  final String? url;
  final String? audio;

  Map<String, dynamic> toJson() => {
    'url': url,
    'audio': audio,
  };
}

class TutorSettings {
  const TutorSettings({
    required this.practiceOn,
    required this.minutesPerMonth,
  });

  factory TutorSettings.fromJson(Map<String, dynamic> json) => TutorSettings(
    practiceOn: json['practiceOn'] as bool,
    minutesPerMonth: json['minutesPerMonth'] as int,
  );

  final bool practiceOn;
  final int minutesPerMonth;

  Map<String, dynamic> toJson() => {
    'practiceOn': practiceOn,
    'minutesPerMonth': minutesPerMonth,
  };
}

class TutorStuck {
  const TutorStuck({
    required this.what,
    required this.students,
    this.example,
  });

  factory TutorStuck.fromJson(Map<String, dynamic> json) => TutorStuck(
    what: json['what'] as String,
    students: json['students'] as int,
    example: json['example'] as String?,
  );

  final String what;
  final int students;
  final String? example;

  Map<String, dynamic> toJson() => {
    'what': what,
    'students': students,
    'example': example,
  };
}

class TutorStruggling {
  const TutorStruggling({
    required this.person,
    required this.about,
  });

  factory TutorStruggling.fromJson(Map<String, dynamic> json) => TutorStruggling(
    person: PersonRef.fromJson(json['person'] as Map<String, dynamic>),
    about: [for (final e in json['about'] as List) e as String],
  );

  final PersonRef person;
  final List<String> about;

  Map<String, dynamic> toJson() => {
    'person': person.toJson(),
    'about': about,
  };
}

class TutorOverview {
  const TutorOverview({
    required this.settings,
    required this.sessions,
    required this.students,
    required this.minutes,
    required this.stuck,
    required this.struggling,
  });

  factory TutorOverview.fromJson(Map<String, dynamic> json) => TutorOverview(
    settings: TutorSettings.fromJson(json['settings'] as Map<String, dynamic>),
    sessions: json['sessions'] as int,
    students: json['students'] as int,
    minutes: json['minutes'] as int,
    stuck: [for (final e in json['stuck'] as List) TutorStuck.fromJson(e as Map<String, dynamic>)],
    struggling: [for (final e in json['struggling'] as List) TutorStruggling.fromJson(e as Map<String, dynamic>)],
  );

  final TutorSettings settings;
  final int sessions;
  final int students;
  final int minutes;
  final List<TutorStuck> stuck;
  final List<TutorStruggling> struggling;

  Map<String, dynamic> toJson() => {
    'settings': settings.toJson(),
    'sessions': sessions,
    'students': students,
    'minutes': minutes,
    'stuck': [for (final e in stuck) e.toJson()],
    'struggling': [for (final e in struggling) e.toJson()],
  };
}

class TimetableEntry {
  const TimetableEntry({
    required this.id,
    required this.title,
    this.topic,
    this.groupId,
    this.group,
    this.teacher,
    this.weekday,
    this.date,
    required this.start,
    required this.end,
    this.next,
  });

  factory TimetableEntry.fromJson(Map<String, dynamic> json) => TimetableEntry(
    id: json['id'] as String,
    title: json['title'] as String,
    topic: json['topic'] as String?,
    groupId: json['groupId'] as String?,
    group: json['group'] as String?,
    teacher: json['teacher'] == null ? null : PersonRef.fromJson(json['teacher'] as Map<String, dynamic>),
    weekday: json['weekday'] as int?,
    date: json['date'] as String?,
    start: json['start'] as String,
    end: json['end'] as String,
    next: json['next'] == null ? null : ClassTime.fromJson(json['next'] as Map<String, dynamic>),
  );

  final String id;
  final String title;
  final String? topic;
  final String? groupId;
  final String? group;
  final PersonRef? teacher;
  final int? weekday;
  final String? date;
  final String start;
  final String end;
  final ClassTime? next;

  Map<String, dynamic> toJson() => {
    'id': id,
    'title': title,
    'topic': topic,
    'groupId': groupId,
    'group': group,
    'teacher': teacher?.toJson(),
    'weekday': weekday,
    'date': date,
    'start': start,
    'end': end,
    'next': next?.toJson(),
  };
}

class TimetableEntries {
  const TimetableEntries({
    required this.entries,
    required this.teachers,
  });

  factory TimetableEntries.fromJson(Map<String, dynamic> json) => TimetableEntries(
    entries: [for (final e in json['entries'] as List) TimetableEntry.fromJson(e as Map<String, dynamic>)],
    teachers: [for (final e in json['teachers'] as List) PersonRef.fromJson(e as Map<String, dynamic>)],
  );

  final List<TimetableEntry> entries;
  final List<PersonRef> teachers;

  Map<String, dynamic> toJson() => {
    'entries': [for (final e in entries) e.toJson()],
    'teachers': [for (final e in teachers) e.toJson()],
  };
}

class ComingClass {
  const ComingClass({
    required this.time,
    required this.off,
  });

  factory ComingClass.fromJson(Map<String, dynamic> json) => ComingClass(
    time: ClassTime.fromJson(json['time'] as Map<String, dynamic>),
    off: json['off'] as bool,
  );

  final ClassTime time;
  final bool off;

  Map<String, dynamic> toJson() => {
    'time': time.toJson(),
    'off': off,
  };
}

class EntryPage {
  const EntryPage({
    required this.entry,
    required this.coming,
  });

  factory EntryPage.fromJson(Map<String, dynamic> json) => EntryPage(
    entry: TimetableEntry.fromJson(json['entry'] as Map<String, dynamic>),
    coming: [for (final e in json['coming'] as List) ComingClass.fromJson(e as Map<String, dynamic>)],
  );

  final TimetableEntry entry;
  final List<ComingClass> coming;

  Map<String, dynamic> toJson() => {
    'entry': entry.toJson(),
    'coming': [for (final e in coming) e.toJson()],
  };
}

class EntryDraft {
  const EntryDraft({
    required this.title,
    this.topic,
    this.groupId,
    this.teacherId,
    this.weekday,
    this.date,
    required this.start,
    required this.end,
  });

  factory EntryDraft.fromJson(Map<String, dynamic> json) => EntryDraft(
    title: json['title'] as String,
    topic: json['topic'] as String?,
    groupId: json['groupId'] as String?,
    teacherId: json['teacherId'] as String?,
    weekday: json['weekday'] as int?,
    date: json['date'] as String?,
    start: json['start'] as String,
    end: json['end'] as String,
  );

  final String title;
  final String? topic;
  final String? groupId;
  final String? teacherId;
  final int? weekday;
  final String? date;
  final String start;
  final String end;

  Map<String, dynamic> toJson() => {
    'title': title,
    'topic': topic,
    'groupId': groupId,
    'teacherId': teacherId,
    'weekday': weekday,
    'date': date,
    'start': start,
    'end': end,
  };
}

class ClassOff {
  const ClassOff({
    required this.off,
  });

  factory ClassOff.fromJson(Map<String, dynamic> json) => ClassOff(
    off: json['off'] as bool,
  );

  final bool off;

  Map<String, dynamic> toJson() => {
    'off': off,
  };
}

class PastRegister {
  const PastRegister({
    required this.id,
    required this.title,
    this.group,
    required this.at,
    required this.here,
    required this.late,
    required this.away,
    this.finish,
  });

  factory PastRegister.fromJson(Map<String, dynamic> json) => PastRegister(
    id: json['id'] as String,
    title: json['title'] as String,
    group: json['group'] as String?,
    at: DateTime.parse(json['at'] as String),
    here: json['here'] as int,
    late: json['late'] as int,
    away: json['away'] as int,
    finish: json['finish'] as String?,
  );

  final String id;
  final String title;
  final String? group;
  final DateTime at;
  final int here;
  final int late;
  final int away;
  final String? finish;

  Map<String, dynamic> toJson() => {
    'id': id,
    'title': title,
    'group': group,
    'at': at.toUtc().toIso8601String(),
    'here': here,
    'late': late,
    'away': away,
    'finish': finish,
  };
}

class PastRegisterList {
  const PastRegisterList({
    required this.registers,
    required this.more,
  });

  factory PastRegisterList.fromJson(Map<String, dynamic> json) => PastRegisterList(
    registers: [for (final e in json['registers'] as List) PastRegister.fromJson(e as Map<String, dynamic>)],
    more: json['more'] as bool,
  );

  final List<PastRegister> registers;
  final bool more;

  Map<String, dynamic> toJson() => {
    'registers': [for (final e in registers) e.toJson()],
    'more': more,
  };
}

class PastRegisterRow {
  const PastRegisterRow({
    required this.person,
    this.status,
  });

  factory PastRegisterRow.fromJson(Map<String, dynamic> json) => PastRegisterRow(
    person: PersonRef.fromJson(json['person'] as Map<String, dynamic>),
    status: json['status'] == null ? null : RegisterMarkStatus.parse(json['status'] as String),
  );

  final PersonRef person;
  final RegisterMarkStatus? status;

  Map<String, dynamic> toJson() => {
    'person': person.toJson(),
    'status': status?.name,
  };
}

class PastRegisterPage {
  const PastRegisterPage({
    required this.register,
    required this.people,
  });

  factory PastRegisterPage.fromJson(Map<String, dynamic> json) => PastRegisterPage(
    register: PastRegister.fromJson(json['register'] as Map<String, dynamic>),
    people: [for (final e in json['people'] as List) PastRegisterRow.fromJson(e as Map<String, dynamic>)],
  );

  final PastRegister register;
  final List<PastRegisterRow> people;

  Map<String, dynamic> toJson() => {
    'register': register.toJson(),
    'people': [for (final e in people) e.toJson()],
  };
}

class RegisterMarks {
  const RegisterMarks({
    required this.marks,
  });

  factory RegisterMarks.fromJson(Map<String, dynamic> json) => RegisterMarks(
    marks: [for (final e in json['marks'] as List) RegisterMark.fromJson(e as Map<String, dynamic>)],
  );

  final List<RegisterMark> marks;

  Map<String, dynamic> toJson() => {
    'marks': [for (final e in marks) e.toJson()],
  };
}

class StudioLessonRow {
  const StudioLessonRow({
    required this.id,
    required this.title,
    required this.parts,
  });

  factory StudioLessonRow.fromJson(Map<String, dynamic> json) => StudioLessonRow(
    id: json['id'] as String,
    title: json['title'] as String,
    parts: json['parts'] as int,
  );

  final String id;
  final String title;
  final int parts;

  Map<String, dynamic> toJson() => {
    'id': id,
    'title': title,
    'parts': parts,
  };
}

class StudioChapter {
  const StudioChapter({
    required this.id,
    required this.title,
    required this.lessons,
  });

  factory StudioChapter.fromJson(Map<String, dynamic> json) => StudioChapter(
    id: json['id'] as String,
    title: json['title'] as String,
    lessons: [for (final e in json['lessons'] as List) StudioLessonRow.fromJson(e as Map<String, dynamic>)],
  );

  final String id;
  final String title;
  final List<StudioLessonRow> lessons;

  Map<String, dynamic> toJson() => {
    'id': id,
    'title': title,
    'lessons': [for (final e in lessons) e.toJson()],
  };
}

class Practice {
  const Practice({
    required this.id,
    required this.title,
  });

  factory Practice.fromJson(Map<String, dynamic> json) => Practice(
    id: json['id'] as String,
    title: json['title'] as String,
  );

  final String id;
  final String title;

  Map<String, dynamic> toJson() => {
    'id': id,
    'title': title,
  };
}

class StudioCourse {
  const StudioCourse({
    required this.id,
    required this.title,
    this.description,
    required this.status,
    this.price,
    required this.priceLocked,
    required this.chapters,
    required this.practices,
  });

  factory StudioCourse.fromJson(Map<String, dynamic> json) => StudioCourse(
    id: json['id'] as String,
    title: json['title'] as String,
    description: json['description'] as String?,
    status: AcademyCourseStatus.parse(json['status'] as String),
    price: json['price'] == null ? null : Price.fromJson(json['price'] as Map<String, dynamic>),
    priceLocked: json['priceLocked'] as bool,
    chapters: [for (final e in json['chapters'] as List) StudioChapter.fromJson(e as Map<String, dynamic>)],
    practices: [for (final e in json['practices'] as List) Practice.fromJson(e as Map<String, dynamic>)],
  );

  final String id;
  final String title;
  final String? description;
  final AcademyCourseStatus status;
  final Price? price;
  final bool priceLocked;
  final List<StudioChapter> chapters;
  final List<Practice> practices;

  Map<String, dynamic> toJson() => {
    'id': id,
    'title': title,
    'description': description,
    'status': status.name,
    'price': price?.toJson(),
    'priceLocked': priceLocked,
    'chapters': [for (final e in chapters) e.toJson()],
    'practices': [for (final e in practices) e.toJson()],
  };
}

class CourseDraft {
  const CourseDraft({
    required this.title,
  });

  factory CourseDraft.fromJson(Map<String, dynamic> json) => CourseDraft(
    title: json['title'] as String,
  );

  final String title;

  Map<String, dynamic> toJson() => {
    'title': title,
  };
}

class CourseEdit {
  const CourseEdit({
    required this.title,
    this.description,
    this.amount,
  });

  factory CourseEdit.fromJson(Map<String, dynamic> json) => CourseEdit(
    title: json['title'] as String,
    description: json['description'] as String?,
    amount: json['amount'] as num?,
  );

  final String title;
  final String? description;
  final num? amount;

  Map<String, dynamic> toJson() => {
    'title': title,
    'description': description,
    'amount': amount,
  };
}

class OutlineLesson {
  const OutlineLesson({
    this.id,
    required this.title,
  });

  factory OutlineLesson.fromJson(Map<String, dynamic> json) => OutlineLesson(
    id: json['id'] as String?,
    title: json['title'] as String,
  );

  final String? id;
  final String title;

  Map<String, dynamic> toJson() => {
    'id': id,
    'title': title,
  };
}

class OutlineChapter {
  const OutlineChapter({
    this.id,
    required this.title,
    required this.lessons,
  });

  factory OutlineChapter.fromJson(Map<String, dynamic> json) => OutlineChapter(
    id: json['id'] as String?,
    title: json['title'] as String,
    lessons: [for (final e in json['lessons'] as List) OutlineLesson.fromJson(e as Map<String, dynamic>)],
  );

  final String? id;
  final String title;
  final List<OutlineLesson> lessons;

  Map<String, dynamic> toJson() => {
    'id': id,
    'title': title,
    'lessons': [for (final e in lessons) e.toJson()],
  };
}

class Outline {
  const Outline({
    required this.chapters,
    required this.removed,
  });

  factory Outline.fromJson(Map<String, dynamic> json) => Outline(
    chapters: [for (final e in json['chapters'] as List) OutlineChapter.fromJson(e as Map<String, dynamic>)],
    removed: [for (final e in json['removed'] as List) e as String],
  );

  final List<OutlineChapter> chapters;
  final List<String> removed;

  Map<String, dynamic> toJson() => {
    'chapters': [for (final e in chapters) e.toJson()],
    'removed': removed,
  };
}

class Publishing {
  const Publishing({
    required this.published,
  });

  factory Publishing.fromJson(Map<String, dynamic> json) => Publishing(
    published: json['published'] as bool,
  );

  final bool published;

  Map<String, dynamic> toJson() => {
    'published': published,
  };
}

class StudioBlock {
  const StudioBlock({
    required this.id,
    required this.type,
    required this.editable,
    required this.content,
  });

  factory StudioBlock.fromJson(Map<String, dynamic> json) => StudioBlock(
    id: json['id'] as String,
    type: json['type'] as String,
    editable: json['editable'] as bool,
    content: json['content'] as Map<String, dynamic>,
  );

  final String id;
  final String type;
  final bool editable;
  final Map<String, dynamic> content;

  Map<String, dynamic> toJson() => {
    'id': id,
    'type': type,
    'editable': editable,
    'content': content,
  };
}

class StudioQuestion {
  const StudioQuestion({
    this.id,
    required this.text,
    required this.options,
    required this.right,
    this.why,
  });

  factory StudioQuestion.fromJson(Map<String, dynamic> json) => StudioQuestion(
    id: json['id'] as String?,
    text: json['text'] as String,
    options: [for (final e in json['options'] as List) e as String],
    right: [for (final e in json['right'] as List) e as int],
    why: json['why'] as String?,
  );

  final String? id;
  final String text;
  final List<String> options;
  final List<int> right;
  final String? why;

  Map<String, dynamic> toJson() => {
    'id': id,
    'text': text,
    'options': options,
    'right': right,
    'why': why,
  };
}

class StudioQuiz {
  const StudioQuiz({
    required this.passMark,
    required this.questions,
  });

  factory StudioQuiz.fromJson(Map<String, dynamic> json) => StudioQuiz(
    passMark: json['passMark'] as int,
    questions: [for (final e in json['questions'] as List) StudioQuestion.fromJson(e as Map<String, dynamic>)],
  );

  final int passMark;
  final List<StudioQuestion> questions;

  Map<String, dynamic> toJson() => {
    'passMark': passMark,
    'questions': [for (final e in questions) e.toJson()],
  };
}

class StudioLesson {
  const StudioLesson({
    required this.id,
    required this.courseId,
    required this.title,
    required this.preview,
    required this.blocks,
    this.quiz,
    required this.rev,
  });

  factory StudioLesson.fromJson(Map<String, dynamic> json) => StudioLesson(
    id: json['id'] as String,
    courseId: json['courseId'] as String,
    title: json['title'] as String,
    preview: json['preview'] as bool,
    blocks: [for (final e in json['blocks'] as List) StudioBlock.fromJson(e as Map<String, dynamic>)],
    quiz: json['quiz'] == null ? null : StudioQuiz.fromJson(json['quiz'] as Map<String, dynamic>),
    rev: json['rev'] as String,
  );

  final String id;
  final String courseId;
  final String title;
  final bool preview;
  final List<StudioBlock> blocks;
  final StudioQuiz? quiz;
  final String rev;

  Map<String, dynamic> toJson() => {
    'id': id,
    'courseId': courseId,
    'title': title,
    'preview': preview,
    'blocks': [for (final e in blocks) e.toJson()],
    'quiz': quiz?.toJson(),
    'rev': rev,
  };
}

class BlockEdit {
  const BlockEdit({
    this.id,
    required this.type,
    this.content,
  });

  factory BlockEdit.fromJson(Map<String, dynamic> json) => BlockEdit(
    id: json['id'] as String?,
    type: json['type'] as String,
    content: json['content'] as Map<String, dynamic>?,
  );

  final String? id;
  final String type;
  final Map<String, dynamic>? content;

  Map<String, dynamic> toJson() => {
    'id': id,
    'type': type,
    'content': content,
  };
}

class LessonEdit {
  const LessonEdit({
    required this.title,
    required this.preview,
    required this.rev,
    required this.blocks,
    this.quiz,
  });

  factory LessonEdit.fromJson(Map<String, dynamic> json) => LessonEdit(
    title: json['title'] as String,
    preview: json['preview'] as bool,
    rev: json['rev'] as String,
    blocks: [for (final e in json['blocks'] as List) BlockEdit.fromJson(e as Map<String, dynamic>)],
    quiz: json['quiz'] == null ? null : StudioQuiz.fromJson(json['quiz'] as Map<String, dynamic>),
  );

  final String title;
  final bool preview;
  final String rev;
  final List<BlockEdit> blocks;
  final StudioQuiz? quiz;

  Map<String, dynamic> toJson() => {
    'title': title,
    'preview': preview,
    'rev': rev,
    'blocks': [for (final e in blocks) e.toJson()],
    'quiz': quiz?.toJson(),
  };
}

class PracticeDraft {
  const PracticeDraft({
    required this.title,
    required this.goal,
    required this.minutes,
  });

  factory PracticeDraft.fromJson(Map<String, dynamic> json) => PracticeDraft(
    title: json['title'] as String,
    goal: json['goal'] as String,
    minutes: json['minutes'] as int,
  );

  final String title;
  final String goal;
  final int minutes;

  Map<String, dynamic> toJson() => {
    'title': title,
    'goal': goal,
    'minutes': minutes,
  };
}

class ReportDraft {
  const ReportDraft({
    this.reason,
  });

  factory ReportDraft.fromJson(Map<String, dynamic> json) => ReportDraft(
    reason: json['reason'] as String?,
  );

  final String? reason;

  Map<String, dynamic> toJson() => {
    'reason': reason,
  };
}

class Reported {
  const Reported({
    required this.messageId,
    required this.roomId,
    required this.room,
    required this.text,
    required this.by,
    required this.reporters,
    required this.reasons,
    required this.at,
  });

  factory Reported.fromJson(Map<String, dynamic> json) => Reported(
    messageId: json['messageId'] as String,
    roomId: json['roomId'] as String,
    room: json['room'] as String,
    text: json['text'] as String,
    by: json['by'] as String,
    reporters: [for (final e in json['reporters'] as List) e as String],
    reasons: [for (final e in json['reasons'] as List) e as String],
    at: DateTime.parse(json['at'] as String),
  );

  final String messageId;
  final String roomId;
  final String room;
  final String text;
  final String by;
  final List<String> reporters;
  final List<String> reasons;
  final DateTime at;

  Map<String, dynamic> toJson() => {
    'messageId': messageId,
    'roomId': roomId,
    'room': room,
    'text': text,
    'by': by,
    'reporters': reporters,
    'reasons': reasons,
    'at': at.toUtc().toIso8601String(),
  };
}

class ReportedList {
  const ReportedList({
    required this.messages,
  });

  factory ReportedList.fromJson(Map<String, dynamic> json) => ReportedList(
    messages: [for (final e in json['messages'] as List) Reported.fromJson(e as Map<String, dynamic>)],
  );

  final List<Reported> messages;

  Map<String, dynamic> toJson() => {
    'messages': [for (final e in messages) e.toJson()],
  };
}

/// Every request the apps can make.
abstract class ApiMethods {
  Future<Map<String, dynamic>> send(String method, String path, {Map<String, String>? query, Map<String, dynamic>? body, String? key});

  /// Version check and feature switches.
  Future<AppConfig> getConfig({String? channel}) async =>
      AppConfig.fromJson(await send('GET', '/config', query: {'channel': ?channel}));

  /// The signed-in person and their academies.
  Future<Me> getMe() async =>
      Me.fromJson(await send('GET', '/me'));

  /// Newest notifications.
  Future<NoticeList> getNotices() async =>
      NoticeList.fromJson(await send('GET', '/notices'));

  /// Mark all notifications as read.
  Future<Ok> readNotices({String? key}) async =>
      Ok.fromJson(await send('POST', '/notices/read', key: key));

  /// Courses the student has, or is waiting for.
  Future<CourseList> getMyCourses() async =>
      CourseList.fromJson(await send('GET', '/courses'));

  /// Courses the student could take.
  Future<CourseList> browseCourses({String? q}) async =>
      CourseList.fromJson(await send('GET', '/catalogue', query: {'q': ?q}));

  /// One course and its contents.
  Future<CourseDetail> getCourse(String courseId) async =>
      CourseDetail.fromJson(await send('GET', '/courses/${Uri.encodeComponent(courseId)}'));

  /// A course with every lesson the student may open.
  Future<CourseBundle> downloadCourse(String courseId) async =>
      CourseBundle.fromJson(await send('GET', '/courses/${Uri.encodeComponent(courseId)}/bundle'));

  /// Start a free course.
  Future<CourseDetail> startFreeCourse(String courseId, {String? key}) async =>
      CourseDetail.fromJson(await send('POST', '/courses/${Uri.encodeComponent(courseId)}/start', key: key));

  /// The price, and where to send it.
  Future<Checkout> getCheckout(String courseId) async =>
      Checkout.fromJson(await send('GET', '/courses/${Uri.encodeComponent(courseId)}/payment'));

  /// Tell the academy the money was sent.
  Future<Payment> sendPayment(String courseId, PaymentRequest body, {String? key}) async =>
      Payment.fromJson(await send('POST', '/courses/${Uri.encodeComponent(courseId)}/payment', body: body.toJson(), key: key));

  /// Get the certificate for a finished course.
  Future<Certificate> getCertificate(String courseId, {String? key}) async =>
      Certificate.fromJson(await send('POST', '/courses/${Uri.encodeComponent(courseId)}/certificate', key: key));

  /// One lesson.
  Future<Lesson> getLesson(String lessonId) async =>
      Lesson.fromJson(await send('GET', '/lessons/${Uri.encodeComponent(lessonId)}'));

  /// Mark a lesson as done.
  Future<Ok> finishLesson(String lessonId, {String? key}) async =>
      Ok.fromJson(await send('POST', '/lessons/${Uri.encodeComponent(lessonId)}/done', key: key));

  /// Send quiz answers.
  Future<QuizResult> answerQuiz(String quizId, QuizAttempt body, {String? key}) async =>
      QuizResult.fromJson(await send('POST', '/quizzes/${Uri.encodeComponent(quizId)}/attempts', body: body.toJson(), key: key));

  /// The student's classes in the next 7 days.
  Future<ClassList> getTimetable() async =>
      ClassList.fromJson(await send('GET', '/timetable'));

  /// Get a place to send a file to.
  Future<Upload> startUpload(UploadRequest body, {String? key}) async =>
      Upload.fromJson(await send('POST', '/uploads', body: body.toJson(), key: key));

  /// The student's homework, soonest first.
  Future<HomeworkList> getHomework() async =>
      HomeworkList.fromJson(await send('GET', '/homework'));

  /// One piece of homework, and the student's answer.
  Future<HomeworkPage> openHomework(String homeworkId) async =>
      HomeworkPage.fromJson(await send('GET', '/homework/${Uri.encodeComponent(homeworkId)}'));

  /// Send an answer, or send it again before it is marked.
  Future<HomeworkPage> sendHomework(String homeworkId, AnswerDraft body, {String? key}) async =>
      HomeworkPage.fromJson(await send('POST', '/homework/${Uri.encodeComponent(homeworkId)}/answer', body: body.toJson(), key: key));

  /// Files from the student's academies.
  Future<ClassFileList> getFiles() async =>
      ClassFileList.fromJson(await send('GET', '/files'));

  /// Say it has been read.
  Future<Ok> confirmFile(String fileId, {String? key}) async =>
      Ok.fromJson(await send('POST', '/files/${Uri.encodeComponent(fileId)}/confirm', key: key));

  /// Groups of students.
  Future<GroupList> getGroups(String academyId) async =>
      GroupList.fromJson(await send('GET', '/academies/${Uri.encodeComponent(academyId)}/groups'));

  /// All homework of an academy, newest first.
  Future<HomeworkRowList> getHomeworkToMark(String academyId) async =>
      HomeworkRowList.fromJson(await send('GET', '/academies/${Uri.encodeComponent(academyId)}/homework'));

  /// Set homework, and tell the students.
  Future<MarkingPage> setHomework(String academyId, HomeworkDraft body, {String? key}) async =>
      MarkingPage.fromJson(await send('POST', '/academies/${Uri.encodeComponent(academyId)}/homework', body: body.toJson(), key: key));

  /// One piece of homework and everyone's answers.
  Future<MarkingPage> getMarking(String homeworkId) async =>
      MarkingPage.fromJson(await send('GET', '/homework/${Uri.encodeComponent(homeworkId)}/answers'));

  /// Change homework.
  Future<MarkingPage> changeHomework(String homeworkId, HomeworkDraft body, {String? key}) async =>
      MarkingPage.fromJson(await send('PUT', '/homework/${Uri.encodeComponent(homeworkId)}', body: body.toJson(), key: key));

  /// Remove homework, with its answers.
  Future<Ok> removeHomework(String homeworkId, {String? key}) async =>
      Ok.fromJson(await send('DELETE', '/homework/${Uri.encodeComponent(homeworkId)}', key: key));

  /// Mark an answer, or ask for another try.
  Future<Answer> markAnswer(String answerId, Mark body, {String? key}) async =>
      Answer.fromJson(await send('POST', '/answers/${Uri.encodeComponent(answerId)}/mark', body: body.toJson(), key: key));

  /// All files of an academy.
  Future<ClassFileList> getAcademyFiles(String academyId) async =>
      ClassFileList.fromJson(await send('GET', '/academies/${Uri.encodeComponent(academyId)}/files'));

  /// Add a file or link.
  Future<ClassFile> addFile(String academyId, ClassFileDraft body, {String? key}) async =>
      ClassFile.fromJson(await send('POST', '/academies/${Uri.encodeComponent(academyId)}/files', body: body.toJson(), key: key));

  /// Change a file, or replace it.
  Future<ClassFile> changeFile(String fileId, ClassFileDraft body, {String? key}) async =>
      ClassFile.fromJson(await send('PUT', '/files/${Uri.encodeComponent(fileId)}', body: body.toJson(), key: key));

  /// Remove a file.
  Future<Ok> removeFile(String fileId, {String? key}) async =>
      Ok.fromJson(await send('DELETE', '/files/${Uri.encodeComponent(fileId)}', key: key));

  /// Rooms the person can write in, with what is new.
  Future<RoomList> getRooms() async =>
      RoomList.fromJson(await send('GET', '/rooms'));

  /// The newest messages in a room, or the ones before a message.
  Future<MessagePage> openRoom(String roomId, {String? before}) async =>
      MessagePage.fromJson(await send('GET', '/rooms/${Uri.encodeComponent(roomId)}/messages', query: {'before': ?before}));

  /// Cheap: has anything changed in this room?.
  Future<RoomStamp> checkRoom(String roomId) async =>
      RoomStamp.fromJson(await send('GET', '/rooms/${Uri.encodeComponent(roomId)}/stamp'));

  /// Say something.
  Future<Message> sendMessage(String roomId, MessageDraft body, {String? key}) async =>
      Message.fromJson(await send('POST', '/rooms/${Uri.encodeComponent(roomId)}/messages', body: body.toJson(), key: key));

  /// Everything up to this message has been seen.
  Future<Ok> readRoom(String roomId, ReadUpTo body, {String? key}) async =>
      Ok.fromJson(await send('POST', '/rooms/${Uri.encodeComponent(roomId)}/read', body: body.toJson(), key: key));

  /// Remove your own message, or any as staff.
  Future<Ok> removeMessage(String messageId, {String? key}) async =>
      Ok.fromJson(await send('DELETE', '/messages/${Uri.encodeComponent(messageId)}', key: key));

  /// Tell the academy about a message.
  Future<Ok> reportMessage(String messageId, ReportDraft body, {String? key}) async =>
      Ok.fromJson(await send('POST', '/messages/${Uri.encodeComponent(messageId)}/report', body: body.toJson(), key: key));

  /// Reported messages waiting for staff.
  Future<ReportedList> getReports(String academyId) async =>
      ReportedList.fromJson(await send('GET', '/academies/${Uri.encodeComponent(academyId)}/reports'));

  /// Leave a reported message where it is.
  Future<Ok> dismissReport(String messageId, {String? key}) async =>
      Ok.fromJson(await send('POST', '/messages/${Uri.encodeComponent(messageId)}/report/dismiss', key: key));

  /// Stop seeing what someone writes.
  Future<Ok> blockPerson(String personId, {String? key}) async =>
      Ok.fromJson(await send('POST', '/people/${Uri.encodeComponent(personId)}/block', key: key));

  /// See what they write again.
  Future<Ok> unblockPerson(String personId, {String? key}) async =>
      Ok.fromJson(await send('DELETE', '/people/${Uri.encodeComponent(personId)}/block', key: key));

  /// Ask for this account to be deleted.
  Future<Ok> askToDeleteAccount({String? key}) async =>
      Ok.fromJson(await send('POST', '/account/deletion', key: key));

  /// Make a room.
  Future<Room> addRoom(String academyId, RoomDraft body, {String? key}) async =>
      Room.fromJson(await send('POST', '/academies/${Uri.encodeComponent(academyId)}/rooms', body: body.toJson(), key: key));

  /// Rename a room, or change who it is for.
  Future<Room> changeRoom(String roomId, RoomDraft body, {String? key}) async =>
      Room.fromJson(await send('PUT', '/rooms/${Uri.encodeComponent(roomId)}', body: body.toJson(), key: key));

  /// What this person can practise with the tutor.
  Future<TutorHome> getTutor() async =>
      TutorHome.fromJson(await send('GET', '/tutor'));

  /// Start a session with the tutor.
  Future<TutorSession> startTutor(TutorStart body, {String? key}) async =>
      TutorSession.fromJson(await send('POST', '/tutor/sessions', body: body.toJson(), key: key));

  /// Say, type or answer something.
  Future<TutorTurn> sayToTutor(String sessionId, TutorSay body, {String? key}) async =>
      TutorTurn.fromJson(await send('POST', '/tutor/sessions/${Uri.encodeComponent(sessionId)}/turns', body: body.toJson(), key: key));

  /// End the session and get the report.
  Future<TutorReport> finishTutor(String sessionId, TutorTime body, {String? key}) async =>
      TutorReport.fromJson(await send('POST', '/tutor/sessions/${Uri.encodeComponent(sessionId)}/finish', body: body.toJson(), key: key));

  /// The report of a finished session.
  Future<TutorReport> getTutorReport(String sessionId) async =>
      TutorReport.fromJson(await send('GET', '/tutor/sessions/${Uri.encodeComponent(sessionId)}/report'));

  /// The teacher's voice for one line.
  Future<TutorVoice> voiceTutor(String sessionId, TutorLine body, {String? key}) async =>
      TutorVoice.fromJson(await send('POST', '/tutor/sessions/${Uri.encodeComponent(sessionId)}/voice', body: body.toJson(), key: key));

  /// What students are stuck on, and the limits on use.
  Future<TutorOverview> getTutorOverview(String academyId) async =>
      TutorOverview.fromJson(await send('GET', '/academies/${Uri.encodeComponent(academyId)}/tutor'));

  /// Change the limits on the tutor.
  Future<TutorOverview> setTutorSettings(String academyId, TutorSettings body, {String? key}) async =>
      TutorOverview.fromJson(await send('PUT', '/academies/${Uri.encodeComponent(academyId)}/tutor', body: body.toJson(), key: key));

  /// What needs a decision, and today's classes.
  Future<Today> getToday(String academyId) async =>
      Today.fromJson(await send('GET', '/academies/${Uri.encodeComponent(academyId)}/today'));

  /// Confirm a payment, or say it didn't arrive.
  Future<Payment> decidePayment(String paymentId, PaymentDecision body, {String? key}) async =>
      Payment.fromJson(await send('POST', '/payments/${Uri.encodeComponent(paymentId)}/decision', body: body.toJson(), key: key));

  /// Start a new course.
  Future<StudioCourse> createCourse(String academyId, CourseDraft body, {String? key}) async =>
      StudioCourse.fromJson(await send('POST', '/academies/${Uri.encodeComponent(academyId)}/courses', body: body.toJson(), key: key));

  /// A course as its makers see it.
  Future<StudioCourse> getStudioCourse(String courseId) async =>
      StudioCourse.fromJson(await send('GET', '/studio/courses/${Uri.encodeComponent(courseId)}'));

  /// Change a course's name, words and price.
  Future<StudioCourse> saveStudioCourse(String courseId, CourseEdit body, {String? key}) async =>
      StudioCourse.fromJson(await send('PUT', '/studio/courses/${Uri.encodeComponent(courseId)}', body: body.toJson(), key: key));

  /// Change the chapters and lessons.
  Future<StudioCourse> saveOutline(String courseId, Outline body, {String? key}) async =>
      StudioCourse.fromJson(await send('PUT', '/studio/courses/${Uri.encodeComponent(courseId)}/outline', body: body.toJson(), key: key));

  /// Publish a course, or take it back.
  Future<StudioCourse> setPublished(String courseId, Publishing body, {String? key}) async =>
      StudioCourse.fromJson(await send('PUT', '/studio/courses/${Uri.encodeComponent(courseId)}/status', body: body.toJson(), key: key));

  /// Write a new session with the tutor.
  Future<StudioCourse> addPractice(String courseId, PracticeDraft body, {String? key}) async =>
      StudioCourse.fromJson(await send('POST', '/studio/courses/${Uri.encodeComponent(courseId)}/practices', body: body.toJson(), key: key));

  /// A lesson, to change it.
  Future<StudioLesson> getStudioLesson(String lessonId) async =>
      StudioLesson.fromJson(await send('GET', '/studio/lessons/${Uri.encodeComponent(lessonId)}'));

  /// Save a lesson.
  Future<StudioLesson> saveStudioLesson(String lessonId, LessonEdit body, {String? key}) async =>
      StudioLesson.fromJson(await send('PUT', '/studio/lessons/${Uri.encodeComponent(lessonId)}', body: body.toJson(), key: key));

  /// All courses of an academy.
  Future<AcademyCourseList> getAcademyCourses(String academyId) async =>
      AcademyCourseList.fromJson(await send('GET', '/academies/${Uri.encodeComponent(academyId)}/courses'));

  /// People, 50 at a time.
  Future<PeoplePage> getPeople(String academyId, {String? q, String? skip}) async =>
      PeoplePage.fromJson(await send('GET', '/academies/${Uri.encodeComponent(academyId)}/people', query: {'q': ?q, 'skip': ?skip}));

  /// One person and their courses.
  Future<PersonDetail> getPerson(String academyId, String personId) async =>
      PersonDetail.fromJson(await send('GET', '/academies/${Uri.encodeComponent(academyId)}/people/${Uri.encodeComponent(personId)}'));

  /// Give a member a course.
  Future<PersonDetail> giveCourse(String academyId, GiveCourse body, {String? key}) async =>
      PersonDetail.fromJson(await send('POST', '/academies/${Uri.encodeComponent(academyId)}/enrolments', body: body.toJson(), key: key));

  /// Every weekly class, and one-off classes to come.
  Future<TimetableEntries> getEntries(String academyId) async =>
      TimetableEntries.fromJson(await send('GET', '/academies/${Uri.encodeComponent(academyId)}/timetable'));

  /// Put a class on the timetable, and tell the students.
  Future<EntryPage> addEntry(String academyId, EntryDraft body, {String? key}) async =>
      EntryPage.fromJson(await send('POST', '/academies/${Uri.encodeComponent(academyId)}/timetable', body: body.toJson(), key: key));

  /// One entry and its next classes.
  Future<EntryPage> getEntry(String entryId) async =>
      EntryPage.fromJson(await send('GET', '/entries/${Uri.encodeComponent(entryId)}'));

  /// Change an entry. Plans already made move with it.
  Future<EntryPage> changeEntry(String entryId, EntryDraft body, {String? key}) async =>
      EntryPage.fromJson(await send('PUT', '/entries/${Uri.encodeComponent(entryId)}', body: body.toJson(), key: key));

  /// Take it off the timetable. Registers and recaps stay.
  Future<Ok> removeEntry(String entryId, {String? key}) async =>
      Ok.fromJson(await send('DELETE', '/entries/${Uri.encodeComponent(entryId)}', key: key));

  /// Call off one class, or put it back.
  Future<EntryPage> setClassOff(String classKey, ClassOff body, {String? key}) async =>
      EntryPage.fromJson(await send('POST', '/classes/${Uri.encodeComponent(classKey)}/off', body: body.toJson(), key: key));

  /// Classes that were held, newest first.
  Future<PastRegisterList> getRegisters(String academyId, {String? before}) async =>
      PastRegisterList.fromJson(await send('GET', '/academies/${Uri.encodeComponent(academyId)}/registers', query: {'before': ?before}));

  /// Who came to one class.
  Future<PastRegisterPage> getRegister(String registerId) async =>
      PastRegisterPage.fromJson(await send('GET', '/registers/${Uri.encodeComponent(registerId)}'));

  /// Correct a register.
  Future<PastRegisterPage> saveRegister(String registerId, RegisterMarks body, {String? key}) async =>
      PastRegisterPage.fromJson(await send('PUT', '/registers/${Uri.encodeComponent(registerId)}', body: body.toJson(), key: key));

  /// Where the academy receives money.
  Future<PaymentAccounts> getPaymentAccounts(String academyId) async =>
      PaymentAccounts.fromJson(await send('GET', '/academies/${Uri.encodeComponent(academyId)}/payment-accounts'));

  /// A class as its teacher sees it.
  Future<LiveRoom> getRoom(String classKey) async =>
      LiveRoom.fromJson(await send('GET', '/classes/${Uri.encodeComponent(classKey)}/room'));

  /// Change the plan for a class.
  Future<LiveRoom> setPlan(String classKey, ClassPlan body, {String? key}) async =>
      LiveRoom.fromJson(await send('PUT', '/classes/${Uri.encodeComponent(classKey)}/plan', body: body.toJson(), key: key));

  /// Run the class: every student's screen follows.
  Future<LiveRoom> leadClass(String classKey, LiveLead body, {String? key}) async =>
      LiveRoom.fromJson(await send('POST', '/classes/${Uri.encodeComponent(classKey)}/lead', body: body.toJson(), key: key));

  /// Be in the class, or leave. Sent every few seconds, and answers with the class as it is now.
  Future<LiveClass> attendClass(String classKey, Here body, {String? key}) async =>
      LiveClass.fromJson(await send('POST', '/classes/${Uri.encodeComponent(classKey)}/here', body: body.toJson(), key: key));

  /// Vote, raise a hand, ask.
  Future<LiveClass> actInClass(String classKey, LiveAct body, {String? key}) async =>
      LiveClass.fromJson(await send('POST', '/classes/${Uri.encodeComponent(classKey)}/act', body: body.toJson(), key: key));

  /// A short-lived pass for the sound and pictures.
  Future<CallPass> callClass(String classKey, CallRequest body, {String? key}) async =>
      CallPass.fromJson(await send('POST', '/classes/${Uri.encodeComponent(classKey)}/call', body: body.toJson(), key: key));

  /// The register and what is left over, for the teacher.
  Future<ClassWrap> getWrap(String classKey) async =>
      ClassWrap.fromJson(await send('GET', '/classes/${Uri.encodeComponent(classKey)}/wrap'));

  /// Save the register and send the recap.
  Future<Ok> finishClass(String classKey, FinishClass body, {String? key}) async =>
      Ok.fromJson(await send('POST', '/classes/${Uri.encodeComponent(classKey)}/finish', body: body.toJson(), key: key));

  /// What happened, for a student.
  Future<ClassRecap> getRecap(String classKey) async =>
      ClassRecap.fromJson(await send('GET', '/classes/${Uri.encodeComponent(classKey)}/recap'));

  /// Change where the academy receives money.
  Future<PaymentAccounts> setPaymentAccounts(String academyId, PaymentAccounts body, {String? key}) async =>
      PaymentAccounts.fromJson(await send('PUT', '/academies/${Uri.encodeComponent(academyId)}/payment-accounts', body: body.toJson(), key: key));
}
