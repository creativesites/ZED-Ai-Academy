import 'package:cs_api/cs_api.dart';
import 'package:cs_design/cs_design.dart';
import 'package:cs_live/cs_live.dart';
import 'package:flutter_test/flutter_test.dart';

Seat seat(String name, {bool hand = false}) => Seat(id: name, name: name, avatarUrl: null, here: true, hand: hand, table: null);

void main() {
  test('short names tell people apart', () {
    expect(shortNames([seat('Chipo Banda'), seat('Chipo Phiri'), seat('Paul Mumba'), seat('Mary')]).values, ['Chipo B', 'Chipo P', 'Paul', 'Mary']);
    expect(initials('Natasha Zimba'), 'NZ');
    expect(initials(''), '?');
  });

  for (final (width, scale) in [(320.0, 1.0), (320.0, 2.0), (760.0, 1.0)]) {
    testWidgets('a class of 40 fits $width wide at ${scale}x', (t) async {
      t.view.physicalSize = Size(width, 900);
      t.view.devicePixelRatio = 1;
      t.platformDispatcher.textScaleFactorTestValue = scale;
      addTearDown(t.view.reset);
      addTearDown(t.platformDispatcher.clearAllTestValues);
      await t.pumpWidget(
        MaterialApp(
          theme: csTheme(Brightness.dark),
          home: Scaffold(
            body: SingleChildScrollView(
              child: ClassSeats(
                seats: [for (var i = 0; i < 40; i++) seat('Mwansakombe$i Banda', hand: i == 3)],
                meId: 'Mwansakombe0 Banda',
                talking: const {'Mwansakombe1 Banda'},
              ),
            ),
          ),
        ),
      );
      expect(find.byType(Face), findsNWidgets(40));
      expect(find.text('You'), findsOneWidget);
      expect(find.bySemanticsLabel(RegExp('Mwansakombe3 Banda, hand up')), findsOneWidget);
    });
  }

  testWidgets('slides hold the longest words they may have', (t) async {
    for (final s in [
      Slide(title: 'W' * 120, lines: List.filled(8, 'long words ' * 18)),
      const Slide(title: '', lines: ['Only a point']),
      Slide(title: 'A long title on its own ' * 5, lines: const []),
    ]) {
      await t.pumpWidget(
        MaterialApp(
          theme: csTheme(Brightness.light),
          home: Center(child: AspectRatio(aspectRatio: 1.6, child: SlidePaper(s))),
        ),
      );
      expect(t.takeException(), isNull);
    }
    await t.pumpWidget(
      MaterialApp(
        theme: csTheme(Brightness.light),
        home: Center(
          child: AspectRatio(
            aspectRatio: 1.6,
            child: TallyPaper(question: 'Q' * 200, options: List.filled(6, 'x' * 60), tally: const [0, 0, 0, 0, 0, 0]),
          ),
        ),
      ),
    );
    expect(t.takeException(), isNull);
  });
}
