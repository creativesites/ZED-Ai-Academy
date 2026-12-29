import 'package:cs_api/cs_api.dart';
import 'package:cs_data/cs_data.dart';
import 'package:cs_design/cs_design.dart';
import 'package:cs_frame/cs_frame.dart';
import 'package:go_router/go_router.dart';

import 'router.dart';

/// The way to everything a class needs.
class TeachingPage extends StatelessWidget {
  const TeachingPage({super.key});

  @override
  Widget build(BuildContext context) => DocView(
    key: ValueKey(context.academy.id),
    doc: Docs.today(context.academy.id),
    builder: (context, Today today, _) => Column720(
      padding: const EdgeInsets.fromLTRB(20, 16, 20, 32),
      children: [
        Semantics(header: true, child: Text('Teaching', style: context.text.headlineMedium)),
        const SizedBox(height: 20),
        for (final (icon, title, note, path) in [
          (Icons.calendar_today_outlined, 'Timetable', 'When each class is', '/timetable'),
          (
            Icons.edit_note_rounded,
            'Homework',
            today.toMark > 0 ? '${count(today.toMark, 'answer')} to mark' : 'Set it, and mark what comes back',
            '/homework',
          ),
          (Icons.folder_outlined, 'Files', 'Notes, worksheets and links', '/files'),
          (Icons.fact_check_outlined, 'Registers', 'Who came to each class', '/registers'),
          (Icons.auto_stories_outlined, 'Courses', 'What you have, and who is on it', '/courses'),
        ])
          Padding(
            padding: const EdgeInsets.only(bottom: 10),
            child: Panel(
              onTap: () => context.push(path),
              child: MergeSemantics(
                child: Row(
                  children: [
                    FileBadge(icon),
                    const SizedBox(width: 16),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(title, style: context.text.titleMedium),
                          Text(note, style: context.quiet),
                        ],
                      ),
                    ),
                    Icon(Icons.chevron_right_rounded, color: context.tones.sub),
                  ],
                ),
              ),
            ),
          ),
      ],
    ),
  );
}
