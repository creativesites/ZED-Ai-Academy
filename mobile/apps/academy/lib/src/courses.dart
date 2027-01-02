import 'package:cs_api/cs_api.dart';
import 'package:cs_data/cs_data.dart';
import 'package:cs_design/cs_design.dart';
import 'package:cs_frame/cs_frame.dart';
import 'package:go_router/go_router.dart';

import 'router.dart';
import 'studio.dart';

class CoursesPage extends StatelessWidget {
  const CoursesPage({super.key});

  @override
  Widget build(BuildContext context) => SubPage(
    back: '/teaching',
    child: DocView(
      key: ValueKey(context.academy.id),
      doc: Docs.academyCourses(context.academy.id),
      builder: (context, list, _) => Column720(
        children: [
          Semantics(header: true, child: Text('Courses', style: context.text.headlineMedium)),
          const SizedBox(height: 20),
          if (list.courses.isEmpty) const Empty('No courses yet', body: 'Start one and add lessons as you go.'),
          for (final c in list.courses)
            Padding(
              padding: const EdgeInsets.only(bottom: 10),
              child: Panel(
                onTap: () => context.push('/courses/${c.id}'),
                child: MergeSemantics(
                  child: Row(
                    children: [
                      SizedBox(
                        width: 58,
                        child: BookCover(id: c.id, title: c.title),
                      ),
                      const SizedBox(width: 16),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(c.title, style: context.text.titleMedium),
                            const SizedBox(height: 2),
                            Text(
                              [
                                switch (c.status) {
                                  AcademyCourseStatus.draft => 'Not published',
                                  AcademyCourseStatus.archived => 'Archived',
                                  _ => priceOf(c.price),
                                },
                                count(c.lessonCount, 'lesson'),
                                count(c.studentCount, 'student'),
                              ].join(' · '),
                              style: context.quiet,
                            ),
                            if (c.waitingCount > 0 && context.handlesMoney)
                              Text('${c.waitingCount} waiting to pay', style: context.quiet.copyWith(color: context.tones.ink)),
                          ],
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ),
          const SizedBox(height: 10),
          Btn('New course', icon: Icons.add_rounded, wide: true, onTap: () => newCourse(context)),
        ],
      ),
    ),
  );
}
