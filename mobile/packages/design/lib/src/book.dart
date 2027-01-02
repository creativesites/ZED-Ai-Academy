import 'dart:math' as math;

import 'package:material_ui/material_ui.dart';

/// A course is a book. The cover is drawn from the course's id, so it is the same everywhere and needs no download.
class BookCover extends StatelessWidget {
  const BookCover({required this.id, required this.title, this.band, super.key});

  final String id, title;

  /// Words on the paper band around a book that isn't open yet, like "K250".
  final String? band;

  static const _colours = [
    Color(0xFF5D6157), Color(0xFF7B5B4A), Color(0xFF4C5560), Color(0xFF3F5254), //
    Color(0xFF6A5A63), Color(0xFF775A55), Color(0xFF59634F), Color(0xFF6F5F4D), Color(0xFF4F5A66),
  ];

  /// The same for every run and every device, unlike `hashCode`.
  /// Neighbouring ids must land far apart, so the bits are stirred at the end.
  static int _hash(String s) {
    var h = s.codeUnits.fold(7, (h, c) => (h * 31 + c) & 0x3fffffff);
    for (final by in const [13, 7, 17]) {
      h = ((h ^ (h >> by)) * 0x2545f) & 0x3fffffff;
    }
    return h ^ (h >> 11);
  }

  static Color colourOf(String id) => _colours[_hash(id) % _colours.length];

  /// Which of the seven drawings is on the cover. The 3D library draws the same one.
  static int patternOf(String id) => _hash(id) ~/ 9 % _patterns.length;

  @override
  Widget build(BuildContext context) => AspectRatio(
    aspectRatio: 46 / 64,
    child: Semantics(
      label: 'Book: $title${band == null ? '' : ', $band'}',
      image: true,
      excludeSemantics: true,
      child: LayoutBuilder(
        builder: (context, box) {
          final u = box.maxWidth / 460;
          return DecoratedBox(
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(16 * u),
              boxShadow: [BoxShadow(color: const Color(0x55000000), blurRadius: 60 * u, offset: Offset(0, 26 * u), spreadRadius: -14 * u)],
            ),
            child: ClipRRect(
              borderRadius: BorderRadius.horizontal(left: Radius.circular(10 * u), right: Radius.circular(16 * u)),
              child: CustomPaint(
                painter: _Cover(colourOf(id), patternOf(id)),
                child: Stack(
                  children: [
                    Positioned(
                      left: 40 * u,
                      right: 30 * u,
                      top: 42 * u,
                      height: 176 * u, //
                      child: Text(
                        title,
                        maxLines: 3,
                        overflow: TextOverflow.ellipsis,
                        textScaler: TextScaler.noScaling,
                        style: TextStyle(
                          fontFamily: 'packages/cs_design/Geist',
                          color: const Color(0xFFEFE9DD),
                          fontSize: (title.length > 34 ? 42 : 52) * u,
                          height: 1.1,
                          fontWeight: FontWeight.w600,
                          letterSpacing: -1.4 * u,
                        ),
                      ),
                    ),
                    if (band != null)
                      Positioned(
                        left: 0,
                        right: 0,
                        bottom: 120 * u,
                        height: 84 * u, //
                        child: ColoredBox(
                          color: const Color(0xFFEFE9DD),
                          child: Padding(
                            padding: EdgeInsets.symmetric(horizontal: 34 * u),
                            child: Align(
                              alignment: Alignment.centerLeft,
                              child: FittedBox(
                                child: Text(
                                  band!,
                                  textScaler: TextScaler.noScaling,
                                  style: TextStyle(
                                    fontFamily: 'packages/cs_design/Geist',
                                    color: const Color(0xFF1D1F22),
                                    fontSize: 38 * u,
                                    fontWeight: FontWeight.w500,
                                  ),
                                ),
                              ),
                            ),
                          ),
                        ),
                      ),
                  ],
                ),
              ),
            ),
          );
        },
      ),
    ),
  );
}

typedef _Pattern = void Function(Canvas c, Paint Function(double alpha, [double stroke]) ink);
void _rect(Canvas c, Paint p, double x, double y, double w, double h) => c.drawRect(Rect.fromLTWH(x, y, w, h), p);

/// Drawn on a 460 by 640 sheet, below the title.
final List<_Pattern> _patterns = [
  // Bars
  (c, ink) {
    for (var j = 0; j < 7; j++) {
      final h = 60.0 + j * 42;
      _rect(c, ink(.16 + j * .09), 44.0 + j * 54, 640 - h, 40, h);
    }
  },
  // Steps
  (c, ink) {
    for (var j = 0; j < 5; j++) {
      _rect(c, ink(.12 + j * .1), j * 92.0, 560.0 - j * 66, 460, 640);
    }
  },
  // Waves
  (c, ink) {
    for (var j = 0; j < 9; j++) {
      final path = Path();
      for (var a = 0.0; a <= 460; a += 8) {
        final y = 300 + j * 38 + math.sin(a / 58 + j * .55) * (26 - j * 2);
        a == 0 ? path.moveTo(a, y) : path.lineTo(a, y);
      }
      c.drawPath(path, ink(.2 + j * .07, 5));
    }
  },
  // Dots
  (c, ink) {
    for (var a = 0; a < 8; a++) {
      for (var b = 0; b < 8; b++) {
        final d = math.sqrt(math.pow(a - 5.1, 2) + math.pow(b - 3.4, 2));
        c.drawCircle(Offset(52.0 + a * 51, 266.0 + b * 51), 4 + 13 * math.max(0, 1 - d / 5), ink(.18 + .75 * math.max(0, 1 - d / 4.6)));
      }
    }
  },
  // Arcs
  (c, ink) {
    for (var j = 0; j < 8; j++) {
      c.drawArc(Rect.fromCircle(center: const Offset(0, 640), radius: 70.0 + j * 48), -math.pi / 2, math.pi / 2, false, ink(.2 + j * .09, 9));
    }
  },
  // Grid
  (c, ink) {
    for (var a = 0; a < 5; a++) {
      for (var b = 0; b < 6; b++) {
        _rect(c, ink(a == 3 && b == 2 ? .85 : .1 + ((a * 7 + b * 3) % 5) * .05), 44.0 + a * 76, 262.0 + b * 62, 68, 54);
      }
    }
  },
  // Lines of text
  (c, ink) {
    const lines = [(372.0, .7), (300.0, .4), (340.0, .4), (214.0, .4), (320.0, .25), (260.0, .25)];
    for (final (j, (w, a)) in lines.indexed) {
      _rect(c, ink(a), 44, 276.0 + j * 54, w, j == 0 ? 26 : 12);
    }
  },
];

class _Cover extends CustomPainter {
  const _Cover(this.colour, this.pattern);
  final Color colour;
  final int pattern;

  @override
  void paint(Canvas canvas, Size size) {
    canvas.scale(size.width / 460);
    const sheet = Rect.fromLTWH(0, 0, 460, 640);
    canvas.drawRect(sheet, Paint()..color = colour);
    canvas.save();
    canvas.clipRect(const Rect.fromLTRB(0, 230, 460, 640));
    _patterns[pattern](
      canvas,
      (alpha, [stroke = 0]) => Paint()
        ..color = const Color(0xFFEFE9DD).withValues(alpha: alpha.clamp(0, 1))
        ..style = stroke > 0 ? PaintingStyle.stroke : PaintingStyle.fill
        ..strokeWidth = stroke,
    );
    canvas.restore();
    // The fold beside the spine.
    const spine = Rect.fromLTWH(0, 0, 34, 640);
    canvas.drawRect(
      spine,
      Paint()..shader = const LinearGradient(colors: [Color(0x3D000000), Color(0x0D000000), Color(0x00000000)], stops: [0, .7, 1]).createShader(spine),
    );
  }

  @override
  String toString() => 'Cover($colour, $pattern)';

  @override
  bool shouldRepaint(_Cover old) => old.colour != colour || old.pattern != pattern;
}
