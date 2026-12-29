import 'package:cs_api/cs_api.dart';
import 'package:cs_design/cs_design.dart';

import 'words.dart';

/// One class on a timetable.
class ClassCard extends StatelessWidget {
  const ClassCard(this.item, {super.key});
  final ClassTime item;

  @override
  Widget build(BuildContext context) {
    final now = DateTime.now();
    final on = !now.isBefore(item.startsAt) && now.isBefore(item.endsAt);
    final detail = [item.group, item.topic].nonNulls.where((s) => s.isNotEmpty).join(' · ');
    return MergeSemantics(
      child: Panel(
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(clock(item.startsAt), style: context.text.titleMedium),
                Text(clock(item.endsAt), style: context.quiet),
              ],
            ),
            const SizedBox(width: 20),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(item.title, style: context.text.titleMedium),
                  if (detail.isNotEmpty) Text(detail, style: context.quiet),
                ],
              ),
            ),
            if (on) Text('On now', style: context.text.labelLarge!.copyWith(color: context.tones.yes)),
          ],
        ),
      ),
    );
  }
}
