import 'package:cs_frame/cs_frame.dart';
import 'package:cs_frame/testing.dart';
import 'package:cs_academy/src/router.dart';
import 'package:cs_live/cs_live.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:integration_test/integration_test.dart';

/// The sample version, with no server running.
void main() {
  IntegrationTestWidgetsFlutterBinding.ensureInitialized();

  testWidgets('an academy tries the sample', (t) async {
    final s = Stage(t);
    addTearDown(t.view.reset);
    s.size(390, 844);
    await s.openSample(
      (session) => CsApp(
        session: session,
        name: 'CS Learn Academy',
        welcome: '',
        router: academyRouter,
        wrap: (router, child) => LiveScope(go: router.push, child: child),
      ),
      teaching: true,
    );
    await s.see(find.textContaining('Grace Tembo'));
    await s.shot('y1-today');
    await s.tap('Mark homework');
    await s.tap('Your costs last month');
    await s.tap('Kelvin Mwila');
    await s.type('grade', '7');
    await s.tap('Give this mark');
    await s.see(find.text('Natasha Zimba'));
    await s.shot('y1b-mark');
    await s.tap(find.byTooltip('Back'));
    await s.see(find.text('7 / 10'));
    await s.tap(find.byTooltip('Back'));
    await s.tap(find.byTooltip('Back'));
    await s.tap('Messages');
    await s.tap('Homework & Assignment Help');
    await s.tap('Is transport part of the cost if I walk to the market?');
    await s.tap('Reply');
    await s.type('message', 'Your time is. Count it.');
    await s.tap(find.byTooltip('Send'));
    await s.see(find.text('Thank you. That helps.'));
    await s.shot('y1c-room');
    await s.tap(find.byTooltip('Back'));
    await s.tap('Teaching');
    await s.tap('Timetable');
    await s.see(find.byTooltip('Back'));
    await s.see(find.textContaining('Business 101'));
    await s.shot('y1d-timetable');
    await s.tap(find.byTooltip('Back'));
    await s.tap('Today');
    await s.tap('Get ready to teach');
    await s.see(find.text('Add a part'));
    await s.shot('y2-plan');
    await s.tap('Start class');
    await s.see(find.byType(ClassStage));
    await t.pump(const Duration(seconds: 12));
    await s.shot('y3-class');
    await s.tap(find.textContaining('Next: '));
    await s.see(find.byType(SlidePaper));
    await s.see(find.textContaining('hand up'));
    await s.tap('Bring them in');
    await s.see(find.text('Kelvin is speaking'));
    await s.tap('Thank them');
    await s.see(find.textContaining('lost'));
    await s.shot('y4-lost');
  });
}
