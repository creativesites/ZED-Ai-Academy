import 'package:cs_api/cs_api.dart';
import 'package:cs_design/cs_design.dart';
import 'package:go_router/go_router.dart';

import 'course.dart';
import 'lesson.dart';
import 'library.dart';
import 'live_class.dart';
import 'payment.dart';
import 'quiz.dart';
import 'recap.dart';
import 'timetable.dart';
import 'you.dart';

GoRouter studentRouter() => GoRouter(
  initialLocation: '/library',
  errorBuilder: (context, _) => Scaffold(
    body: Empty('There’s nothing here', action: Btn('Go to your courses', onTap: () => context.go('/library'))),
  ),
  routes: [
    StatefulShellRoute.indexedStack(
      builder: (context, state, shell) => Shell(
        name: 'CS Learn',
        places: const [
          Place('Library', Icons.auto_stories_outlined),
          Place('Timetable', Icons.calendar_today_outlined),
          Place('You', Icons.person_outline_rounded),
        ],
        current: shell.currentIndex,
        onGo: (i) => shell.goBranch(i, initialLocation: i == shell.currentIndex),
        child: shell,
      ),
      branches: [
        StatefulShellBranch(
          routes: [GoRoute(path: '/library', builder: (_, _) => const LibraryPage())],
        ),
        StatefulShellBranch(
          routes: [GoRoute(path: '/timetable', builder: (_, _) => const TimetablePage())],
        ),
        StatefulShellBranch(
          routes: [GoRoute(path: '/you', builder: (_, _) => const YouPage())],
        ),
      ],
    ),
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

/// The same lesson on the website, for the parts this app can't show yet.
String lessonOnWeb(CourseCard course, String lessonId) => 'https://learn.creativesites.site/courses/${course.slug}/learn?lesson=$lessonId';
