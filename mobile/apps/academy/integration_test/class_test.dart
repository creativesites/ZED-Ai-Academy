import 'package:cs_academy/src/router.dart';
import 'package:cs_api/cs_api.dart';
import 'package:cs_design/cs_design.dart';
import 'package:cs_frame/cs_frame.dart';
import 'package:cs_frame/testing.dart';
import 'package:cs_live/cs_live.dart';
import 'package:cs_live/testing.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:integration_test/integration_test.dart';

/// A whole class from the teacher's side, with a real call, against `npm run dev:local`.
void main() {
  IntegrationTestWidgetsFlutterBinding.ensureInitialized();

  testWidgets('a teacher plans, teaches and finishes a class', (t) async {
    pretendOnline();
    final s = Stage(t);
    addTearDown(t.view.reset);
    s.size(390, 844);
    final chipo = apiAs('user_chipo'), natasha = apiAs('user_natasha'), kelvin = apiAs('user_kelvin');
    await s.open(
      (session) => CsApp(
        session: session,
        name: 'CS Learn Academy',
        welcome: 'Sign in with your email.',
        router: academyRouter,
        wrap: (router, child) => LiveScope(go: router.push, child: child),
      ),
      store: 'class_${DateTime.now().millisecondsSinceEpoch}',
    );
    await s.see(find.text('Send me a code'));
    await s.signIn('teacher');
    await s.tap('Get ready to teach');

    // The plan: a slide, then a poll.
    await s.see(find.text('Add a part'));
    await s.shot('t1-plan');
    await s.tap(find.text('1 slide'));
    await s.see(find.text('Heading'));
    await s.type(find.byKey(const ValueKey('slide-title-0-1')), 'What is a fair price?');
    await s.type(find.byKey(const ValueKey('slide-lines-0-1')), 'What it costs you to make\nWhat others charge nearby\nWhat it is worth to the buyer');
    await s.shot('t2-slide');
    await s.tap('Done');
    await s.tap('Add a part');
    await s.shot('t3-kinds');
    await s.tap('Poll');
    await s.see(find.text('Question'));
    await s.type(find.byKey(const ValueKey('question')), 'Which price would you choose?');
    await s.type(find.byKey(const ValueKey('option-0-2')), 'K20');
    await s.type(find.byKey(const ValueKey('option-1-2')), 'K35');
    await s.tap('Add');
    await s.gone(find.text('Saving'));
    await s.shot('t4-planned');

    // Start, with a class in the room.
    await s.tap('Start class');
    await s.see(find.byType(ClassStage));
    final key = t.widget<ClassStage>(find.byType(ClassStage)).room.classKey;
    for (final a in [chipo, natasha, kelvin]) {
      await a.attendClass(key, const Here(here: true));
    }
    final room = t.widget<ClassStage>(find.byType(ClassStage)).room;
    for (var i = 0; i < 80 && !(room.call.state == CallState.on && room.call.mic); i++) {
      await t.pump(const Duration(milliseconds: 100));
    }
    expect(room.call.state, CallState.on);
    expect(room.call.mic, isTrue);
    await s.see(find.text('Chipo'));
    await s.shot('t5-welcome');

    // Slides, someone lost, and a hand.
    await s.tap(find.textContaining('Next: '));
    await s.see(find.byType(SlidePaper));
    await chipo.actInClass(key, const LiveAct(what: LiveActWhat.lost, on: true));
    await s.see(find.text('Chipo is lost'));
    await s.shot('t6-lost');
    await s.tap('I’ve said it again');
    await s.gone(find.text('Chipo is lost'));
    await natasha.actInClass(key, const LiveAct(what: LiveActWhat.hand, on: true));
    await s.see(find.text('Natasha has a hand up'));
    await s.shot('t7-hand');
    await s.tap('Bring them in');
    await s.see(find.text('Natasha is speaking'));
    await s.tap('Thank them');

    // The phone rings: look at something else and come back.
    await s.tap(find.byTooltip('Look at something else. The class carries on'));
    await s.see(find.text('You’re still teaching'));
    expect(s.phone.kept?.title, 'Pricing workshop');
    await s.shot('t8-minimised');
    expect(room.call.state, CallState.on);
    await s.tap('Go back');
    await s.see(find.byType(ClassStage));

    // The board and questions.
    await kelvin.actInClass(key, const LiveAct(what: LiveActWhat.ask, text: 'Should I lower my price in December?', on: true));
    await s.tap(find.byTooltip('Plan, questions and board'));
    await s.see(find.text('Should I lower my price in December?'));
    await s.shot('t9-questions');
    await s.tap('Board');
    await s.type(find.byType(TextField).last, 'Price = cost + time + profit');
    await s.tap('Write');
    await s.see(find.text('Price = cost + time + profit'));
    await s.shot('t10-board');
    await s.tap('Plan');
    await s.see(find.text('Now'));
    await s.shot('t11-plan-live');
    await s.tap(find.byTooltip('Close'));

    // Questions, then the poll.
    await s.tap('Next: Questions');
    await s.tap('Next: Poll');
    await s.see(find.text('Show the votes'));
    final step = (await chipo.attendClass(key, const Here(here: true))).step!.id;
    await chipo.actInClass(key, LiveAct(what: LiveActWhat.answer, stepId: step, value: 1));
    await natasha.actInClass(key, LiveAct(what: LiveActWhat.answer, stepId: step, value: 0));
    await s.see(find.text('Still to vote  1'));
    await s.shot('t12-votes');
    await s.tap('Show the votes');
    await s.see(find.textContaining('Next: '));
    await t.pump(const Duration(seconds: 1));
    await s.shot('t13-shown');

    // The same class on a computer, and in the dark.
    s.size(1280, 800);
    await t.pump(const Duration(seconds: 1));
    await s.shot('t14-wide');
    s.size(390, 844, dark: true);
    await t.pump(const Duration(seconds: 1));
    for (var i = 0; i < 10; i++) {
      await t.pump(const Duration(milliseconds: 100));
    }
    await s.shot('t15-dark');
    s.size(844, 390);
    await t.pump(const Duration(seconds: 1));
    await s.shot('t15b-sideways');
    s.size(390, 844);
    t.platformDispatcher.textScaleFactorTestValue = 2;
    await t.pump(const Duration(seconds: 1));
    await s.shot('t15c-large');
    t.platformDispatcher.clearTextScaleFactorTestValue();
    s.size(390, 844);
    await t.pump(const Duration(seconds: 1));

    // The end.
    await s.tap(find.textContaining('Next: '));
    final close = (await chipo.attendClass(key, const Here(here: true))).step!.id;
    await chipo.actInClass(key, LiveAct(what: LiveActWhat.answer, stepId: close, value: 2));
    await s.see(find.text('Not yet  1'));
    await s.shot('t16-close');
    await s.tap(find.widgetWithText(Btn, 'End class'));
    await s.tap(find.descendant(of: find.byType(AlertDialog), matching: find.text('End class')));
    await s.see(find.text('Register'));
    await s.shot('t17-finish');
    await s.tap(find.text('Late').first);
    await s.reach(find.text('Questions left over'));
    await s.type(find.byType(TextField), 'Try a small bundle first, and keep your price.');
    await s.shot('t18-finish2');
    expect(s.phone.kept, null);
    await s.tap('Save and send the recap');
    await s.see(find.text('Today'));
    expect((await chipo.getRecap(key)).board, ['Price = cost + time + profit']);
  });
}
