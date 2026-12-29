import 'package:cs_api/cs_api.dart';
import 'package:cs_design/cs_design.dart';
import 'package:cs_lessons/cs_lessons.dart' show openLink;

import 'files.dart';
import 'words.dart';

/// What good work looks like. Students and teachers see the same.
class CriteriaPanel extends StatelessWidget {
  const CriteriaPanel(this.criteria, {super.key});
  final List<Criterion> criteria;

  @override
  Widget build(BuildContext context) => Panel(
    padding: const EdgeInsets.fromLTRB(18, 18, 18, 8),
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Text('How it’s marked', style: context.text.titleMedium),
        const SizedBox(height: 8),
        for (final c in criteria)
          MergeSemantics(
            child: DecoratedBox(
              decoration: BoxDecoration(
                border: Border(top: BorderSide(color: context.tones.line)),
              ),
              child: Padding(
                padding: const EdgeInsets.symmetric(vertical: 11),
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(c.title, style: context.text.labelLarge),
                          if (c.note?.isNotEmpty ?? false) Text(c.note!, style: context.quiet),
                        ],
                      ),
                    ),
                    if (c.points > 0) ...[const SizedBox(width: 12), Text(count(c.points, 'point'), style: context.quiet)],
                  ],
                ),
              ),
            ),
          ),
      ],
    ),
  );
}

/// The words, link and file someone sent.
class AnswerBody extends StatelessWidget {
  const AnswerBody(this.answer, {super.key});
  final Answer answer;

  @override
  Widget build(BuildContext context) => Column(
    crossAxisAlignment: CrossAxisAlignment.stretch,
    spacing: 10,
    children: [
      if (answer.text?.isNotEmpty ?? false) Panel(child: SelectableText(answer.text!, style: context.text.bodyLarge)),
      if (answer.link != null) LinkTile(answer.link!),
      if (answer.file != null) SentFile(answer.file!),
    ],
  );
}

class LinkTile extends StatelessWidget {
  const LinkTile(this.link, {this.title, this.note, this.trailing, super.key});
  final String link;
  final String? title, note;
  final Widget? trailing;

  @override
  Widget build(BuildContext context) => Panel(
    padding: const EdgeInsets.all(14),
    onTap: () => openLink(context, link),
    child: Row(
      children: [
        const FileBadge(Icons.link_rounded),
        const SizedBox(width: 14),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(title ?? link, style: context.text.labelLarge, maxLines: 2, overflow: TextOverflow.ellipsis),
              if (title != null)
                Text([?note, Uri.tryParse(link)?.host ?? 'Link'].join(' · '), style: context.text.bodySmall!.copyWith(color: context.tones.sub)),
            ],
          ),
        ),
        ?trailing,
      ],
    ),
  );
}
