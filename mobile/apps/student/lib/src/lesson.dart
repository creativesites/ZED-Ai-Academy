import 'package:cs_api/cs_api.dart';
import 'package:cs_data/cs_data.dart';
import 'package:cs_design/cs_design.dart';
import 'package:cs_frame/cs_frame.dart';
import 'package:cs_lessons/cs_lessons.dart';
import 'package:go_router/go_router.dart';

import 'router.dart';
import 'tutor.dart';

/// Gives a page its course as well, from the saved copy.
class WithCourse extends StatefulWidget {
  const WithCourse(this.id, {required this.builder, super.key});
  final String id;
  final Widget Function(BuildContext, CourseDetail?) builder;
  @override
  State<WithCourse> createState() => _WithCourseState();
}

class _WithCourseState extends State<WithCourse> {
  Stream<CourseDetail?>? _course;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_course != null) return;
    final library = context.library, doc = Docs.course(widget.id);
    _course = library.watch(doc);
    // Opened straight into a lesson: the course isn't saved yet.
    library.read(doc).then((v) async {
      if (v == null) await library.refresh(doc);
    }).ignore();
  }

  @override
  Widget build(BuildContext context) => StreamBuilder(
    stream: _course,
    builder: (context, s) => InColourOf(s.data?.course.academy.tint, child: Builder(builder: (context) => widget.builder(context, s.data))),
  );
}

class LessonPage extends StatelessWidget {
  const LessonPage({required this.courseId, required this.lessonId, super.key});
  final String courseId, lessonId;

  @override
  Widget build(BuildContext context) => WithCourse(
    courseId,
    builder: (context, course) => SubPage(
      back: '/course/$courseId',
      title: course?.course.title ?? '',
      child: DocView(key: ValueKey(lessonId), doc: Docs.lesson(lessonId), builder: (context, lesson, _) => _Reader(lesson, course)),
    ),
  );
}

class _Reader extends StatelessWidget {
  const _Reader(this.lesson, this.course);
  final Lesson lesson;
  final CourseDetail? course;

  /// The one after this in the contents, if it is open.
  LessonRow? get _next {
    final all = [for (final ch in course?.chapters ?? const <Chapter>[]) ...ch.lessons];
    final at = all.indexWhere((l) => l.id == lesson.id);
    return at < 0 || at + 1 >= all.length || all[at + 1].locked ? null : all[at + 1];
  }

  void _go(BuildContext context) => _next == null ? context.go('/course/${lesson.courseId}') : context.go('/course/${lesson.courseId}/lesson/${_next!.id}');

  void _practise(BuildContext context, String? scenario) {
    final library = context.library;
    context.push(TutorStartAt.lesson(lesson.id, scenario).path).then((_) async {
      // Practising may have opened the way to finish.
      await library.refresh(Docs.lesson(lesson.id)).then((_) {}, onError: (_) {});
    });
  }

  Future<void> _finish(BuildContext context) async {
    final library = context.library;
    if (!lesson.done) await library.finishLesson(courseId: lesson.courseId, lessonId: lesson.id);
    if (context.mounted) _go(context);
  }

  @override
  Widget build(BuildContext context) {
    final web = course == null ? 'https://learn.creativesites.site' : lessonOnWeb(course!.course, lesson.id);
    final quiz = lesson.quiz;
    final mustPass = quiz != null && !quiz.passed && quiz.attemptsLeft != 0;
    final onward = _next == null ? 'Back to the course' : 'Next: ${_next!.title}';
    return Column720(
      max: 680,
      children: [
        Semantics(header: true, child: Text(lesson.title, style: context.text.headlineMedium)),
        const SizedBox(height: 22),
        for (final b in lesson.blocks)
          Padding(
            padding: const EdgeInsets.only(bottom: 26),
            child: LessonBlock(b, webUrl: web, onPractise: (scenario) => _practise(context, scenario)),
          ),
        if (lesson.blocks.isEmpty && quiz == null)
          Padding(
            padding: const EdgeInsets.only(bottom: 26),
            child: Text('The teacher hasn’t added anything here yet.', style: context.quiet),
          ),
        const SizedBox(height: 6),
        if (lesson.needsTutor && !lesson.done)
          Panel(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('Practise with your tutor first', style: context.text.titleMedium),
                const SizedBox(height: 4),
                Text('This lesson is finished once you’ve practised. Speak or type, whichever suits you.', style: context.quiet),
                const SizedBox(height: 14),
                Btn('Practise now', icon: Icons.mic_none_rounded, onTap: () => _practise(context, null)),
              ],
            ),
          )
        else if (mustPass)
          _QuizCard(lesson)
        else
          Btn(lesson.done ? onward : 'Done', wide: true, onTap: () => _finish(context)),
        if (quiz != null && quiz.passed) ...[
          const SizedBox(height: 8),
          Btn.quiet('Do the questions again', wide: true, onTap: () => context.go('/course/${lesson.courseId}/lesson/${lesson.id}/quiz')),
        ],
        if (mustPass && _next != null) ...[const SizedBox(height: 8), Btn.quiet('Skip for now', wide: true, onTap: () => _go(context))],
      ],
    );
  }
}

class _QuizCard extends StatefulWidget {
  const _QuizCard(this.lesson);
  final Lesson lesson;
  @override
  State<_QuizCard> createState() => _QuizCardState();
}

class _QuizCardState extends State<_QuizCard> {
  Stream<bool>? _waiting;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _waiting ??= context.library.watchQuizWaiting(widget.lesson.quiz!.id);
  }

  @override
  Widget build(BuildContext context) {
    final lesson = widget.lesson, quiz = lesson.quiz!;
    return StreamBuilder(
      stream: _waiting,
      builder: (context, s) => Panel(
        child: s.data ?? false
            ? Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('Your answers are saved', style: context.text.titleMedium),
                  const SizedBox(height: 4),
                  Text('They’ll be marked when you’re online.', style: context.quiet),
                ],
              )
            : Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(quiz.title, style: context.text.titleMedium),
                  const SizedBox(height: 4),
                  Text(
                    [
                      count(quiz.questions.length, 'question'),
                      'Pass with ${quiz.passMark}%',
                      if (quiz.bestScore != null) 'Your best is ${quiz.bestScore}%',
                      if (quiz.attemptsLeft != null) '${count(quiz.attemptsLeft!, 'try', 'tries')} left',
                    ].join(' · '),
                    style: context.quiet,
                  ),
                  const SizedBox(height: 14),
                  Btn('Answer the questions', wide: true, onTap: () => context.go('/course/${lesson.courseId}/lesson/${lesson.id}/quiz')),
                ],
              ),
      ),
    );
  }
}
