import 'package:cs_design/cs_design.dart';
import 'package:cs_frame/cs_frame.dart';
import 'package:cs_frame/testing.dart';
import 'package:cs_learn/src/router.dart';
import 'package:cs_live/cs_live.dart';
import 'package:cs_worlds/cs_worlds.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:integration_test/integration_test.dart';

/// The 3D places, with a stand-in for the picture: what the app tells a room,
/// and where each tap leads. The rooms themselves are drawn in a web view,
/// which a desktop test can't run.
void main() {
  IntegrationTestWidgetsFlutterBinding.ensureInitialized();

  testWidgets('a student walks the places', (t) async {
    final s = Stage(t);
    addTearDown(t.view.reset);
    s.size(390, 844);

    WorldState? seen;
    late ValueChanged<WorldEvent> room;
    final real = WorldView.builder;
    debugWorldsSupported = true;
    WorldView.builder = (state, active, onEvent) {
      seen = state;
      room = onEvent;
      return const ColoredBox(color: Color(0xFFA6A8AB));
    };
    addTearDown(() {
      debugWorldsSupported = null;
      WorldView.builder = real;
    });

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

    await s.tap('Walk into the library');
    await s.see(find.text('Opening the library'));
    await s.see(find.text('Carry on'));
    expect(seen!.place, 'library');
    expect((seen!.data['shelf']! as List).single, containsPair('id', 'pricing'));
    room(const WorldShown());
    await s.shot('y1-library');

    await s.tap('Find more');
    expect(seen!.stop, 'browse');
    await s.see(find.text('Search all courses'));

    // A tap takes a book down, with its contents inside it, and another opens the course.
    room(const WorldPick('course', 'whatsapp'));
    await s.see(find.text('Put it back'));
    expect(seen!.held!['id'], 'whatsapp');
    for (var i = 0; i < 30 && (seen!.held!['toc']! as List).isEmpty; i++) {
      await t.pump(const Duration(milliseconds: 100));
    }
    expect(seen!.held!['toc'], isNotEmpty);
    await s.shot('y1b-held');
    await s.tap('Put it back');
    await s.gone(find.text('Put it back'));
    expect(seen!.held, isNull);
    room(const WorldPick('course', 'whatsapp'));
    await s.see(find.text('Put it back'));
    room(const WorldPick('course', 'whatsapp'));
    await s.see(find.text('Sell on WhatsApp'));
    await s.tap(find.byTooltip('Back'));
    // Still in your hands when you come back.
    await s.tap('Put it back');
    await s.see(find.text('Search all courses'));

    await s.tap(find.byTooltip('All floors'));
    expect(seen!.place, 'campus');
    room(const WorldPick('place', 'hallway'));
    await s.see(find.text('Go to the classroom'));
    expect(seen!.place, 'hallway');
    room(const WorldSwipe(1));
    await s.see(find.text('See the whole week'));
    await s.tap('Entrance');
    await s.tap('Go to the classroom');
    await s.see(find.text('Your seat'));
    room(const WorldShown());
    await s.shot('y2-classroom');

    // When the picture fails, the ordinary screens are one tap away.
    room(const WorldFailed('no 3D'));
    await s.tap('Go to the ordinary screen');
    await s.see(find.text('Walk into the classroom'));
    expect(find.byType(Btn), findsWidgets);
  });
}
