import 'dart:async';

import 'package:cs_api/cs_api.dart';
import 'package:cs_data/cs_data.dart';
import 'package:cs_design/cs_design.dart';
import 'package:cs_frame/cs_frame.dart';
import 'package:go_router/go_router.dart';

import 'tutor_sound.dart';

/// What a session is about: one practice, what a lesson asks for, or going over a course.
class TutorStartAt {
  const TutorStartAt._(this.origin, {this.scenarioId, this.lessonId, this.courseId});
  const TutorStartAt.practice(String scenario) : this._(TutorStartOrigin.practice, scenarioId: scenario);
  const TutorStartAt.lesson(String lesson, String? scenario) : this._(TutorStartOrigin.lesson, lessonId: lesson, scenarioId: scenario);
  const TutorStartAt.course(String course) : this._(TutorStartOrigin.revision, courseId: course);

  factory TutorStartAt.from(Map<String, String> q) =>
      TutorStartAt._(TutorStartOrigin.parse(q['origin'] ?? ''), scenarioId: q['scenario'], lessonId: q['lesson'], courseId: q['course']);

  final TutorStartOrigin origin;
  final String? scenarioId, lessonId, courseId;

  String get path =>
      Uri(path: '/tutor/session', queryParameters: {'origin': origin.name, 'scenario': ?scenarioId, 'lesson': ?lessonId, 'course': ?courseId}).toString();
}

// ---- what there is to do ----

class TutorPage extends StatelessWidget {
  const TutorPage({super.key});

  @override
  Widget build(BuildContext context) => SubPage(
    back: '/library',
    title: 'Your tutor',
    child: DocView(doc: Docs.tutor, builder: (context, home, refresh) => _Home(home, refresh)),
  );
}

class _Home extends StatelessWidget {
  const _Home(this.home, this.refresh);
  final TutorHome home;
  final Future<void> Function() refresh;

  void _open(BuildContext context, String path) => context.push(path).then((_) => refresh().then((_) {}, onError: (_) {}));

  @override
  Widget build(BuildContext context) {
    if (!home.available && home.past.isEmpty) {
      return const Empty('Nothing to practise yet', body: 'When your academy sets up a tutor, or you start a course, it appears here.');
    }
    Widget heading(String text) => Padding(
      padding: const EdgeInsets.only(top: 14, bottom: 10),
      child: Semantics(header: true, child: Text(text, style: context.text.titleMedium)),
    );
    Widget row(String title, String note, VoidCallback onTap, {String? mark, IconData icon = Icons.arrow_forward_rounded}) => Padding(
      padding: const EdgeInsets.only(bottom: 10),
      child: Panel(
        onTap: onTap,
        child: Row(
          children: [
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(title, style: context.text.labelLarge),
                  const SizedBox(height: 3),
                  Text(note, style: context.quiet),
                  if (mark != null) ...[const SizedBox(height: 6), Text(mark, style: context.text.bodySmall!.copyWith(color: context.tones.sub))],
                ],
              ),
            ),
            const SizedBox(width: 12),
            Icon(icon, size: 20, color: context.tones.sub),
          ],
        ),
      ),
    );

    return Column720(
      children: [
        Semantics(header: true, child: Text('Practise', style: context.text.headlineMedium)),
        const SizedBox(height: 6),
        Text('Speak or type. Your tutor answers, writes on the board and asks you questions.', style: context.quiet),
        if (home.practice.isNotEmpty) ...[
          heading('Ready for you'),
          for (final p in home.practice)
            row(
              p.title,
              [p.teacher, ?p.courseTitle, '${p.minutes} minutes'].join(' · '),
              () => _open(context, (p.lessonId == null ? TutorStartAt.practice(p.scenarioId) : TutorStartAt.lesson(p.lessonId!, p.scenarioId)).path),
              mark: p.done ? 'Practised' : (p.required ? 'Needed to finish a lesson' : null),
              icon: Icons.mic_none_rounded,
            ),
        ],
        if (home.courses.isNotEmpty) ...[
          heading('Go over a course'),
          for (final c in home.courses) row(c.title, 'What you found hard, one question at a time', () => _open(context, TutorStartAt.course(c.courseId).path)),
        ],
        if (home.past.isNotEmpty) ...[
          heading('Before'),
          for (final s in home.past)
            row(s.title, [shortDay(s.at), if (!s.finished) 'left early'].join(' · '), () => context.push('/tutor/report/${s.sessionId}')),
        ],
      ],
    );
  }
}

String shortDay(DateTime at) {
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  final d = at.toLocal();
  return '${d.day} ${months[d.month - 1]}';
}

// ---- a session ----

/// One thing in the conversation, oldest first.
class _Entry {
  _Entry(this.event) : mine = null;
  _Entry.me(String words) : event = null, mine = words;
  final TutorEvent? event;
  final String? mine;

  /// A question that has been answered, or passed by.
  bool closed = false;

  /// How many lines of a board are showing.
  int shown = 0;
}

class TutorSessionPage extends StatefulWidget {
  const TutorSessionPage(this.at, {super.key});
  final TutorStartAt at;
  @override
  State<TutorSessionPage> createState() => _TutorSessionPageState();
}

class _TutorSessionPageState extends State<TutorSessionPage> {
  final _sound = TutorSound.make();
  final _text = TextEditingController();
  final _scroll = ScrollController();
  final _entries = <_Entry>[];
  late final Api _api = context.library.api;

  TutorSession? _session;
  TutorReport? _report;
  String? _failed, _draftKey, _draft;
  bool _voice = true, _busy = false, _listening = false, _ended = false, _finishing = false, _spoke = false;
  int _studentMs = 0, _teacherMs = 0, _speech = 0, _key = 0;
  Future<void> _speaking = Future.value();
  final _heard = Stopwatch();
  Timer? _limit;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_session == null && !_busy && _failed == null) _start();
  }

  @override
  void dispose() {
    _limit?.cancel();
    _speech++;
    // Leaving is finishing: the time is counted and the report is kept.
    final session = _session;
    if (session != null && _report == null && !_finishing && _spoke) {
      _api.finishTutor(session.sessionId, TutorTime(studentMs: _studentMs, teacherMs: _teacherMs)).then((_) {}, onError: (_) {});
    }
    unawaited(_sound.close().catchError((_) {}));
    _text.dispose();
    _scroll.dispose();
    super.dispose();
  }

  Future<void> _start() async {
    _busy = true;
    final at = widget.at;
    try {
      final s = await _api.startTutor(TutorStart(origin: at.origin, scenarioId: at.scenarioId, lessonId: at.lessonId, courseId: at.courseId, voice: true));
      if (!mounted) return;
      setState(() {
        _session = s;
        _busy = false;
        _take(s.events, s.ended);
      });
    } on Exception catch (e) {
      if (!mounted) return;
      setState(() {
        _busy = false;
        _failed = '$e';
      });
    }
  }

  void _take(List<TutorEvent> events, bool ended) {
    final lines = <String>[];
    for (final e in events) {
      switch (e.type) {
        case 'reveal_step':
          final board = _entries.lastWhere((x) => x.event?.type == 'show_board', orElse: () => _Entry.me(''));
          if (board.event != null) board.shown = e.revealed == null ? board.shown + 1 : e.revealed! + 1;
        case 'end_session':
          ended = true;
          if (e.text != null) _entries.add(_Entry(e));
        case 'listen':
          if (e.detail != null) _entries.add(_Entry(e));
        default:
          final entry = _Entry(e);
          if (e.type == 'show_board') entry.shown = e.revealed ?? e.items?.length ?? 0;
          _entries.add(entry);
          if (e.type == 'say' && e.text != null) lines.add(e.text!);
      }
    }
    _ended = _ended || ended;
    _say(lines);
    _down();
  }

  /// Says the lines one after another. A newer turn, or the learner speaking, stops it.
  void _say(List<String> lines) {
    if (lines.isEmpty) return;
    final turn = ++_speech, id = _session!.sessionId;
    _speaking = _speaking.then((_) async {
      for (final line in lines) {
        if (turn != _speech || !mounted) return;
        if (!_voice) {
          // Reading takes time too.
          _teacherMs += line.split(' ').length * 320;
          continue;
        }
        try {
          final v = await _api.voiceTutor(id, TutorLine(text: line));
          if (turn != _speech || !mounted) return;
          final watch = Stopwatch()..start();
          await _sound.play(url: v.url, base64: v.audio);
          _teacherMs += watch.elapsedMilliseconds;
        } on Exception {
          // The words are on the screen.
        }
      }
    });
  }

  void _hush() {
    _speech++;
    unawaited(_sound.hush().catchError((_) {}));
  }

  void _down() => WidgetsBinding.instance.addPostFrameCallback((_) {
    if (!_scroll.hasClients) return;
    _scroll.animateTo(_scroll.position.maxScrollExtent, duration: context.move, curve: Curves.easeOut);
  });

  Future<void> _send({String? text, String? audio, TutorAnswer? answer, _Entry? question}) async {
    final session = _session;
    if (session == null || _busy || _ended) return;
    // The same words sent again after a lost connection are the same turn.
    final same = text ?? answer?.values.join('|') ?? audio?.hashCode.toString();
    if (same != _draft) {
      _draft = same;
      _draftKey = 'tutor-${session.sessionId}-${DateTime.now().microsecondsSinceEpoch}-${_key++}';
    }
    _hush();
    setState(() => _busy = true);
    _down();
    final ok = await attempt(context, () async {
      final turn = await _api.sayToTutor(
        session.sessionId,
        TutorSay(text: text, audio: audio, answer: answer),
        key: _draftKey,
      );
      if (!mounted) return;
      setState(() {
        _draft = null;
        _spoke = true;
        for (final e in _entries) {
          e.closed = true;
        }
        question?.closed = true;
        final said = turn.heard ?? text ?? answer?.values.join(', ');
        if (said != null) _entries.add(_Entry.me(said));
        if (text != null) _text.clear();
        _take(turn.events, turn.ended);
      });
    });
    if (mounted) {
      setState(() => _busy = false);
      if (!ok) _down();
    }
  }

  Future<void> _mic() async {
    if (_listening) {
      _limit?.cancel();
      _heard.stop();
      setState(() => _listening = false);
      String? audio;
      try {
        audio = await _sound.heard();
      } on Exception {
        audio = null;
      }
      if (!mounted) return;
      if (audio == null) return say(context, 'I didn’t catch that. Hold on a little longer and try again.');
      _studentMs += _heard.elapsedMilliseconds;
      return _send(audio: audio);
    }
    _hush();
    bool allowed;
    try {
      allowed = await _sound.listen();
    } on Exception {
      if (mounted) say(context, 'The microphone isn’t working. You can type instead.');
      return;
    }
    if (!mounted) return;
    if (!allowed) return say(context, 'Allow the microphone in your phone’s settings, or type instead.');
    _heard
      ..reset()
      ..start();
    // A minute is plenty for one answer, and more than that is too big to send.
    _limit = Timer(const Duration(seconds: 45), () => mounted && _listening ? _mic() : null);
    setState(() => _listening = true);
  }

  Future<void> _cancelMic() async {
    _limit?.cancel();
    setState(() => _listening = false);
    try {
      await _sound.heard();
    } on Exception {
      // Thrown away either way.
    }
  }

  Future<void> _finish() async {
    final session = _session;
    if (session == null || _finishing) return;
    _hush();
    if (_listening) await _cancelMic();
    if (!mounted) return;
    setState(() => _finishing = true);
    final library = context.library;
    await attempt(context, () async {
      final report = await _api.finishTutor(session.sessionId, TutorTime(studentMs: _studentMs, teacherMs: _teacherMs));
      if (mounted) setState(() => _report = report);
      // So the lesson knows it can be finished.
      final lesson = widget.at.lessonId;
      await library.refresh(Docs.tutor).then((_) {}, onError: (_) {});
      if (lesson != null) await library.refresh(Docs.lesson(lesson)).then((_) {}, onError: (_) {});
    });
    if (mounted) setState(() => _finishing = false);
  }

  void _leave() => context.canPop() ? context.pop() : context.go('/tutor');

  @override
  Widget build(BuildContext context) {
    final s = _session, report = _report;
    if (report != null) {
      return SubPage(
        back: '/tutor',
        title: report.title,
        child: ReportView(report, onDone: _leave),
      );
    }
    if (s == null) {
      return SubPage(
        back: '/tutor',
        child: _failed == null
            ? Center(
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    SizedBox.square(dimension: 26, child: CircularProgressIndicator(strokeWidth: 2.5, color: context.tones.sub)),
                    const SizedBox(height: 14),
                    Text('Your tutor is coming in…', style: context.quiet),
                  ],
                ),
              )
            : Empty(
                'The tutor couldn’t start',
                body: _failed,
                action: Btn(
                  'Try again',
                  onTap: () {
                    setState(() => _failed = null);
                    _start();
                  },
                ),
              ),
      );
    }
    return SubPage(
      back: '/tutor',
      heading: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(s.teacher, style: context.text.labelLarge, maxLines: 1, overflow: TextOverflow.ellipsis),
          Text(s.title, style: context.quiet, maxLines: 1, overflow: TextOverflow.ellipsis),
        ],
      ),
      actions: [
        SquareButton(_voice ? Icons.volume_up_rounded : Icons.volume_off_rounded, _voice ? 'Turn the voice off' : 'Turn the voice on', () {
          _hush();
          setState(() => _voice = !_voice);
        }),
        if (!_ended) ...[const SizedBox(width: 8), Btn.quiet('Finish', busy: _finishing, onTap: _finish)],
      ],
      bottom: _ended ? Btn('See how you did', wide: true, busy: _finishing, onTap: _finish) : _bar(context),
      child: ListView.builder(
        controller: _scroll,
        padding: const EdgeInsets.fromLTRB(20, 12, 20, 20),
        itemCount: _entries.length + (_busy ? 1 : 0),
        itemBuilder: (context, i) => Center(
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 720),
            child: Padding(
              padding: const EdgeInsets.only(bottom: 10),
              child: i == _entries.length
                  ? Align(
                      alignment: Alignment.centerLeft,
                      child: Text('${s.teacher} is thinking…', style: context.quiet),
                    )
                  : _entry(context, _entries[i]),
            ),
          ),
        ),
      ),
    );
  }

  Widget _entry(BuildContext context, _Entry x) {
    final e = x.event;
    if (e == null) {
      return Align(
        alignment: Alignment.centerRight,
        child: Container(
          constraints: const BoxConstraints(maxWidth: 520),
          margin: const EdgeInsets.only(left: 40),
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
          decoration: BoxDecoration(color: context.tones.soft, borderRadius: BorderRadius.circular(16)),
          child: Text(x.mine!, style: context.text.bodyLarge, semanticsLabel: 'You said: ${x.mine}'),
        ),
      );
    }
    return switch (e.type) {
      'say' || 'end_session' => Padding(
        padding: const EdgeInsets.only(right: 40),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(e.text ?? '', style: context.text.bodyLarge),
            if (e.detail != null) Text(e.detail!, style: context.quiet),
          ],
        ),
      ),
      'show_board' || 'show_text' => _Board(e, x.shown),
      'show_card' => Panel(
        child: Column(
          children: [
            Text(e.text ?? '', style: context.text.headlineMedium, textAlign: TextAlign.center),
            if (e.detail != null) Text(e.detail!, style: context.quiet, textAlign: TextAlign.center),
          ],
        ),
      ),
      'award' => Panel(
        child: Row(
          children: [
            Icon(Icons.check_circle_outline_rounded, color: context.tones.yes),
            const SizedBox(width: 12),
            Expanded(child: Text([e.title, e.detail].nonNulls.join('. '), style: context.text.labelLarge)),
          ],
        ),
      ),
      'listen' => Text(e.detail!, style: context.quiet),
      'ask_choice' || 'ask_order' || 'ask_fill' || 'ask_numeric' || 'ask_confidence' => _Question(
        key: ObjectKey(x),
        e,
        closed: x.closed || _ended,
        busy: _busy,
        onAnswer: (values) => e.checkId == null
            ? _send(text: values.join(', '), question: x)
            : _send(
                answer: TutorAnswer(checkId: e.checkId!, values: values),
                question: x,
              ),
      ),
      _ => const SizedBox.shrink(),
    };
  }

  Widget _bar(BuildContext context) {
    if (_listening) {
      return Row(
        children: [
          SquareButton(Icons.close_rounded, 'Throw this away', _cancelMic),
          const SizedBox(width: 12),
          Expanded(child: Text('Listening. Tap send when you’re done.', style: context.text.bodyMedium)),
          const SizedBox(width: 12),
          Btn('Send', icon: Icons.send_rounded, onTap: _mic),
        ],
      );
    }
    void typed() {
      final words = _text.text.trim();
      if (words.isNotEmpty) _send(text: words);
    }

    return Row(
      crossAxisAlignment: CrossAxisAlignment.end,
      children: [
        Expanded(
          child: TextField(
            key: const ValueKey('say'),
            controller: _text,
            minLines: 1,
            maxLines: 4,
            maxLength: 1000,
            textInputAction: TextInputAction.send,
            onSubmitted: (_) => typed(),
            decoration: const InputDecoration(hintText: 'Type, or tap the mic', counterText: ''),
          ),
        ),
        const SizedBox(width: 8),
        ValueListenableBuilder(
          valueListenable: _text,
          builder: (context, v, _) => v.text.trim().isEmpty
              ? Btn('Speak', icon: Icons.mic_none_rounded, onTap: _busy ? null : _mic)
              : Btn('Send', icon: Icons.send_rounded, onTap: _busy ? null : typed),
        ),
      ],
    );
  }
}

/// What the tutor wrote up.
class _Board extends StatelessWidget {
  const _Board(this.e, this.shown);
  final TutorEvent e;
  final int shown;

  @override
  Widget build(BuildContext context) {
    final items = e.items ?? const <String>[], rows = e.rows;
    final numbered = e.kind == 'steps';
    return Panel(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          if (e.title != null) ...[Text(e.title!, style: context.text.titleMedium), const SizedBox(height: 8)],
          if (e.text != null) Text(e.text!, style: e.kind == 'code' ? context.text.bodyMedium!.copyWith(fontFamily: 'monospace') : context.text.bodyLarge),
          for (final (i, item) in items.take(shown).indexed)
            Padding(
              padding: const EdgeInsets.only(top: 6),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  SizedBox(width: 26, child: Text(numbered ? '${i + 1}.' : '•', style: context.text.bodyLarge)),
                  Expanded(child: Text(item, style: context.text.bodyLarge)),
                ],
              ),
            ),
          if (rows != null && rows.isNotEmpty)
            Padding(
              padding: const EdgeInsets.only(top: 8),
              child: Table(
                border: TableBorder(horizontalInside: BorderSide(color: context.tones.line)),
                children: [
                  for (final (i, row) in rows.indexed)
                    TableRow(
                      children: [
                        for (var c = 0; c < rows.first.length; c++)
                          Padding(
                            padding: const EdgeInsets.symmetric(vertical: 8, horizontal: 4),
                            child: Text(c < row.length ? row[c] : '', style: i == 0 ? context.text.labelLarge : context.text.bodyMedium),
                          ),
                      ],
                    ),
                ],
              ),
            ),
        ],
      ),
    );
  }
}

class _Question extends StatefulWidget {
  const _Question(this.e, {required this.closed, required this.busy, required this.onAnswer, super.key});
  final TutorEvent e;
  final bool closed, busy;
  final void Function(List<String>) onAnswer;
  @override
  State<_Question> createState() => _QuestionState();
}

class _QuestionState extends State<_Question> {
  late final _blanks = [
    for (var i = 0; i < (widget.e.type == 'ask_fill' ? '___'.allMatches(widget.e.title ?? '').length.clamp(1, 4) : 1); i++) TextEditingController(),
  ];
  final _order = <int>[];

  @override
  void dispose() {
    for (final b in _blanks) {
      b.dispose();
    }
    super.dispose();
  }

  void _typed() {
    final values = [for (final b in _blanks) b.text.trim()];
    if (values.every((v) => v.isNotEmpty)) widget.onAnswer(values);
  }

  @override
  Widget build(BuildContext context) {
    final e = widget.e, closed = widget.closed, off = closed || widget.busy;
    final choices = e.type == 'ask_confidence' ? const ['Lost', 'Unsure', 'Got it'] : e.options ?? const <String>[];
    final items = e.items ?? const <String>[];
    return Panel(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Text(e.title ?? (e.type == 'ask_confidence' ? 'How sure do you feel?' : 'Your turn'), style: context.text.titleMedium),
          const SizedBox(height: 10),
          if (e.type == 'ask_choice' || e.type == 'ask_confidence')
            for (final o in choices)
              Padding(
                padding: const EdgeInsets.only(bottom: 8),
                child: Btn.quiet(o, wide: true, onTap: off ? null : () => widget.onAnswer([o])),
              ),
          if (e.type == 'ask_order') ...[
            for (final (i, item) in items.indexed)
              Padding(
                padding: const EdgeInsets.only(bottom: 8),
                child: Btn.quiet(
                  _order.contains(i) ? '${_order.indexOf(i) + 1}. $item' : item,
                  wide: true,
                  onTap: off || _order.contains(i) ? null : () => setState(() => _order.add(i)),
                ),
              ),
            if (!closed)
              Row(
                children: [
                  Btn.quiet('Start again', onTap: off || _order.isEmpty ? null : () => setState(_order.clear)),
                  const Spacer(),
                  Btn('Check', onTap: off || _order.length != items.length ? null : () => widget.onAnswer([for (final i in _order) items[i]])),
                ],
              ),
          ],
          if (e.type == 'ask_fill' || e.type == 'ask_numeric') ...[
            if (e.type == 'ask_fill' && choices.isNotEmpty)
              Padding(
                padding: const EdgeInsets.only(bottom: 8),
                child: Text('Words: ${choices.join(', ')}', style: context.quiet),
              ),
            for (final (i, b) in _blanks.indexed)
              Padding(
                padding: const EdgeInsets.only(bottom: 8),
                child: TextField(
                  controller: b,
                  enabled: !closed,
                  keyboardType: e.type == 'ask_numeric' ? const TextInputType.numberWithOptions(decimal: true, signed: true) : null,
                  onSubmitted: (_) => _typed(),
                  decoration: InputDecoration(
                    labelText: _blanks.length > 1 ? 'Blank ${i + 1}' : 'Your answer',
                    suffixText: e.type == 'ask_numeric' ? e.detail : null,
                  ),
                ),
              ),
            if (!closed)
              Align(
                alignment: Alignment.centerRight,
                child: Btn('Check', onTap: off ? null : _typed),
              ),
          ],
        ],
      ),
    );
  }
}

// ---- how it went ----

class ReportView extends StatelessWidget {
  const ReportView(this.report, {this.onDone, super.key});
  final TutorReport report;
  final VoidCallback? onDone;

  @override
  Widget build(BuildContext context) {
    Widget block(String title, List<Widget> children) => Padding(
      padding: const EdgeInsets.only(bottom: 14),
      child: Panel(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text(title, style: context.text.titleMedium),
            const SizedBox(height: 8),
            ...children,
          ],
        ),
      ),
    );
    final empty = report.scores.isEmpty && report.strengths.isEmpty && report.fixes.isEmpty;
    return Column720(
      children: [
        Semantics(header: true, child: Text(report.title, style: context.text.headlineMedium)),
        const SizedBox(height: 16),
        if (empty)
          Padding(
            padding: const EdgeInsets.only(bottom: 14),
            child: Text('This one was too short to say much about.', style: context.quiet),
          ),
        if (report.next.isNotEmpty) block('Do this next', [Text(report.next, style: context.text.bodyLarge)]),
        if (report.strengths.isNotEmpty)
          block('What you did well', [
            for (final s in report.strengths)
              Padding(
                padding: const EdgeInsets.only(top: 4),
                child: Text(s, style: context.text.bodyMedium),
              ),
          ]),
        if (report.fixes.isNotEmpty)
          block('Try it this way', [
            for (final f in report.fixes)
              Padding(
                padding: const EdgeInsets.only(top: 6, bottom: 4),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text('You said: ${f.said}', style: context.quiet),
                    Text(f.correct, style: context.text.bodyLarge),
                    if (f.note != null) Text(f.note!, style: context.quiet),
                  ],
                ),
              ),
          ]),
        if (report.scores.isNotEmpty)
          block('A rough guide, out of 100', [
            for (final s in report.scores)
              Padding(
                padding: const EdgeInsets.only(top: 8),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Row(
                      children: [
                        Expanded(child: Text(s.name, style: context.text.bodyMedium)),
                        Text('${s.score}', style: context.text.labelLarge),
                      ],
                    ),
                    const SizedBox(height: 4),
                    ProgressLine(done: s.score, of: 100),
                  ],
                ),
              ),
          ]),
        if (onDone != null) Btn('Done', wide: true, onTap: onDone),
      ],
    );
  }
}

/// A report opened again later.
class TutorReportPage extends StatefulWidget {
  const TutorReportPage(this.id, {super.key});
  final String id;
  @override
  State<TutorReportPage> createState() => _TutorReportPageState();
}

class _TutorReportPageState extends State<TutorReportPage> {
  Future<TutorReport>? _report;

  @override
  Widget build(BuildContext context) => SubPage(
    back: '/tutor',
    title: 'Practice',
    child: FutureBuilder(
      future: _report ??= context.library.api.getTutorReport(widget.id),
      builder: (context, s) => s.hasData
          ? ReportView(s.data!)
          : s.hasError
          ? Empty(
              'The report didn’t load',
              body: '${s.error}',
              action: Btn.quiet('Try again', onTap: () => setState(() => _report = null)),
            )
          : Center(child: CircularProgressIndicator(strokeWidth: 2.5, color: context.tones.sub)),
    ),
  );
}
