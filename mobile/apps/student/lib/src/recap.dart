import 'package:cs_api/cs_api.dart';
import 'package:cs_data/cs_data.dart';
import 'package:cs_design/cs_design.dart';
import 'package:cs_frame/cs_frame.dart';
import 'package:go_router/go_router.dart';
import 'package:cs_live/cs_live.dart';

import 'live_class.dart';

/// What the class did, for someone who was there or missed it. Saved on the phone like a lesson.
class RecapPage extends StatelessWidget {
  const RecapPage(this.classKey, {super.key});
  final String classKey;

  @override
  Widget build(BuildContext context) => SubPage(
    back: '/timetable',
    child: DocView(
      doc: Docs.recap(classKey),
      builder: (context, r, _) {
        Widget head(String text) => Padding(
          padding: const EdgeInsets.only(top: 28, bottom: 10),
          child: Semantics(header: true, child: Text(text, style: context.text.titleLarge)),
        );
        final mine = r.questions.where((q) => q.mine).toList(), others = r.questions.where((q) => !q.mine).toList();
        return Column720(
          max: 600,
          children: [
            Semantics(header: true, child: Text(r.time.topic ?? r.time.title, style: context.text.headlineMedium)),
            const SizedBox(height: 4),
            Text([r.time.title, day(r.startedAt), if (r.teacher != null) 'with ${r.teacher}'].join(', '), style: context.quiet),
            const SizedBox(height: 6),
            Text(switch (r.status) {
              RegisterMarkStatus.here => 'You were there.',
              RegisterMarkStatus.late => 'You came in late.',
              _ => 'You missed this one. Here’s what the class did.',
            }, style: context.quiet),
            if (r.board.isNotEmpty) ...[head('On the board'), for (final b in r.board) BoardLine(b)],
            if (r.notes.isNotEmpty) ...[head('My notes'), Text(r.notes, style: context.text.bodyLarge)],
            head('What you did together'),
            ClassLog(r.log, mine: r.mine),
            if (mine.isNotEmpty) ...[head('Your questions'), for (final q in mine) _Question(q)],
            if (others.isNotEmpty) ...[head('Other questions'), for (final q in others) _Question(q)],
            const SizedBox(height: 20),
            Btn('Practise with your tutor', icon: Icons.mic_none_rounded, wide: true, onTap: () => context.push('/tutor')),
          ],
        );
      },
    ),
  );
}

class _Question extends StatelessWidget {
  const _Question(this.q);
  final LiveQuestion q;
  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.only(bottom: 10),
    child: Panel(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Text(q.text, style: context.text.titleMedium),
          const SizedBox(height: 4),
          Text(q.answer ?? (q.answered ? 'Answered in class.' : 'Your teacher has this one.'), style: context.quiet),
        ],
      ),
    ),
  );
}
