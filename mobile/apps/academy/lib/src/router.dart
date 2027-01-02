import 'dart:async';

import 'package:cs_api/cs_api.dart';
import 'package:cs_data/cs_data.dart';
import 'package:cs_design/cs_design.dart';
import 'package:cs_frame/cs_frame.dart';
import 'package:go_router/go_router.dart';

import 'courses.dart';
import 'files.dart';
import 'homework.dart';
import 'homework_form.dart';
import 'marking.dart';
import 'more.dart';
import 'people.dart';
import 'registers.dart';
import 'lesson_editor.dart';
import 'reports.dart';
import 'rooms.dart';
import 'studio.dart';
import 'teach.dart';
import 'teaching.dart';
import 'timetable.dart';
import 'today.dart';
import 'tutor.dart';

GoRouter academyRouter() => GoRouter(
  initialLocation: '/today',
  errorBuilder: (context, _) => Scaffold(
    body: Empty('There’s nothing here', action: Btn('Go to Today', onTap: () => context.go('/today'))),
  ),
  routes: [
    ShellRoute(
      builder: (_, _, child) => AcademyGate(child: child),
      routes: [
        StatefulShellRoute.indexedStack(
          builder: (context, state, shell) => _Frame(shell),
          branches: [
            StatefulShellBranch(
              routes: [GoRoute(path: '/today', builder: (_, _) => const TodayPage())],
            ),
            StatefulShellBranch(
              routes: [GoRoute(path: '/teaching', builder: (_, _) => const TeachingPage())],
            ),
            StatefulShellBranch(
              routes: [GoRoute(path: '/messages', builder: (_, _) => const RoomsPage())],
            ),
            StatefulShellBranch(
              routes: [GoRoute(path: '/people', builder: (_, _) => const PeoplePageView())],
            ),
            StatefulShellBranch(
              routes: [GoRoute(path: '/academy', builder: (_, _) => const AcademyPage())],
            ),
          ],
        ),
        GoRoute(
          path: '/class/:key',
          builder: (_, s) => TeachPage(
            key: ValueKey(s.pathParameters['key']),
            classKey: s.pathParameters['key']!,
            title: s.uri.queryParameters['title'] ?? 'Class',
            academyId: s.uri.queryParameters['academy'] ?? '',
            path: '${s.uri}',
          ),
        ),
        GoRoute(path: '/messages/new', builder: (_, _) => const RoomFormPage()),
        GoRoute(
          path: '/messages/:id',
          builder: (context, s) => RoomPage(
            s.pathParameters['id']!,
            actions: [SquareButton(Icons.edit_outlined, 'Change this room', () => context.push('/messages/${s.pathParameters['id']}/change'))],
          ),
          routes: [
            GoRoute(
              path: 'change',
              builder: (_, s) => RoomFormPage(id: s.pathParameters['id']),
            ),
          ],
        ),
        GoRoute(
          path: '/timetable',
          builder: (_, _) => const TimetablePage(),
          routes: [
            GoRoute(path: 'new', builder: (_, _) => const EntryFormPage()),
            GoRoute(
              path: ':id',
              builder: (_, s) => EntryPageView(s.pathParameters['id']!, key: ValueKey(s.pathParameters['id'])),
              routes: [
                GoRoute(
                  path: 'change',
                  builder: (_, s) => EntryFormPage(id: s.pathParameters['id']),
                ),
              ],
            ),
          ],
        ),
        GoRoute(
          path: '/registers',
          builder: (_, _) => const RegistersPage(),
          routes: [
            GoRoute(
              path: ':id',
              builder: (_, s) => RegisterPageView(s.pathParameters['id']!, key: ValueKey(s.pathParameters['id'])),
            ),
          ],
        ),
        GoRoute(
          path: '/courses',
          builder: (_, _) => const CoursesPage(),
          routes: [
            GoRoute(
              path: ':id',
              builder: (_, s) => CourseStudioPage(s.pathParameters['id']!, key: ValueKey(s.pathParameters['id'])),
              routes: [
                GoRoute(path: 'details', builder: (_, s) => CourseDetailsPage(s.pathParameters['id']!)),
                GoRoute(
                  path: 'lessons/:lesson',
                  builder: (_, s) =>
                      LessonEditorPage(key: ValueKey(s.pathParameters['lesson']), courseId: s.pathParameters['id']!, lessonId: s.pathParameters['lesson']!),
                ),
              ],
            ),
          ],
        ),
        GoRoute(path: '/files', builder: (_, _) => const FilesPage()),
        GoRoute(
          path: '/homework',
          builder: (_, _) => const HomeworkPageView(),
          routes: [
            GoRoute(path: 'new', builder: (_, _) => const HomeworkFormPage()),
            GoRoute(
              path: ':id',
              builder: (_, s) => MarkingListPage(s.pathParameters['id']!),
              routes: [
                GoRoute(
                  path: 'change',
                  builder: (_, s) => HomeworkFormPage(id: s.pathParameters['id']),
                ),
                GoRoute(
                  path: 'answer/:answer',
                  builder: (_, s) =>
                      MarkPage(key: ValueKey(s.pathParameters['answer']), homeworkId: s.pathParameters['id']!, answerId: s.pathParameters['answer']!),
                ),
              ],
            ),
          ],
        ),
        GoRoute(path: '/person/:id', builder: (_, s) => PersonPage(s.pathParameters['id']!)),
        GoRoute(path: '/reports', builder: (_, _) => const ReportsPage()),
        GoRoute(path: '/tutor', builder: (_, _) => const TutorOverviewPage()),
        GoRoute(path: '/payment-accounts', builder: (_, _) => const AccountsPage()),
      ],
    ),
  ],
);

/// The academy being looked after, and what this person may do in it.
class CurrentAcademy extends InheritedWidget {
  const CurrentAcademy({required this.membership, required this.all, required this.choose, required super.child, super.key});
  final Membership membership;
  final List<Membership> all;
  final ValueChanged<String> choose;

  static CurrentAcademy of(BuildContext context) => context.dependOnInheritedWidgetOfExactType<CurrentAcademy>()!;
  @override
  bool updateShouldNotify(CurrentAcademy old) =>
      old.membership.academy.id != membership.academy.id || old.membership.role != membership.role || old.all.length != all.length;
}

extension InAcademy on BuildContext {
  AcademyRef get academy => CurrentAcademy.of(this).membership.academy;
  bool get handlesMoney => CurrentAcademy.of(this).membership.role.handlesMoney;
}

/// Lets in people who work at an academy, and remembers which one they looked at last.
class AcademyGate extends StatefulWidget {
  const AcademyGate({required this.child, super.key});
  final Widget child;
  @override
  State<AcademyGate> createState() => _AcademyGateState();
}

class _AcademyGateState extends State<AcademyGate> {
  static final _last = Doc<String?>('last-academy', (j) => j['id'] as String?, (_) => throw UnsupportedError('Only kept here'));
  String? _chosen;
  bool _ready = false;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_ready) return;
    context.library.read(_last).then((id) {
      if (mounted) {
        setState(() {
          _chosen ??= id;
          _ready = true;
        });
      }
    });
  }

  void _choose(String id) {
    setState(() => _chosen = id);
    unawaited(context.library.save(_last, {'id': id}));
  }

  @override
  // Not a Scaffold: messages would then cover the menu at the bottom.
  Widget build(BuildContext context) => Material(
    color: context.tones.bg,
    child: !_ready
        ? null
        : DocView(
            doc: Docs.me,
            pull: false,
            builder: (context, me, refresh) {
              final staff = me.memberships.where((m) => m.role.isStaff).toList();
              if (staff.isEmpty) {
                return Empty(
                  'You’re not in an academy yet',
                  body:
                      'This app is for people who run an academy or teach in one. Ask the owner to add ${me.email ?? 'you'}. For your own courses, use CS Learn.',
                  action: Column(
                    mainAxisSize: MainAxisSize.min,
                    spacing: 8,
                    children: [
                      Btn('Check again', onTap: refresh),
                      Btn.quiet('Sign out', onTap: () => signOut(context)),
                    ],
                  ),
                );
              }
              final here = staff.where((m) => m.academy.id == _chosen).firstOrNull ?? staff.first;
              return CurrentAcademy(
                membership: here,
                all: staff,
                choose: _choose,
                child: InColourOf(here.academy.tint, child: widget.child),
              );
            },
          ),
  );
}

class _Frame extends StatefulWidget {
  const _Frame(this.shell);
  final StatefulNavigationShell shell;
  @override
  State<_Frame> createState() => _FrameState();
}

class _FrameState extends State<_Frame> {
  Stream<Today?>? _today;
  String? _for;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    final id = context.academy.id;
    if (id == _for) return;
    _for = id;
    _today = context.library.watch(Docs.today(id));
  }

  @override
  Widget build(BuildContext context) => UnreadCount(
    academy: context.academy.id,
    builder: (context, unread) => StreamBuilder(
      stream: _today,
      builder: (context, s) => Shell(
        name: context.academy.name,
        places: [
          Place('Today', Icons.wb_sunny_outlined, count: (s.data?.payments.length ?? 0) + (s.data?.toFinish.length ?? 0) + (s.data?.toMark ?? 0)),
          const Place('Teaching', Icons.school_outlined),
          Place('Messages', Icons.chat_bubble_outline_rounded, count: unread),
          const Place('People', Icons.people_outline_rounded),
          const Place('Academy', Icons.storefront_outlined),
        ],
        current: widget.shell.currentIndex,
        onGo: (i) => widget.shell.goBranch(i, initialLocation: i == widget.shell.currentIndex),
        child: widget.shell,
      ),
    ),
  );
}
