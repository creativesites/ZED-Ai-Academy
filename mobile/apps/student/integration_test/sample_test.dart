import 'package:cs_frame/cs_frame.dart';
import 'package:cs_frame/testing.dart';
import 'package:cs_learn/src/router.dart';
import 'package:cs_live/cs_live.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:integration_test/integration_test.dart';

/// The sample version, with no server running.
void main() {
  IntegrationTestWidgetsFlutterBinding.ensureInitialized();

  testWidgets('a student tries the sample', (t) async {
    final s = Stage(t);
    addTearDown(t.view.reset);
    s.size(390, 844);
    await s.openSample(
      (session) => CsApp(
        session: session,
        name: 'CS Learn',
        welcome: '',
        router: studentRouter,
        wrap: (router, child) => LiveScope(go: router.push, child: child),
      ),
      teaching: false,
    );
    Device.opening = (_) async {};
    addTearDown(() => Device.opening = null);
    await s.see(find.text('Pricing with confidence'));
    await s.shot('x1-home');
    await s.tap('Homework');
    await s.tap('Price three things you sell');
    await s.type('answer', 'A chitenge costs me K60 and I ask K100.');
    await s.tap('Send');
    await s.see(find.text('You can change it until it’s marked.'));
    await s.shot('x1b-homework');
    await s.tap(find.byTooltip('Back'));
    await s.tap('Library');
    await s.tap('Files');
    await s.tap('Pricing worksheet');
    await s.see(find.textContaining('On this device'));
    await s.shot('x1c-files');
    await s.tap('Messages');
    await s.shot('x1d-rooms');
    await s.tap('General Discussion');
    await s.type('message', 'I will try that with my bags.');
    await s.tap(find.byTooltip('Send'));
    await s.see(find.text('Good point. Let’s look at it in class.'));
    await s.shot('x1e-room');
    await s.tap(find.byTooltip('Back'));
    await s.tap('Timetable');
    await s.tap('Wait for it to start');
    await s.see(find.byType(ClassStage));
    await t.pump(const Duration(seconds: 3));
    await s.shot('x2-class');
    for (var i = 0; i < 40 && find.byType(SlidePaper).evaluate().isEmpty; i++) {
      await t.pump(const Duration(milliseconds: 500));
    }
    await s.see(find.byType(SlidePaper));
    await t.pump(const Duration(seconds: 2));
    await s.shot('x3-slide');
    for (var i = 0; i < 140 && find.text('K100').evaluate().isEmpty; i++) {
      await t.pump(const Duration(milliseconds: 500));
    }
    await s.tap('K100');
    await s.see(find.text('Your vote is in'));
    await s.shot('x4-poll');
  });
}
