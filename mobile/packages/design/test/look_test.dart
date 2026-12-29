import 'package:cs_design/cs_design.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('words can be read in light and dark, whatever colour an academy picks', () {
    for (final base in [Tones.light, Tones.dark]) {
      for (final (a, b) in [
        (base.ink, base.bg),
        (base.sub, base.bg),
        (base.sub, base.panel),
        (base.onFill, base.fill),
        (base.yes, base.panel),
        (base.no, base.panel),
      ]) {
        expect(Tones.contrast(a, b), greaterThan(4.5));
      }
      for (final hex in ['#ffff00', '#000000', '#ffffff', '#1e88e5', '#7c5c3c', 'ff0000']) {
        expect(Tones.contrast(base.withTint(hex).tint, base.panel), greaterThanOrEqualTo(3.0), reason: hex);
      }
      expect(base.withTint('blue').tint, base.tint);
      expect(base.withTint(null).tint, base.tint);
    }
  });

  testWidgets('buttons are big enough to press, and say when they can\'t be', (t) async {
    await t.pumpWidget(
      MaterialApp(
        theme: csTheme(Brightness.light),
        home: Scaffold(
          body: Column(
            children: [
              Btn('A', onTap: () {}),
              const Btn('B', onTap: null),
              Btn.quiet('C', busy: true, onTap: () => fail('busy')),
            ],
          ),
        ),
      ),
    );
    final handle = t.ensureSemantics();
    await expectLater(t, meetsGuideline(androidTapTargetGuideline));
    await expectLater(t, meetsGuideline(textContrastGuideline));
    await t.tap(find.text('C'));
    handle.dispose();
  });

  testWidgets('courses made one after another don\'t look the same', (t) async {
    final looks = <String>{};
    for (var i = 1; i <= 6; i++) {
      await t.pumpWidget(
        MaterialApp(
          home: Center(
            child: SizedBox(
              width: 200,
              child: BookCover(id: 'c0000000-0000-4000-8000-00000000000$i', title: 'T'),
            ),
          ),
        ),
      );
      looks.add(t.widget<CustomPaint>(find.descendant(of: find.byType(BookCover), matching: find.byType(CustomPaint)).first).painter.toString());
    }
    expect(looks.length, greaterThanOrEqualTo(5));
  });
}
