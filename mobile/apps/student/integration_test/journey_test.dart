import 'package:cs_api/cs_api.dart';
import 'package:cs_data/cs_data.dart';
import 'package:cs_frame/cs_frame.dart';
import 'package:cs_frame/testing.dart';
import 'package:cs_learn/src/art.dart';
import 'package:cs_learn/src/router.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:integration_test/integration_test.dart';

const free = 'Pricing with confidence', paid = 'Sell on WhatsApp';

void main() {
  IntegrationTestWidgetsFlutterBinding.ensureInitialized();
  final run = DateTime.now().millisecondsSinceEpoch;

  testWidgets('a new student starts a free course, learns offline, passes the quiz, then pays for another', (t) async {
    final s = Stage(t);
    addTearDown(t.view.reset);
    s.size(390, 844);
    await s.open(
      (session) => CsApp(
        session: session,
        name: 'CS Learn',
        welcome: 'Your courses, on your phone and your computer. Sign in with your email.',
        router: studentRouter,
        art: const ThreeBooks(),
      ),
      store: 'student_$run',
    );
    await s.see(find.text('Send me a code'));
    await s.shot('s1-signin');
    await s.signIn('run$run');
    await s.see(find.text('Your shelf is empty'));
    await s.shot('s2-empty');
    await s.tap('Find a course');
    await s.see(find.text(free));
    await s.shot('s3-find');

    // A free course opens at once.
    await s.tap(find.text(free).hitTestable());
    await s.tap('Start this course');
    await s.see(find.text('Start'));
    await s.shot('s4-course');
    await s.tap('Save for offline');
    await s.see(find.text('Saved on this device'));

    // No connection from here.
    s.wire.on = false;
    final library = s.session.library!;
    final course = (await library.read(Docs.myCourses))!.courses.single;
    await s.tap('Start');
    await s.see(find.textContaining('Offline.'));
    await s.shot('s5-lesson');
    final detail = (await library.read(Docs.course(course.id)))!;
    final lessons = [for (final ch in detail.chapters) ...ch.lessons];
    late Lesson quizLesson;
    for (final l in lessons) {
      await s.see(find.text(l.title));
      final lesson = (await library.read(Docs.lesson(l.id)))!;
      if (lesson.quiz != null) {
        quizLesson = lesson;
        break;
      }
      await s.tap('Done');
    }
    await s.tap('Answer the questions');
    for (final (i, q) in quizLesson.quiz!.questions.indexed) {
      await s.see(find.text(q.text));
      if (i == 0) await s.shot('s6-question');
      await s.tap(q.options.first);
      await s.tap(i == quizLesson.quiz!.questions.length - 1 ? 'Send answers' : 'Next');
    }
    await s.see(find.text('Your answers are saved'));
    await s.shot('s7-saved');
    final waiting = await library.waiting.first;
    expect(waiting, greaterThan(0));

    // Back online: it is all sent, in order, and the server agrees.
    s.wire.on = true;
    await library.send();
    expect(await library.waiting.first, 0);
    final server = await apiAs('user_run$run').getCourse(course.id);
    expect(server.course.doneCount, greaterThanOrEqualTo(waiting - 1));
    final result = (await library.watchResult(quizLesson.quiz!.id).first)!;

    // Now the right answers, found the way a student would: try, read, try again.
    await s.tap('Back to the lesson');
    if (!result.passed) {
      await s.tap('Answer the questions');
      final right = await _rightAnswers(quizLesson.quiz!, run);
      for (final (i, q) in quizLesson.quiz!.questions.indexed) {
        for (final o in right[q.id]!) {
          await s.tap(q.options[o]);
        }
        await s.tap(i == quizLesson.quiz!.questions.length - 1 ? 'Send answers' : 'Next');
      }
      await s.see(find.text('You passed'));
      await s.shot('s8-passed');
      await s.tap('Back to the lesson');
    }
    expect((await library.refresh(Docs.lesson(quizLesson.id))).done, true);

    // A course that costs money.
    await s.tap(find.byTooltip('Back'));
    await s.tap(find.byTooltip('Back'));
    await s.see(find.text('Library'));
    await s.shot('s9-library');
    await s.tap('Find more');
    await s.tap(find.text(paid).hitTestable());
    await s.see(find.text('Get this course for K250'));
    await s.shot('s10-paid');
    await s.tap('Get this course for K250');
    await s.see(find.text('1. Send the money'));
    await s.shot('s11-pay');
    await s.tap('I’ve sent K250');
    await s.see(find.text('The number you sent the money from.'));
    await s.type('phone', '0975550100');
    await s.type('reference', 'RUN$run');
    await s.tap('I’ve sent K250');
    await s.see(find.text('Waiting for Kapiri Business School'));
    await s.shot('s12-waiting');

    // The academy says it arrived.
    final owner = apiAs('user_owner');
    final academy = (await owner.getMe()).memberships.firstWhere((m) => m.academy.name == 'Kapiri Business School').academy;
    final mine = (await owner.getToday(academy.id)).payments.firstWhere((p) => p.payment.reference == 'RUN$run');
    await owner.decidePayment(mine.payment.id, const PaymentDecision(decision: PaymentDecisionDecision.confirm, note: null));
    s.session.woke.value++;
    await s.see(find.text('Save for offline'));
    await s.gone(find.text('Waiting for Kapiri Business School'));

    await s.tap(find.byTooltip('Back'));
    await s.tap('Timetable');
    await s.shot('s13-timetable');
    await s.tap('You');
    await s.see(find.text('News'));
    await s.shot('s14-you');

    // The same, on a computer and in the dark.
    s.size(1200, 780, dark: true);
    await s.tap('Library');
    await s.shot('s15-wide-dark');
    await s.tap('Courses');
    await s.shot('s16-wide-dark');
    await s.tap(find.text(paid).hitTestable());
    await s.see(find.text('Saved on this device').or(find.text('Save for offline')));
    await s.shot('s17-wide-course');
    await s.tap(find.byTooltip('Back'));
    s.size(390, 844);
    await s.tap('You');
    await s.tap('Sign out');
    await s.see(find.text('Send me a code'));
    expect(await s.session.store.readDoc('user_run$run', 'courses'), isNull);
  });
}

extension on Finder {
  Finder or(Finder other) => find.byElementPredicate((e) => evaluate().contains(e) || other.evaluate().contains(e));
}

/// Another student uses up their tries, which shows the answers.
Future<Map<String, List<int>>> _rightAnswers(Quiz quiz, int run) async {
  for (var n = 0; n < 12; n++) {
    final other = apiAs('user_run${run}x$n');
    final list = await other.browseCourses();
    await other.startFreeCourse(list.courses.firstWhere((c) => c.title == free).id);
    final guess = {
      for (final (i, q) in quiz.questions.indexed) q.id: [(n >> (i * 2)) % q.options.length],
    };
    for (var tries = 0; tries < 6; tries++) {
      final r = await other.answerQuiz(quiz.id, QuizAttempt(answers: guess));
      if (r.answers.isNotEmpty) return {for (final a in r.answers) a.questionId: a.right};
      if (r.attemptsLeft == 0) break;
    }
  }
  throw StateError('The answers never showed');
}
