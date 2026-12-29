import 'package:cs_api/cs_api.dart';
import 'package:cs_data/cs_data.dart';
import 'package:cs_design/cs_design.dart';
import 'package:cs_frame/cs_frame.dart';
import 'package:go_router/go_router.dart';

import 'router.dart';

class HomeworkPageView extends StatelessWidget {
  const HomeworkPageView({super.key});

  @override
  Widget build(BuildContext context) => SubPage(
    back: '/teaching',
    bottom: Btn('Set homework', wide: true, onTap: () => context.push('/homework/new')),
    child: DocView(
      key: ValueKey(context.academy.id),
      doc: Docs.academyHomework(context.academy.id),
      builder: (context, list, _) {
        final marking = list.homework.where((h) => h.toMarkCount > 0), rest = list.homework.where((h) => h.toMarkCount == 0);
        return Column720(
          children: [
            Semantics(header: true, child: Text('Homework', style: context.text.headlineMedium)),
            const SizedBox(height: 20),
            if (list.homework.isEmpty) const Empty('No homework yet', body: 'Set some, and it shows on your students’ phones.'),
            for (final (title, rows) in [('To mark', marking), (marking.isEmpty ? '' : 'Everything else', rest)])
              if (rows.isNotEmpty) ...[
                if (title.isNotEmpty)
                  Padding(
                    padding: const EdgeInsets.fromLTRB(4, 0, 4, 8),
                    child: Semantics(header: true, child: Text(title, style: context.text.titleMedium)),
                  ),
                for (final h in rows) Padding(padding: const EdgeInsets.only(bottom: 10), child: _Card(h)),
                const SizedBox(height: 14),
              ],
          ],
        );
      },
    ),
  );
}

class _Card extends StatelessWidget {
  const _Card(this.h);
  final HomeworkRow h;

  @override
  Widget build(BuildContext context) => Panel(
    onTap: () => context.push('/homework/${h.id}'),
    child: MergeSemantics(
      child: Row(
        children: [
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(h.title, style: context.text.titleMedium),
                const SizedBox(height: 2),
                Text([h.group ?? 'Everyone', if (h.shared) due(h.dueAt) else 'Only staff can see it'].join(' · '), style: context.quiet),
                const SizedBox(height: 2),
                if (h.shared)
                  Text(
                    '${h.sentCount} of ${h.studentCount} sent${h.toMarkCount > 0 ? ', ${h.toMarkCount} to mark' : ''}',
                    style: context.quiet.copyWith(color: h.toMarkCount > 0 ? context.tones.ink : null),
                  ),
              ],
            ),
          ),
          Icon(Icons.chevron_right_rounded, color: context.tones.sub),
        ],
      ),
    ),
  );
}
