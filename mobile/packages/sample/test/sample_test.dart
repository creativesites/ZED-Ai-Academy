import 'dart:io';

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

  test('an academy changes its timetable and corrects a register', () async {
    final api = open(teaching: true);
    final academy = (await api.getMe()).memberships.single.academy.id;
    expect((await api.getEntries(academy)).entries, hasLength(5));
    const draft = EntryDraft(title: 'Bookkeeping', topic: null, groupId: null, teacherId: 'joseph', weekday: 3, date: null, start: '10:00', end: '11:30');
    final made = await api.addEntry(academy, draft);
    expect((made.coming.length, made.entry.teacher!.name), (4, 'Joseph Zulu'));
    final off = await api.setClassOff(made.coming.first.time.key, const ClassOff(off: true));
    expect((off.coming.first.off, off.entry.next!.key), (true, made.coming[1].time.key));
    expect((await api.getRoom(made.coming[1].time.key)).live.time.title, 'Bookkeeping');
    await api.removeEntry(made.entry.id);
    expect((await api.getEntries(academy)).entries, hasLength(5));

    final register = (await api.getRegisters(academy)).registers.first;
    expect((register.here, register.late, register.away), (3, 1, 1));
    final saved = await api.saveRegister(
      register.id,
      const RegisterMarks(
        marks: [RegisterMark(personId: 'paul', status: RegisterMarkStatus.here)],
      ),
    );
    expect(saved.register.away, 0);
    expect((await api.getPerson(academy, 'paul')).attendance.here, 2);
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

  test('homework goes out, comes back and is marked', () async {
    final api = open(teaching: true), folder = await Directory.systemTemp.createTemp('sample');
    addTearDown(() => folder.delete(recursive: true));
    final page = File('${folder.path}/page.png')..writeAsBytesSync([1, 2, 3]);
    final to = await api.startUpload(const UploadRequest(academyId: 'org_sample', use: UploadRequestUse.homework, name: 'page.png', size: 3));
    await api.upload(to, page);
    final set = await api.setHomework(
      'org_sample',
      HomeworkDraft(
        title: 'Ask a customer',
        text: null,
        groupId: 'evening',
        dueAt: now.add(const Duration(days: 1)),
        points: 10,
        shared: true,
        accepts: HomeworkPageAccepts.both,
        criteria: const [],
        keep: const [],
        uploads: [Uploaded(path: to.path, name: 'page.png')],
      ),
    );
    expect((set.row.studentCount, set.files.single.name), (3, 'page.png'));
    final back = File('${folder.path}/kept/back.png');
    await api.download(set.files.single, back);
    expect(back.readAsBytesSync(), [1, 2, 3]);

    await api.sendHomework(set.row.id, const AnswerDraft(text: 'She likes the colours', link: null, upload: null, keepFile: false));
    final answer = (await api.getMarking(set.row.id)).answers.firstWhere((a) => a.answer != null).answer!;
    expect((await api.getToday('org_sample')).toMark, 3);
    await api.markAnswer(answer.id, const Mark(grade: 9, feedback: 'Good', again: false));
    final seen = await api.openHomework(set.row.id);
    expect((seen.homework.state, seen.homework.grade, seen.answer!.feedback), (HomeworkState.marked, 9, 'Good'));
  });

  test('files can be read, added and removed', () async {
    final api = open(teaching: false);
    final first = (await api.getFiles()).files.first;
    expect((first.pinned, first.mustConfirm, first.confirmed), (true, true, false));
    await api.confirmFile(first.id);
    expect((await api.getFiles()).files.first.confirmed, true);
    const draft = ClassFileDraft(
      title: 'Shop hours',
      note: null,
      folder: null,
      groupId: null,
      pinned: false,
      shared: true,
      upload: null,
      link: 'https://example.com',
    );
    final made = await api.addFile('org_sample', draft);
    expect(made.kind, ClassFileKind.link);
    await api.removeFile(made.id);
    expect((await api.getFiles()).files, hasLength(3));
  });
}
