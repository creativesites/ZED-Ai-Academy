import 'package:cs_api/cs_api.dart';
import 'package:cs_design/cs_design.dart';
import 'package:cs_frame/cs_frame.dart';
import 'package:cs_frame/testing.dart';
import 'package:cs_learn/src/router.dart';
import 'package:cs_live/cs_live.dart';
import 'package:cs_live/testing.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:integration_test/integration_test.dart';

/// A whole class from a student's side, with a real call, against `npm run dev:local`.
void main() {
  IntegrationTestWidgetsFlutterBinding.ensureInitialized();

  testWidgets('a student waits, takes part and reads the recap', (t) async {
    pretendOnline();
    final s = Stage(t);
    addTearDown(t.view.reset);
    s.size(390, 844);
    final teacher = apiAs('user_teacher'), natasha = apiAs('user_natasha'), kelvin = apiAs('user_kelvin');
    final key = (await natasha.getTimetable()).classes.firstWhere((c) => c.title == 'Pricing workshop').key;
    PlanStep part(String id, PlanStepKind kind, String title, {List<Slide> slides = const [], String question = '', List<String> options = const []}) =>
        PlanStep(id: id, kind: kind, title: title, minutes: 5, slides: slides, question: question, options: options, mix: true, note: '');
    await teacher.setPlan(
      key,
      ClassPlan(
        steps: [
          part('hi', PlanStepKind.talk, 'Welcome'),
          part(
            'fair',
            PlanStepKind.slides,
            'A fair price',
            slides: const [
              Slide(title: 'What is a fair price?', lines: ['What it costs you to make', 'What others charge nearby', 'What it is worth to the buyer']),
            ],
          ),
          part('pick', PlanStepKind.poll, 'Your pick', question: 'Which price would you choose?', options: ['K20', 'K35', 'K50']),
          part('try', PlanStepKind.task, 'Try it', question: 'Work out the cost of one bag of your product.'),
          part('talk', PlanStepKind.groups, 'Talk it over', question: 'Would your buyers pay K35? Why?'),
          part('end', PlanStepKind.close, 'Before you go'),
        ],
      ),
    );
    Future<void> lead(LiveLead a) => teacher.leadClass(key, a);
    Future<void> step(int i) => lead(LiveLead(what: LiveLeadWhat.step, index: i));

    await s.open(
      (session) => CsApp(
        session: session,
        name: 'CS Learn',
        welcome: 'Sign in with your email.',
        router: studentRouter,
        wrap: (router, child) => LiveScope(go: router.push, child: child),
      ),
      store: 'class_${DateTime.now().millisecondsSinceEpoch}',
    );
    await s.see(find.text('Send me a code'));
    await s.signIn('chipo');
    await s.tap('Timetable');
    await s.see(find.text('Wait for it to start'));
    await s.shot('c1-timetable');
    await s.tap('Wait for it to start');
    await s.see(find.textContaining('Starts in'));
    await s.shot('c2-waiting');

    // It opens by itself.
    await lead(const LiveLead(what: LiveLeadWhat.start));
    for (final a in [natasha, kelvin]) {
      await a.attendClass(key, const Here(here: true));
    }
    await s.see(find.byType(ClassStage));
    final room = t.widget<ClassStage>(find.byType(ClassStage)).room;
    for (var i = 0; i < 80 && room.call.state != CallState.on; i++) {
      await t.pump(const Duration(milliseconds: 100));
    }
    expect(room.call.state, CallState.on);
    expect(s.phone.kept, (title: 'Pricing workshop', mic: false));
    await s.shot('c3-in-class');

    await step(1);
    await s.see(find.byType(SlidePaper));
    await s.tap('I’m lost');
    await s.see(find.text('Your teacher knows'));
    await s.shot('c4-slide');

    // A hand, and speaking to everyone.
    await s.tap('Raise hand');
    await s.see(find.text('Your hand is up'));
    await s.shot('c5-hand');
    await lead(const LiveLead(what: LiveLeadWhat.speaker, personId: 'user_chipo'));
    await s.see(find.text('Everyone can hear you'));
    for (var i = 0; i < 80 && !room.call.mic; i++) {
      await t.pump(const Duration(milliseconds: 100));
    }
    expect(room.call.mic, isTrue, reason: 'the teacher brought them in');
    await s.shot('c6-speaking');
    await s.tap('Lower hand');
    await s.gone(find.text('Everyone can hear you'));
    for (var i = 0; i < 80 && room.call.mic; i++) {
      await t.pump(const Duration(milliseconds: 100));
    }
    expect(room.call.mic, isFalse);

    // The tools.
    await s.tap(find.byTooltip('Questions, board and notes'));
    await s.type(find.byType(TextField).last, 'What if my buyers say it is too much?');
    await s.tap('Ask');
    await s.see(find.text('What if my buyers say it is too much?').hitTestable());
    await lead(const LiveLead(what: LiveLeadWhat.board, text: 'Price = cost + time + profit'));
    await s.shot('c7-questions');
    await s.tap('Board');
    await s.see(find.text('Price = cost + time + profit'));
    await s.tap('My notes');
    await s.type(find.byType(TextField).last, 'Ask Mum what she pays for flour.');
    await s.see(find.textContaining('Saved.'));
    await s.shot('c8-notes');
    await s.tap(find.byTooltip('Close'));

    // Poll, task, small group.
    await step(2);
    await s.tap('K35');
    await s.see(find.text('Your vote is in'));
    await s.shot('c9-poll');
    await natasha.actInClass(key, const LiveAct(what: LiveActWhat.answer, stepId: 'pick', value: 0));
    await lead(const LiveLead(what: LiveLeadWhat.show));
    await s.see(find.text('That’s how the class voted'));
    await t.pump(const Duration(seconds: 1));
    await s.shot('c10-votes');
    await step(3);
    await s.tap('I’m stuck');
    await s.see(find.textContaining('knows you’re stuck'));
    await s.shot('c11-task');
    await step(4);
    await s.see(find.text('You’re at table 1'));
    for (var i = 0; i < 80 && !(room.call.room!.endsWith('-0') && room.call.state == CallState.on); i++) {
      await t.pump(const Duration(milliseconds: 100));
    }
    expect(room.call.state, CallState.on);
    expect(room.call.room, endsWith('-0'));
    await s.shot('c12-table');

    // The signal goes, and comes back.
    s.wire.on = false;
    await room.refresh();
    await s.see(find.textContaining('Reconnecting'));
    await s.shot('c13-offline');
    s.wire.on = true;
    await s.gone(find.textContaining('Reconnecting'));

    s.size(1280, 800);
    await t.pump(const Duration(seconds: 1));
    await s.shot('c14-wide');
    s.size(844, 390);
    await t.pump(const Duration(seconds: 1));
    await s.shot('c15-sideways');
    s.size(390, 844);
    t.platformDispatcher.textScaleFactorTestValue = 2;
    await t.pump(const Duration(seconds: 1));
    await s.shot('c15b-large');
    t.platformDispatcher.clearTextScaleFactorTestValue();
    await step(5);
    await s.tap('Nearly');
    await s.see(find.textContaining('Thank you'));
    await s.shot('c16-close');

    await lead(const LiveLead(what: LiveLeadWhat.end));
    await s.see(find.text('That’s the end of class'));
    await s.shot('c17-over');
    expect(room.call.state, CallState.off);
    final wrap = await teacher.getWrap(key);
    await teacher.finishClass(
      key,
      FinishClass(
        register: const [],
        answers: [QuestionReply(questionId: wrap.questions.single.id, text: 'Show them what goes into it.')],
      ),
    );
    await room.refresh();
    expect(s.phone.kept, null);
    await s.tap('See the recap');
    await s.see(find.text('On the board'));
    await s.shot('c18-recap');
    await s.reach(find.text('Show them what goes into it.'));
    await s.shot('c19-recap-end');
    await s.tap(find.byTooltip('Back'));
    await s.reach(find.text('Recaps'));
    await s.shot('c20-recaps');
  });
}
