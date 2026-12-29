import 'package:cs_api/cs_api.dart';
import 'package:cs_design/cs_design.dart';
import 'package:cs_frame/cs_frame.dart';

import 'bits.dart';
import 'paper.dart';

/// A class, part by part, as it happened. For the recap and for the teacher who is about to send it.
class ClassLog extends StatelessWidget {
  const ClassLog(this.log, {this.mine, super.key});
  final List<LogRow> log;

  /// What this student chose in each part.
  final List<int?>? mine;

  @override
  Widget build(BuildContext context) =>
      Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [for (final (i, l) in log.indexed) _part(context, l, mine?[i], i == log.length - 1)]);

  Widget _part(BuildContext context, LogRow l, int? pick, bool last) {
    final t = context.tones;
    final chose = pick == null
        ? null
        : switch (l.kind) {
            PlanStepKind.poll when pick < l.options.length => 'You chose ${l.options[pick]}.',
            PlanStepKind.task => pick == 0 ? 'You did it.' : 'You were stuck on this one.',
            PlanStepKind.close when pick < 3 => const ['You felt sure at the end.', 'You were nearly there at the end.', 'You weren’t sure yet.'][pick],
            _ => null,
          };
    final slides = l.slides.where((s) => s.title.isNotEmpty || s.lines.any((x) => x.isNotEmpty)).toList();
    return IntrinsicHeight(
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          SizedBox(
            width: 50,
            child: Padding(
              padding: const EdgeInsets.only(top: 1),
              child: Text(clock(l.at), style: context.quiet),
            ),
          ),
          Column(
            children: [
              Container(
                width: 9,
                height: 9,
                margin: const EdgeInsets.only(top: 7),
                decoration: BoxDecoration(shape: BoxShape.circle, color: l.hard ? t.tint : t.ink),
              ),
              if (!last)
                Expanded(
                  child: Container(width: 1.5, margin: const EdgeInsets.only(top: 5), color: t.line),
                ),
            ],
          ),
          const SizedBox(width: 14),
          Expanded(
            child: Padding(
              padding: EdgeInsets.only(bottom: last ? 0 : 22),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Text(l.title.isEmpty ? l.kind.label : l.title, style: context.text.titleMedium),
                  if (l.hard) Text('This was a hard part, so go over it again', style: context.quiet),
                  if (l.kind != PlanStepKind.poll && l.question.isNotEmpty) Text(l.question, style: context.quiet),
                  if (slides.isNotEmpty) ...[
                    const SizedBox(height: 10),
                    for (final s in slides)
                      Padding(
                        padding: const EdgeInsets.only(bottom: 10),
                        child: ClipRRect(
                          borderRadius: BorderRadius.circular(14),
                          child: AspectRatio(aspectRatio: 1.6, child: SlidePaper(s)),
                        ),
                      ),
                  ],
                  if (l.kind == PlanStepKind.poll) ...[
                    const SizedBox(height: 10),
                    ClipRRect(
                      borderRadius: BorderRadius.circular(14),
                      child: AspectRatio(
                        aspectRatio: 1.6,
                        child: TallyPaper(question: l.question, options: l.options, tally: l.tally),
                      ),
                    ),
                    const SizedBox(height: 8),
                  ],
                  if (chose != null) Text(chose, style: context.text.bodyMedium),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}
