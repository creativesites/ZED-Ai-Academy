import 'package:cs_api/cs_api.dart';
import 'package:cs_data/cs_data.dart';
import 'package:cs_design/cs_design.dart';
import 'package:cs_frame/cs_frame.dart';
import 'package:go_router/go_router.dart';

import 'course.dart';
import 'homework.dart';
import 'lesson.dart';
import 'library.dart';
import 'live_class.dart';
import 'payment.dart';
import 'quiz.dart';
import 'recap.dart';
import 'timetable.dart';
import 'tutor.dart';
import 'world.dart';
import 'you.dart';

GoRouter studentRouter() => GoRouter(
  initialLocation: '/library',
  errorBuilder: (context, _) => Scaffold(
    body: Empty('There’s nothing here', action: Btn('Go to your courses', onTap: () => context.go('/library'))),
  ),
  routes: [
    StatefulShellRoute.indexedStack(
      builder: (context, state, shell) => _Frame(shell),
      branches: [
        StatefulShellBranch(
          routes: [
            GoRoute(
              path: '/library',
              builder: (_, s) => LibraryPage(part: s.uri.queryParameters['part']),
            ),
          ],
        ),
        StatefulShellBranch(
          routes: [GoRoute(path: '/timetable', builder: (_, _) => const TimetablePage())],
        ),
        StatefulShellBranch(
          routes: [GoRoute(path: '/homework', builder: (_, _) => const HomeworkListPage())],
        ),
        StatefulShellBranch(
          routes: [
            GoRoute(
              path: '/messages',
              builder: (context, _) => RoomsView(onOpen: (r) => context.push('/messages/${r.id}')),
            ),
          ],
        ),
        StatefulShellBranch(
          routes: [GoRoute(path: '/you', builder: (_, _) => const YouPage())],
        ),
      ],
    ),
    GoRoute(
      path: '/tutor',
      builder: (_, _) => const TutorPage(),
      routes: [
        GoRoute(
          path: 'session',
          builder: (_, s) => TutorSessionPage(TutorStartAt.from(s.uri.queryParameters), key: ValueKey('${s.uri}')),
        ),
        GoRoute(path: 'report/:id', builder: (_, s) => TutorReportPage(s.pathParameters['id']!)),
      ],
    ),
    GoRoute(
      path: '/world/:place',
      builder: (_, s) => WorldPage(WorldPlace.values.asNameMap()[s.pathParameters['place']] ?? WorldPlace.campus, key: ValueKey(s.pathParameters['place'])),
    ),
    GoRoute(
      path: '/messages/:id',
      builder: (_, s) => RoomPage(s.pathParameters['id']!, key: ValueKey(s.pathParameters['id'])),
    ),
    GoRoute(path: '/homework/:id', builder: (_, s) => HomeworkDetailPage(s.pathParameters['id']!)),
    GoRoute(
      path: '/class/:key',
      builder: (_, s) => LiveClassPage(
        key: ValueKey(s.pathParameters['key']),
        classKey: s.pathParameters['key']!,
        title: s.uri.queryParameters['title'] ?? 'Class',
        academyId: s.uri.queryParameters['academy'] ?? '',
        path: '${s.uri}',
      ),
      routes: [GoRoute(path: 'recap', builder: (_, s) => RecapPage(s.pathParameters['key']!))],
    ),
    GoRoute(
      path: '/course/:course',
      builder: (_, s) => CoursePage(s.pathParameters['course']!),
      routes: [
        GoRoute(path: 'pay', builder: (_, s) => PaymentPage(s.pathParameters['course']!)),
        GoRoute(
          path: 'lesson/:lesson',
          builder: (_, s) => LessonPage(courseId: s.pathParameters['course']!, lessonId: s.pathParameters['lesson']!),
        ),
        GoRoute(
          path: 'lesson/:lesson/quiz',
          builder: (_, s) => QuizPage(courseId: s.pathParameters['course']!, lessonId: s.pathParameters['lesson']!),
        ),
      ],
    ),
  ],
);

class _Frame extends StatefulWidget {
  const _Frame(this.shell);
  final StatefulNavigationShell shell;
  @override
  State<_Frame> createState() => _FrameState();
}

class _FrameState extends State<_Frame> {
  Stream<HomeworkList?>? _homework;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_homework != null) return;
    _homework = context.library.watch(Docs.homework);
    // So the number is right before anyone looks there.
    context.library.refresh(Docs.homework).ignore();
  }

  @override
  Widget build(BuildContext context) => UnreadCount(
    builder: (context, unread) => StreamBuilder(
      stream: _homework,
      builder: (context, s) => Shell(
        name: 'CS Learn',
        places: [
          const Place('Library', Icons.auto_stories_outlined),
          const Place('Timetable', Icons.calendar_today_outlined),
          Place('Homework', Icons.edit_note_rounded, count: s.data?.homework.where(isToDo).length ?? 0),
          Place('Messages', Icons.chat_bubble_outline_rounded, count: unread),
          const Place('You', Icons.person_outline_rounded),
        ],
        current: widget.shell.currentIndex,
        onGo: (i) => widget.shell.goBranch(i, initialLocation: i == widget.shell.currentIndex),
        child: widget.shell,
      ),
    ),
  );
}

/// The same lesson on the website, for the parts this app can't show yet.
String lessonOnWeb(CourseCard course, String lessonId) => 'https://learn.creativesites.site/courses/${course.slug}/learn?lesson=$lessonId';
