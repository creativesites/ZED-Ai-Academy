import 'package:cs_frame/cs_frame.dart';
import 'package:cs_frame/testing.dart';
import 'package:cs_learn/src/router.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:integration_test/integration_test.dart';

/// A student turns reminders on, touches one, and turns them off again.
void main() {
  IntegrationTestWidgetsFlutterBinding.ensureInitialized();
  testWidgets('reminders', (t) async {
    final s = Stage(t)..size(390, 844);
    s.phone
      ..can = true
      ..allows = false;
    Future<void> planned(bool Function(List<Reminder>) ok) async {
      for (var i = 0; i < 60 && !ok(s.phone.planned); i++) {
        await t.pump(const Duration(milliseconds: 100));
      }
      expect(ok(s.phone.planned), true, reason: '${s.phone.planned.map((r) => '${r.at} ${r.title}')}');
    }

    await s.open(
      (session) => CsApp(session: session, name: 'CS Learn', welcome: '', router: studentRouter),
      store: 'remind_${DateTime.now().millisecondsSinceEpoch}',
    );
    await s.signIn('chipo');
    await s.tap('Timetable');
    await s.see(find.text('Shall we remind you?'));
    await s.shot('p1-ask');
    await s.tap('Remind me');
    await s.see(find.textContaining('blocking notifications'));
    await s.shot('p2-blocked');
    expect(s.phone.planned, isEmpty);
    s.phone.allows = true;
    await s.tap('Remind me');
    await s.gone(find.text('Shall we remind you?'));
    await planned((p) => p.any((r) => r.title.startsWith('Business 101 starts at')) && p.any((r) => r.title.startsWith('Homework due')));

    // Touching one opens its page.
    s.phone.opened.value = s.phone.planned.firstWhere((r) => r.path.startsWith('/homework/')).path;
    await s.see(find.text('Price three things you sell'));
    await s.see(find.byTooltip('Back'));
    expect(s.phone.opened.value, null);
    await s.tap(find.byTooltip('Back'));

    s.phone.opened.value = '/you';
    await s.reach(find.text('Reminders'));
    await s.shot('p3-you');
    await s.tap('Reminders');
    await planned((p) => p.isEmpty);
    await s.tap('Reminders');
    await planned((p) => p.isNotEmpty);
    await s.reach(find.text('Sign out'));
    await s.tap('Sign out');
    if (find.text('Sign out').evaluate().length > 1) await s.tap(find.text('Sign out').last);
    await s.see(find.text('Send me a code'));
    await planned((p) => p.isEmpty);
    expect(t.takeException(), isNull);
  });
}
