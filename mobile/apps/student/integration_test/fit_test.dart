import 'package:cs_frame/cs_frame.dart';
import 'package:cs_frame/testing.dart';
import 'package:cs_learn/src/router.dart';
import 'package:cs_live/cs_live.dart';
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
    await s.see(find.text('Pricing with confidence'));
    final api = s.session.api;
    final course = await api.getCourse('pricing');
    final lessons = [for (final c in course.chapters) ...c.lessons];
    String? quiz;
    for (final l in lessons) {
      if ((await api.getLesson(l.id)).quiz != null) quiz ??= l.id;
    }
    final homework = (await api.getHomework()).homework.first;
    final room = (await api.getRooms()).rooms.first;
    await s.walk([
      '/library',
      '/library?part=files',
      '/library?part=find',
      '/timetable',
      '/homework',
      '/messages',
      '/you',
      '/tutor',
      '/course/pricing',
      '/course/whatsapp',
      '/course/whatsapp/pay',
      for (final l in lessons.take(3)) '/course/pricing/lesson/${l.id}',
      if (quiz != null) '/course/pricing/lesson/$quiz/quiz',
      '/homework/${homework.id}',
      '/messages/${room.id}',
      '/library',
    ]);
  });
}
