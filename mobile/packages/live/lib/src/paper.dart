import 'package:cs_api/cs_api.dart';
import 'package:cs_design/cs_design.dart';

/// Slides are drawn from their words, not sent as pictures. They stay sharp at every size and arrive on a weak connection.
/// Always laid out at the same size and then scaled, so the teacher sees exactly what students see.
class Paper extends StatelessWidget {
  const Paper({required this.child, required this.label, super.key});
  final Widget child;

  /// The whole slide, for people who listen to the screen.
  final String label;

  static const size = Size(640, 400);
  static const _back = Color(0xFFFCFAF5), _ink = Color(0xFF1D1F22), _sub = Color(0xFF55524B), _bar = Color(0xFFB59472);

  @override
  Widget build(BuildContext context) => Semantics(
    label: label,
    excludeSemantics: true,
    child: ColoredBox(
      color: _back,
      child: FittedBox(
        child: MediaQuery.withNoTextScaling(
          child: SizedBox.fromSize(
            size: size,
            child: Padding(padding: const EdgeInsets.fromLTRB(46, 40, 46, 34), child: child),
          ),
        ),
      ),
    ),
  );
}

TextStyle _type(BuildContext context, double size, [Color colour = Paper._ink, FontWeight weight = FontWeight.w600]) =>
    context.text.titleLarge!.copyWith(fontSize: size, color: colour, height: 1.18, letterSpacing: -size / 70, fontWeight: weight);

class SlidePaper extends StatelessWidget {
  const SlidePaper(this.slide, {super.key});
  final Slide slide;

  @override
  Widget build(BuildContext context) {
    final lines = slide.lines.where((l) => l.isNotEmpty).toList(), alone = lines.isEmpty;
    final words = lines.fold(0, (n, l) => n + l.length), size = words > 420 || lines.length > 6 ? 21.0 : (words > 220 || lines.length > 4 ? 25.0 : 30.0);
    return Paper(
      label: [slide.title, ...lines].join('. '),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisAlignment: alone ? MainAxisAlignment.center : MainAxisAlignment.start,
        children: [
          if (slide.title.isNotEmpty) Text(slide.title, maxLines: alone ? 4 : 2, overflow: TextOverflow.ellipsis, style: _type(context, alone ? 54 : 42)),
          if (!alone) SizedBox(height: slide.title.isEmpty ? 0 : 22),
          if (!alone)
            Expanded(
              child: FittedBox(
                fit: BoxFit.scaleDown,
                alignment: Alignment.topLeft,
                child: SizedBox(
                  width: Paper.size.width - 92,
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      for (final l in lines)
                        Padding(
                          padding: const EdgeInsets.only(bottom: 13),
                          child: Row(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Padding(
                                padding: EdgeInsets.only(top: size * .5, right: 16),
                                child: const SizedBox(width: 14, height: 3, child: ColoredBox(color: Paper._bar)),
                              ),
                              Expanded(child: Text(l, style: _type(context, size, Paper._ink, FontWeight.w400))),
                            ],
                          ),
                        ),
                    ],
                  ),
                ),
              ),
            ),
        ],
      ),
    );
  }
}

/// A few large words, with a small line above that says what they are.
class WordsPaper extends StatelessWidget {
  const WordsPaper(this.above, this.words, {this.below, super.key});
  final String above, words;
  final String? below;

  @override
  Widget build(BuildContext context) => Paper(
    label: [above, words, ?below].join('. '),
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      mainAxisAlignment: MainAxisAlignment.center,
      children: [
        Text(above, style: _type(context, 24, Paper._sub, FontWeight.w500)),
        const SizedBox(height: 12),
        Flexible(
          child: Text(words, maxLines: 5, overflow: TextOverflow.ellipsis, style: _type(context, words.length > 90 ? 34 : 46)),
        ),
        if (below != null) ...[const SizedBox(height: 14), Text(below!, style: _type(context, 24, Paper._sub, FontWeight.w400))],
      ],
    ),
  );
}

/// How the class voted.
class TallyPaper extends StatelessWidget {
  const TallyPaper({required this.question, required this.options, required this.tally, super.key});
  final String question;
  final List<String> options;
  final List<int> tally;

  @override
  Widget build(BuildContext context) {
    final all = tally.fold(0, (a, b) => a + b);
    return Paper(
      label: '$question. ${[for (final (i, o) in options.indexed) '$o, ${tally[i]}'].join('. ')}',
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(question, maxLines: 2, overflow: TextOverflow.ellipsis, style: _type(context, 34)),
          const SizedBox(height: 18),
          Expanded(
            child: Column(
              mainAxisAlignment: MainAxisAlignment.spaceEvenly,
              children: [
                for (final (i, o) in options.indexed)
                  Row(
                    children: [
                      SizedBox(
                        width: 200,
                        child: Text(o, maxLines: 1, overflow: TextOverflow.ellipsis, style: _type(context, 25, Paper._ink, FontWeight.w500)),
                      ),
                      Expanded(
                        child: Align(
                          alignment: Alignment.centerLeft,
                          child: TweenAnimationBuilder<double>(
                            tween: Tween(begin: 0, end: all == 0 ? 0 : tally[i] / all),
                            duration: context.move * 3,
                            curve: Curves.easeOutCubic,
                            builder: (_, v, _) => FractionallySizedBox(
                              widthFactor: v.clamp(.012, 1),
                              child: Container(
                                height: 24,
                                decoration: BoxDecoration(color: Paper._bar, borderRadius: BorderRadius.circular(6)),
                              ),
                            ),
                          ),
                        ),
                      ),
                      SizedBox(
                        width: 56,
                        child: Text('${tally[i]}', textAlign: TextAlign.end, style: _type(context, 25)),
                      ),
                    ],
                  ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
