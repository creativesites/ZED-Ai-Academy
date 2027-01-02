import 'package:cs_academy/src/router.dart';
import 'package:cs_frame/cs_frame.dart';
import 'package:cs_frame/testing.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:integration_test/integration_test.dart';

/// Making a course on a phone, in the sample version and against the real server.
void main() {
  IntegrationTestWidgetsFlutterBinding.ensureInitialized();

  Future<void> make(Stage s, String name, {bool shots = false}) async {
    Future<void> shot(String n) async => shots ? await s.shot(n) : null;
    await s.tap('Teaching');
    await s.tap('Courses');
    await s.tap('New course');
    await s.type('name', name);
    await s.tap('Start it');
    await s.see(find.text('Chapter 1'));
    await s.tap('Add a lesson');
    await s.type('name', 'Why write it down');
    await s.tap('Add it');
    await s.see(find.text('Nothing in it yet'));
    await shot('s1-outline');

    await s.tap('Why write it down');
    await s.tap('Add a part');
    await s.tap('Writing');
    await s.type('text-0', '# Write it down\n\nMemory is **generous** to us.\n\n- sales\n- costs');
    await s.tap('Add a part');
    await s.tap('Practice with the tutor');
    await s.tap('Write a new session');
    await s.type('session-title', 'Explain your book');
    await s.type('session-goal', 'Say what goes in it each evening.');
    await s.tap('Add it');
    await s.see(find.text('Explain your book'));
    await s.tap('Add a quiz');
    await s.type('question-0', 'When do you write?');
    await s.type('option-0-0', 'Each day');
    await s.type('option-0-1', 'Once a year');
    await s.tap(find.byKey(const ValueKey('right-0-0')));
    await shot('s2-editor');
    await s.tap('Save');
    await s.see(find.text('Saved.'));
    await s.tap(find.byTooltip('Back'));
    await s.see(find.text('3 parts'));
    await s.tap('Name and price');
    await s.type('price', '120');
    await s.tap('Save');
    await s.see(find.textContaining('K120'));
    await s.tap('Publish');
    await s.see(find.textContaining('Students can see it ·'));
    await shot('s3-published');
  }

  testWidgets('in the sample', (t) async {
    final s = Stage(t)..size(390, 844);
    addTearDown(t.view.reset);
    await s.openSample((session) => CsApp(session: session, name: 'CS Academy', welcome: '', router: academyRouter), teaching: true);
    await make(s, 'Keeping records', shots: true);
    // A lesson that was already there opens with what it has, and leaving unsaved asks first.
    await s.tap(find.byTooltip('Back'));
    await s.tap('Pricing with confidence');
    await s.tap('Costs that stay still');
    await s.see(find.text('Made on the website'));
    await s.shot('s4-existing');
    await s.type('title', 'Costs that do not move');
    await s.tap(find.byTooltip('Back'));
    await s.see(find.text('Leave without saving?'));
    await s.tap('Keep it');
    await s.see(find.text('Lesson name'));
  });

  testWidgets('dark, with large text, and wide', (t) async {
    final s = Stage(t)..size(360, 740, dark: true);
    t.platformDispatcher.textScaleFactorTestValue = 1.6;
    addTearDown(t.view.reset);
    addTearDown(t.platformDispatcher.clearAllTestValues);
    await s.openSample((session) => CsApp(session: session, name: 'CS Academy', welcome: '', router: academyRouter), teaching: true);
    await s.tap('Teaching');
    await s.tap('Courses');
    await s.tap('Pricing with confidence');
    await s.shot('s5-dark-outline');
    await s.tap('Costs that stay still');
    await s.see(find.text('Lesson name'));
    await s.shot('s6-dark-editor');
    s.size(1200, 800);
    t.platformDispatcher.textScaleFactorTestValue = 1;
    await s.see(find.text('Lesson name'));
    await s.shot('s7-wide-editor');
  });

  testWidgets('against the server', (t) async {
    final s = Stage(t)..size(390, 844);
    addTearDown(t.view.reset);
    final run = DateTime.now().millisecondsSinceEpoch;
    await s.open(
      (session) => CsApp(session: session, name: 'CS Academy', welcome: '', router: academyRouter),
      store: 'studio_$run',
      teaching: true,
    );
    await s.signIn('teacher');
    await make(s, 'Records ${run % 100000}');
  });
}
