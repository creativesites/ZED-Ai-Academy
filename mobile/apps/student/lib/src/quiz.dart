import 'package:cs_api/cs_api.dart';
import 'package:cs_data/cs_data.dart';
import 'package:cs_design/cs_design.dart';
import 'package:cs_frame/cs_frame.dart';
import 'package:go_router/go_router.dart';

import 'lesson.dart';

class QuizPage extends StatelessWidget {
  const QuizPage({required this.courseId, required this.lessonId, super.key});
  final String courseId, lessonId;

  @override
  Widget build(BuildContext context) => WithCourse(
    courseId,
    // The page behind keeps the offline line on the app's own background.
    builder: (context, course) => Scaffold(
      body: SafeArea(
        bottom: false,
        child: DocView(
          doc: Docs.lesson(lessonId),
          pull: false,
          builder: (context, lesson, _) =>
              lesson.quiz == null ? SubPage(back: '/course/$courseId/lesson/$lessonId', child: const Empty('There are no questions here')) : _Quiz(lesson),
        ),
      ),
    ),
  );
}

class _Quiz extends StatefulWidget {
  const _Quiz(this.lesson);
  final Lesson lesson;
  @override
  State<_Quiz> createState() => _QuizState();
}

class _QuizState extends State<_Quiz> {
  /// Kept as they were at the start: a refresh in the middle must not swap the questions.
  late final Quiz _quiz = widget.lesson.quiz!;
  final _answers = <String, Set<int>>{};
  int _at = 0;
  bool _busy = false, _queued = false;
  QuizResult? _result;

  String get _back => '/course/${widget.lesson.courseId}/lesson/${widget.lesson.id}';

  void _choose(Question q, int i) => setState(() {
    final now = _answers.putIfAbsent(q.id, () => {});
    if (!q.several) now.clear();
    now.contains(i) ? now.remove(i) : now.add(i);
  });

  Future<void> _send() async {
    setState(() => _busy = true);
    final library = context.library;
    await attempt(context, () async {
      final result = await library.answerQuiz(widget.lesson, {for (final MapEntry(:key, :value) in _answers.entries) key: value.toList()..sort()});
      if (!mounted) return;
      setState(() {
        _result = result;
        _queued = result == null;
      });
    });
    if (mounted) setState(() => _busy = false);
  }

  @override
  Widget build(BuildContext context) {
    if (_queued) {
      return SubPage(
        back: _back,
        child: Empty(
          'Your answers are saved',
          body: 'There’s no connection right now. They’ll be sent and marked when you’re online.',
          action: Btn('Back to the lesson', onTap: () => context.go(_back)),
        ),
      );
    }
    if (_result != null) return _Marked(_quiz, _answers, _result!, back: _back, again: () => setState(() => (_reset())));
    final q = _quiz.questions[_at];
    final chosen = _answers[q.id] ?? const <int>{};
    final last = _at == _quiz.questions.length - 1;
    return SubPage(
      back: _back,
      title: 'Question ${_at + 1} of ${_quiz.questions.length}',
      bottom: Row(
        children: [
          if (_at > 0) ...[Btn.quiet('Back', onTap: _busy ? null : () => setState(() => _at--)), const SizedBox(width: 10)],
          Expanded(
            child: Btn(
              last ? 'Send answers' : 'Next',
              busy: _busy,
              onTap: chosen.isEmpty
                  ? null
                  : last
                  ? _send
                  : () => setState(() => _at++),
            ),
          ),
        ],
      ),
      child: Column720(
        max: 620,
        children: [
          ProgressLineOf(at: _at + 1, of: _quiz.questions.length),
          const SizedBox(height: 24),
          Semantics(header: true, child: Text(q.text, style: context.text.titleLarge)),
          if (q.several) ...[const SizedBox(height: 6), Text('Choose every right answer.', style: context.quiet)],
          const SizedBox(height: 20),
          for (final (i, option) in q.options.indexed)
            Padding(
              padding: const EdgeInsets.only(bottom: 10),
              child: Option(option, on: chosen.contains(i), several: q.several, onTap: _busy ? null : () => _choose(q, i)),
            ),
        ],
      ),
    );
  }

  void _reset() {
    _answers.clear();
    _at = 0;
    _result = null;
  }
}

class ProgressLineOf extends StatelessWidget {
  const ProgressLineOf({required this.at, required this.of, super.key});
  final int at, of;
  @override
  Widget build(BuildContext context) => ExcludeSemantics(
    child: ProgressLine(done: at, of: of),
  );
}

class Option extends StatelessWidget {
  const Option(this.text, {required this.on, required this.several, this.onTap, this.right, super.key});
  final String text;
  final bool on, several;
  final VoidCallback? onTap;

  /// After marking: whether this was a right answer. Null before.
  final bool? right;

  @override
  Widget build(BuildContext context) {
    final t = context.tones;
    final edge = switch (right) {
      true => t.yes,
      false when on => t.no,
      _ => on ? t.ink : t.line,
    };
    final icon = switch (right) {
      true => Icons.check_rounded,
      false when on => Icons.close_rounded,
      _ =>
        several
            ? (on ? Icons.check_box_rounded : Icons.check_box_outline_blank_rounded)
            : (on ? Icons.radio_button_checked_rounded : Icons.radio_button_off_rounded),
    };
    return Semantics(
      checked: on,
      inMutuallyExclusiveGroup: !several,
      label: switch (right) {
        true => '$text. Right answer',
        false when on => '$text. Your answer, not right',
        _ => text,
      },
      excludeSemantics: true,
      onTap: onTap,
      child: AnimatedContainer(
        duration: context.move,
        decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(14),
          color: t.panel,
          border: Border.all(color: edge, width: on || right == true ? 2 : 1),
        ),
        child: Material(
          color: Colors.transparent,
          borderRadius: BorderRadius.circular(14),
          clipBehavior: Clip.antiAlias,
          child: InkWell(
            onTap: onTap,
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 15),
              child: Row(
                children: [
                  Expanded(child: Text(text, style: context.text.bodyLarge)),
                  const SizedBox(width: 12),
                  Icon(icon, color: edge == t.line ? t.sub : edge),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class _Marked extends StatelessWidget {
  const _Marked(this.quiz, this.answers, this.result, {required this.back, required this.again});
  final Quiz quiz;
  final Map<String, Set<int>> answers;
  final QuizResult result;
  final String back;
  final VoidCallback again;

  @override
  Widget build(BuildContext context) {
    final left = result.attemptsLeft;
    final canTry = !result.passed && left != 0;
    return SubPage(
      back: back,
      title: quiz.title,
      bottom: Row(
        children: [
          if (canTry) ...[
            Expanded(child: Btn('Try again', onTap: again)),
            const SizedBox(width: 10),
            Expanded(child: Btn.quiet('Read it again', onTap: () => context.go(back))),
          ] else
            Expanded(child: Btn('Back to the lesson', onTap: () => context.go(back))),
        ],
      ),
      child: Column720(
        max: 620,
        children: [
          Text('${result.score}%', style: context.text.headlineMedium!.copyWith(fontSize: 56, letterSpacing: -2)),
          const SizedBox(height: 6),
          Text(
            result.passed ? 'You passed' : 'Not yet',
            style: context.text.titleLarge!.copyWith(color: result.passed ? context.tones.yes : context.tones.ink),
          ),
          const SizedBox(height: 4),
          Text(
            result.passed
                ? (result.lessonDone ? 'This lesson is done.' : 'Now practise with Dr Tembo to finish the lesson.')
                : left == 0
                ? 'You’ve used all your tries. The right answers are below. Ask your teacher if you want another try.'
                : 'You need ${quiz.passMark}% to pass.${left == null ? '' : ' ${count(left, 'try', 'tries')} left.'}',
            style: context.quiet,
          ),
          const SizedBox(height: 28),
          for (final q in quiz.questions)
            if (result.answers.where((a) => a.questionId == q.id).firstOrNull case final a?) ...[
              Text(q.text, style: context.text.titleMedium),
              const SizedBox(height: 10),
              for (final (i, option) in q.options.indexed)
                Padding(
                  padding: const EdgeInsets.only(bottom: 8),
                  child: Option(option, on: answers[q.id]?.contains(i) ?? false, several: q.several, right: a.right.contains(i)),
                ),
              if (a.why?.isNotEmpty ?? false)
                Padding(
                  padding: const EdgeInsets.only(top: 2),
                  child: Text(a.why!, style: context.quiet),
                ),
              const SizedBox(height: 26),
            ],
        ],
      ),
    );
  }
}
