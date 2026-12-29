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

enum AcademyCourseStatus {
  draft,
  published,
  archived,

  /// A value added after this app was built.
  unknown;

  static AcademyCourseStatus parse(String value) => values.asNameMap()[value] ?? unknown;
}

enum PaymentDecisionDecision {
  confirm,
  notFound,
  reopen,

  /// A value added after this app was built.
  unknown;

  static PaymentDecisionDecision parse(String value) => values.asNameMap()[value] ?? unknown;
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
  });

  factory ClassTime.fromJson(Map<String, dynamic> json) => ClassTime(
    id: json['id'] as String,
    title: json['title'] as String,
    academyId: json['academyId'] as String,
    group: json['group'] as String?,
    topic: json['topic'] as String?,
    startsAt: DateTime.parse(json['startsAt'] as String),
    endsAt: DateTime.parse(json['endsAt'] as String),
  );

  final String id;
  final String title;
  final String academyId;
  final String? group;
  final String? topic;
  final DateTime startsAt;
  final DateTime endsAt;

  Map<String, dynamic> toJson() => {
    'id': id,
    'title': title,
    'academyId': academyId,
    'group': group,
    'topic': topic,
    'startsAt': startsAt.toUtc().toIso8601String(),
    'endsAt': endsAt.toUtc().toIso8601String(),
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
  });

  factory Notice.fromJson(Map<String, dynamic> json) => Notice(
    id: json['id'] as String,
    type: json['type'] as String,
    title: json['title'] as String,
    body: json['body'] as String?,
    courseId: json['courseId'] as String?,
    read: json['read'] as bool,
    at: DateTime.parse(json['at'] as String),
  );

  final String id;
  final String type;
  final String title;
  final String? body;
  final String? courseId;
  final bool read;
  final DateTime at;

  Map<String, dynamic> toJson() => {
    'id': id,
    'type': type,
    'title': title,
    'body': body,
    'courseId': courseId,
    'read': read,
    'at': at.toUtc().toIso8601String(),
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
  });

  factory Today.fromJson(Map<String, dynamic> json) => Today(
    payments: [for (final e in json['payments'] as List) PaymentToDecide.fromJson(e as Map<String, dynamic>)],
    classes: [for (final e in json['classes'] as List) ClassTime.fromJson(e as Map<String, dynamic>)],
  );

  final List<PaymentToDecide> payments;
  final List<ClassTime> classes;

  Map<String, dynamic> toJson() => {
    'payments': [for (final e in payments) e.toJson()],
    'classes': [for (final e in classes) e.toJson()],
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

class PersonDetail {
  const PersonDetail({
    required this.row,
    required this.courses,
  });

  factory PersonDetail.fromJson(Map<String, dynamic> json) => PersonDetail(
    row: PersonRow.fromJson(json['row'] as Map<String, dynamic>),
    courses: [for (final e in json['courses'] as List) PersonCourse.fromJson(e as Map<String, dynamic>)],
  );

  final PersonRow row;
  final List<PersonCourse> courses;

  Map<String, dynamic> toJson() => {
    'row': row.toJson(),
    'courses': [for (final e in courses) e.toJson()],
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
  });

  factory ClassList.fromJson(Map<String, dynamic> json) => ClassList(
    classes: [for (final e in json['classes'] as List) ClassTime.fromJson(e as Map<String, dynamic>)],
  );

  final List<ClassTime> classes;

  Map<String, dynamic> toJson() => {
    'classes': [for (final e in classes) e.toJson()],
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

  /// What needs a decision, and today's classes.
  Future<Today> getToday(String academyId) async =>
      Today.fromJson(await send('GET', '/academies/${Uri.encodeComponent(academyId)}/today'));

  /// Confirm a payment, or say it didn't arrive.
  Future<Payment> decidePayment(String paymentId, PaymentDecision body, {String? key}) async =>
      Payment.fromJson(await send('POST', '/payments/${Uri.encodeComponent(paymentId)}/decision', body: body.toJson(), key: key));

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

  /// Where the academy receives money.
  Future<PaymentAccounts> getPaymentAccounts(String academyId) async =>
      PaymentAccounts.fromJson(await send('GET', '/academies/${Uri.encodeComponent(academyId)}/payment-accounts'));

  /// Change where the academy receives money.
  Future<PaymentAccounts> setPaymentAccounts(String academyId, PaymentAccounts body, {String? key}) async =>
      PaymentAccounts.fromJson(await send('PUT', '/academies/${Uri.encodeComponent(academyId)}/payment-accounts', body: body.toJson(), key: key));
}
