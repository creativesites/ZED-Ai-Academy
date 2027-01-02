import 'package:cs_api/cs_api.dart';
import 'package:cs_design/cs_design.dart';

import 'words.dart';

/// One class on a timetable.
class ClassCard extends StatelessWidget {
  const ClassCard(this.item, {this.onTap, this.action, super.key});
  final ClassTime item;
  final VoidCallback? onTap;

  /// What can be done about this class now.
  final Widget? action;

  @override
  Widget build(BuildContext context) {
    final now = DateTime.now();
    final on = item.state == ClassTimeState.on;
    final soon = item.state == ClassTimeState.planned && item.startsAt.difference(now).inMinutes < 30;
    final detail = [item.group, item.topic].nonNulls.where((s) => s.isNotEmpty).join(' · ');
    return Panel(
      onTap: onTap,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          MergeSemantics(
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
                if (on)
                  Text('On now', style: context.text.labelLarge!.copyWith(color: context.tones.yes))
                else if (soon)
                  Text(now.isAfter(item.startsAt) ? 'Due now' : 'Soon', style: context.quiet),
              ],
            ),
          ),
          if (action != null) ...[const SizedBox(height: 14), action!],
        ],
      ),
    );
  }
}
