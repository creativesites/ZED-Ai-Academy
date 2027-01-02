import 'package:cs_academy/src/router.dart';
import 'package:cs_api/cs_api.dart';
import 'package:cs_frame/cs_frame.dart';
import 'package:cs_frame/testing.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:integration_test/integration_test.dart';

/// A teacher is reminded of the classes they teach.
void main() {
  IntegrationTestWidgetsFlutterBinding.ensureInitialized();
  testWidgets('reminders', (t) async {
    final s = Stage(t)..size(390, 844);
    s.phone.can = true;
    await s.open(
      (session) => CsApp(session: session, name: 'CS Learn Academy', welcome: '', router: academyRouter),
      store: 'remind_${DateTime.now().millisecondsSinceEpoch}',
      teaching: true,
    );
    final me = apiAs('user_teacher'), academy = (await me.getMe()).memberships.first.academy.id;
    final day = DateTime.now().add(const Duration(days: 3)).toIso8601String().substring(0, 10);
    final added = await me.addEntry(academy, EntryDraft(title: 'Stock taking', teacherId: 'user_teacher', date: day, start: '10:00', end: '11:00'));
    addTearDown(() => me.removeEntry(added.entry.id));
    await s.signIn('teacher');
    await s.see(find.text('Shall we remind you?'));
    await s.shot('q1-ask');
    await s.tap('Remind me');
    await s.gone(find.text('Shall we remind you?'));
    for (var i = 0; i < 60 && s.phone.planned.isEmpty; i++) {
      await t.pump(const Duration(milliseconds: 100));
    }
    expect(s.phone.planned.map((r) => (r.title, r.path)), contains(('Stock taking starts at ${clock(added.entry.next!.startsAt)}', '/today')));
    await s.reach(find.text('Academy').last);
    await s.tap(find.text('Academy').last);
    await s.reach(find.text('Reminders'));
    await s.shot('q2-switch');
    expect(t.takeException(), isNull);
  });
}
