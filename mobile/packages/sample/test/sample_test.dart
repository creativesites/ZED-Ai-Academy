import 'package:cs_api/cs_api.dart';
import 'package:cs_sample/cs_sample.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  var now = DateTime.utc(2027, 1, 4, 9);
  void wait(int seconds) => now = now.add(Duration(seconds: seconds));
  SampleApi open({required bool teaching}) => SampleApi(teaching: teaching, auth: SampleAuth(teaching ? 'mercy' : 'chipo'), clock: () => now);

  test('a student learns, pays and is let in', () async {
    final api = open(teaching: false);
    expect((await api.getConfig()).liveClass, true);
    expect((await api.getMe()).memberships.single.role, MembershipRole.student);
    final course = (await api.getMyCourses()).courses.single;
    final bundle = await api.downloadCourse(course.id);
    expect(bundle.lessons, hasLength(course.lessonCount));
    final quiz = bundle.lessons.firstWhere((l) => l.quiz != null).quiz!;
    final wrong = await api.answerQuiz(quiz.id, const QuizAttempt(answers: {}));
    expect((wrong.passed, wrong.attemptsLeft), (false, 2));
    final right = await api.answerQuiz(quiz.id, QuizAttempt(answers: {for (final a in wrong.answers) a.questionId: a.right}));
    expect((right.score, right.lessonDone), (100, true));

    final paid = (await api.browseCourses(q: 'whatsapp')).courses.single;
    await api.sendPayment(paid.id, const PaymentRequest(method: PaymentMethod.mtn, phone: '0960000000', reference: null));
    expect((await api.getCourse(paid.id)).course.access, CourseCardAccess.waiting);
    wait(21);
    expect((await api.getCourse(paid.id)).course.access, CourseCardAccess.open);
    expect((await api.getNotices()).notices, hasLength(1));
  });

  test('a class runs by itself for a student, and leaves a recap', () async {
    final api = open(teaching: false);
    final key = (await api.getTimetable()).classes.first.key;
    expect((await api.attendClass(key, const Here(here: true))).time.state, ClassTimeState.planned);
    final kinds = <PlanStepKind>{};
    late LiveClass live;
    for (var i = 0; i < 100; i++) {
      wait(4);
      live = await api.attendClass(key, const Here(here: true));
      if (live.step case final s?) {
        kinds.add(s.kind);
        if (s.kind == PlanStepKind.poll) await api.actInClass(key, LiveAct(what: LiveActWhat.answer, stepId: s.id, value: 2));
        if (s.kind == PlanStepKind.groups) expect(live.me.table, isNotNull);
      }
      if (live.time.state == ClassTimeState.ended) break;
    }
    expect(kinds, hasLength(7));
    expect(live.time.state, ClassTimeState.ended);
    final recap = await api.getRecap(key);
    expect(recap.mine, contains(2));
    expect(recap.log.firstWhere((l) => l.kind == PlanStepKind.poll).tally.reduce((a, b) => a + b), 5);
    expect((await api.getTimetable()).recaps, hasLength(1));
  });

  test('an academy confirms money and teaches a class', () async {
    final api = open(teaching: true);
    final academy = (await api.getMe()).memberships.single.academy.id;
    final today = await api.getToday(academy);
    await api.decidePayment(today.payments.single.payment.id, const PaymentDecision(decision: PaymentDecisionDecision.confirm, note: null));
    expect((await api.getPerson(academy, 'grace')).courses.single.title, 'Sell on WhatsApp');
    expect((await api.getPeople(academy, q: 'kel')).total, 1);
    expect((await api.getAcademyCourses(academy)).courses, hasLength(4));
    final key = today.classes.first.key;
    var room = await api.getRoom(key);
    expect(room.canStart, true);
    Future<void> lead(LiveLeadWhat what, {int? index, String? person}) async =>
        room = await api.leadClass(key, LiveLead(what: what, index: index, personId: person));
    await lead(LiveLeadWhat.start);
    wait(20);
    room = await api.getRoom(key);
    expect(room.live.seats.where((s) => s.here), hasLength(5));
    expect(room.live.seats.where((s) => s.hand).single.id, 'kelvin');
    await lead(LiveLeadWhat.speaker, person: 'kelvin');
    await lead(LiveLeadWhat.step, index: 1);
    wait(25);
    expect((await api.getRoom(key)).marks.where((m) => m.lost), hasLength(2));
    await lead(LiveLeadWhat.again);
    expect(room.marks.where((m) => m.lost), isEmpty);
    await lead(LiveLeadWhat.step, index: 2);
    wait(20);
    await lead(LiveLeadWhat.show);
    expect(room.live.step!.tally, [1, 3, 1]);
    await lead(LiveLeadWhat.step, index: 4);
    expect(room.live.seats.map((s) => s.table).toSet(), {0, 1});
    await lead(LiveLeadWhat.end);
    expect((await api.getToday(academy)).toFinish, hasLength(1));
    final wrap = await api.getWrap(key);
    expect(wrap.log.where((l) => l.hard), hasLength(1));
    await api.finishClass(
      key,
      FinishClass(
        register: [for (final r in wrap.register) RegisterMark(personId: r.person.id, status: r.status)],
        answers: const [],
      ),
    );
    expect((await api.getToday(academy)).toFinish, isEmpty);
  });
}
