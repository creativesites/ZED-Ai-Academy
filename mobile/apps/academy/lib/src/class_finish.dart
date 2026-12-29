import 'package:cs_api/cs_api.dart';
import 'package:cs_data/cs_data.dart';
import 'package:cs_design/cs_design.dart';
import 'package:cs_frame/cs_frame.dart';
import 'package:cs_live/cs_live.dart';
import 'package:go_router/go_router.dart';

/// After class: check the register, answer what is left, and send the recap.
class FinishPage extends StatefulWidget {
  const FinishPage({required this.classKey, required this.academyId, super.key});
  final String classKey, academyId;
  @override
  State<FinishPage> createState() => _FinishPageState();
}

class _FinishPageState extends State<FinishPage> {
  ClassWrap? _wrap;
  Object? _problem;
  bool _busy = false;
  final _marks = <String, RegisterRowStatus>{}, _answers = <String, TextEditingController>{};

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) => _load());
  }

  @override
  void dispose() {
    for (final a in _answers.values) {
      a.dispose();
    }
    super.dispose();
  }

  Future<void> _load() async {
    setState(() => _problem = null);
    try {
      final w = await context.session.api.getWrap(widget.classKey);
      if (mounted) setState(() => _wrap = w);
    } on Exception catch (e) {
      if (mounted) setState(() => _problem = e);
    }
  }

  Future<void> _finish() async {
    final wrap = _wrap!, api = context.session.api, library = context.library, host = LiveHost.of(context), router = GoRouter.of(context);
    setState(() => _busy = true);
    final ok = await attempt(
      context,
      () => api.finishClass(
        widget.classKey,
        FinishClass(
          register: [for (final r in wrap.register) RegisterMark(personId: r.person.id, status: _marks[r.person.id] ?? r.status)],
          answers: [
            for (final MapEntry(key: id, value: a) in _answers.entries)
              if (a.text.trim().isNotEmpty) QuestionReply(questionId: id, text: a.text.trim()),
          ],
        ),
      ),
    );
    if (!mounted) return;
    setState(() => _busy = false);
    if (!ok) return;
    say(context, 'The register is saved and the recap is sent.');
    router.go('/today');
    await host.leave();
    try {
      await library.refresh(Docs.today(widget.academyId));
    } on Exception {
      // Today looks again when it is opened.
    }
  }

  @override
  Widget build(BuildContext context) {
    final w = _wrap;
    if (w == null) {
      return SubPage(
        back: '/today',
        child: _problem == null
            ? Center(child: CircularProgressIndicator(strokeWidth: 2.5, color: context.tones.sub))
            : Empty(
                'This didn’t open',
                body: '$_problem',
                action: Btn.quiet('Try again', onTap: _load),
              ),
      );
    }
    final done = w.time.state == ClassTimeState.done;
    RegisterRowStatus mark(RegisterRow r) => _marks[r.person.id] ?? r.status;
    int n(RegisterRowStatus s) => w.register.where((r) => mark(r) == s).length;
    final unsure = [
      for (final r in w.register)
        if (r.sure == 2) r.person.name,
    ];
    final open = w.questions.where((q) => !q.answered).toList();
    final minutes = (w.endedAt.difference(w.startedAt).inSeconds / 60).ceil();
    Widget head(String text, [String? about]) => Padding(
      padding: const EdgeInsets.only(top: 30, bottom: 12),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Semantics(header: true, child: Text(text, style: context.text.titleLarge)),
          if (about != null) Text(about, style: context.quiet),
        ],
      ),
    );
    return SubPage(
      back: '/today',
      title: w.time.title,
      bottom: done ? null : Btn('Save and send the recap', wide: true, busy: _busy, onTap: _busy ? null : _finish),
      child: Column720(
        max: 640,
        children: [
          Semantics(header: true, child: Text(done ? 'How it went' : 'Well taught', style: context.text.headlineMedium)),
          const SizedBox(height: 4),
          Text(
            '${w.time.topic ?? w.time.title}, ${count(minutes, 'minute')}. ${done ? 'The recap has been sent.' : 'Check these, then everyone gets the recap.'}',
            style: context.quiet,
          ),
          head(
            'Register',
            w.register.isEmpty
                ? 'Nobody is in this class’s group yet.'
                : '${n(RegisterRowStatus.here)} here, ${n(RegisterRowStatus.late)} late, ${n(RegisterRowStatus.away)} away',
          ),
          for (final r in w.register)
            Padding(
              key: ValueKey(r.person.id),
              padding: const EdgeInsets.only(bottom: 10),
              child: _Line(
                person: r.person,
                end: done
                    ? Text(capital(r.status.name), style: context.quiet)
                    : Semantics(
                        container: true,
                        label: r.person.name,
                        child: Segments(
                          items: const {RegisterRowStatus.here: 'Here', RegisterRowStatus.late: 'Late', RegisterRowStatus.away: 'Away'},
                          value: mark(r),
                          onChanged: (v) => setState(() => _marks[r.person.id] = v),
                        ),
                      ),
              ),
            ),
          if (unsure.isNotEmpty) ...[
            head('Not sure yet', 'Only you see this. A quick message before next time helps.'),
            Text(unsure.join(', '), style: context.text.bodyLarge),
          ],
          if (open.isNotEmpty && !done) ...[
            head('Questions left over', 'Your answers go in the recap. You can leave any empty.'),
            for (final q in open)
              Padding(
                key: ValueKey(q.id),
                padding: const EdgeInsets.only(bottom: 16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Text(q.text, style: context.text.titleMedium),
                    Text(q.by ?? 'Asked quietly', style: context.quiet),
                    const SizedBox(height: 8),
                    TextField(
                      controller: _answers.putIfAbsent(q.id, TextEditingController.new),
                      maxLength: 1000,
                      minLines: 1,
                      maxLines: 5,
                      decoration: const InputDecoration(hintText: 'Write an answer', counterText: ''),
                    ),
                  ],
                ),
              ),
          ],
          head(done ? 'What everyone was sent' : 'What everyone will get'),
          if (w.board.isNotEmpty) ...[
            Panel(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('On the board', style: context.quiet),
                  for (final b in w.board)
                    Padding(
                      padding: const EdgeInsets.only(top: 6),
                      child: Text(b, style: context.text.bodyLarge),
                    ),
                ],
              ),
            ),
            const SizedBox(height: 22),
          ],
          ClassLog(w.log),
        ],
      ),
    );
  }
}

/// A name with something beside it, or under it when the words are large.
class _Line extends StatelessWidget {
  const _Line({required this.person, required this.end});
  final Seat person;
  final Widget end;
  @override
  Widget build(BuildContext context) {
    final big = MediaQuery.textScalerOf(context).scale(10) > 12;
    final name = Row(
      children: [
        Face(person, size: 36),
        const SizedBox(width: 10),
        Expanded(
          child: Text(person.name, maxLines: 2, overflow: TextOverflow.ellipsis, style: context.text.bodyMedium),
        ),
      ],
    );
    return big
        ? Column(crossAxisAlignment: CrossAxisAlignment.start, spacing: 6, children: [name, end])
        : Row(
            children: [
              Expanded(child: name),
              const SizedBox(width: 8),
              end,
            ],
          );
  }
}
