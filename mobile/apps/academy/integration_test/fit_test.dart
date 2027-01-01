import 'package:cs_academy/src/router.dart';
import 'package:cs_frame/cs_frame.dart';
import 'package:cs_frame/testing.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:integration_test/integration_test.dart';

/// Every screen on a small phone with large text.
void main() {
  IntegrationTestWidgetsFlutterBinding.ensureInitialized();

  testWidgets('everything fits', (t) async {
    final s = Stage(t)..size(320, 640);
    t.platformDispatcher.textScaleFactorTestValue = 1.6;
    addTearDown(t.view.reset);
    addTearDown(t.platformDispatcher.clearAllTestValues);
    await s.openSample((session) => CsApp(session: session, name: 'CS Academy', welcome: '', router: academyRouter), teaching: true);
    await s.see(find.text('Today'));
    final api = s.session.api;
    const academy = 'org_sample';
    final room = (await api.getRooms()).rooms.first;
    final entry = (await api.getEntries(academy)).entries.first;
    final register = (await api.getRegisters(academy)).registers.firstOrNull;
    final homework = (await api.getHomeworkToMark(academy)).homework.first;
    final person = (await api.getPeople(academy)).people.first;
    await s.walk([
      '/today',
      '/teaching',
      '/messages',
      '/people',
      '/academy',
      '/messages/new',
      '/messages/${room.id}',
      '/timetable',
      '/timetable/new',
      '/timetable/${entry.id}',
      '/registers',
      if (register != null) '/registers/${register.id}',
      '/courses',
      '/courses/pricing',
      '/courses/pricing/details',
      '/files',
      '/homework',
      '/homework/new',
      '/homework/${homework.id}',
      '/person/${person.person.id}',
      '/reports',
      '/tutor',
      '/payment-accounts',
      '/today',
    ]);
  });
}
