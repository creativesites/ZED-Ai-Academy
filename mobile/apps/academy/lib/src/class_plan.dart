import 'dart:async';
import 'dart:math';

import 'package:cs_api/cs_api.dart';
import 'package:cs_design/cs_design.dart';
import 'package:cs_frame/cs_frame.dart';
import 'package:cs_live/cs_live.dart';

extension StepEdit on PlanStep {
  PlanStep but({String? title, int? minutes, List<Slide>? slides, String? question, List<String>? options, bool? mix, String? note}) => PlanStep(
    id: id,
    kind: kind,
    title: title ?? this.title,
    minutes: minutes ?? this.minutes,
    slides: slides ?? this.slides,
    question: question ?? this.question,
    options: options ?? this.options,
    mix: mix ?? this.mix,
    note: note ?? this.note,
  );

  /// What stops this part from being taught. The server has the same rules.
  String? get missing => switch (kind) {
    PlanStepKind.slides when !slides.any((s) => s.title.trim().isNotEmpty || s.lines.any((l) => l.trim().isNotEmpty)) => 'Add a slide',
    PlanStepKind.poll when question.trim().isEmpty || options.where((o) => o.trim().isNotEmpty).length < 2 => 'Needs a question and two answers',
    PlanStepKind.task when question.trim().isEmpty => 'Say what to do',
    _ => null,
  };

  String get detail => switch (kind) {
    PlanStepKind.slides => count(slides.length, 'slide'),
    PlanStepKind.poll || PlanStepKind.task || PlanStepKind.groups => question,
    PlanStepKind.close => 'Asks how sure everyone feels',
    PlanStepKind.questions => 'The class’s own questions',
    _ => note,
  };
}

const _about = {
  PlanStepKind.talk: 'You, speaking to the class',
  PlanStepKind.slides: 'Show slides while you talk',
  PlanStepKind.poll: 'Everyone votes, then you show the result',
  PlanStepKind.task: 'Everyone tries something. You see who is stuck',
  PlanStepKind.groups: 'Tables of about four talk among themselves',
  PlanStepKind.questions: 'Answer what the class has asked',
  PlanStepKind.close: 'Find out how sure everyone feels',
};

PlanStep _fresh(PlanStepKind kind) => PlanStep(
  id: '${kind.name}-${DateTime.now().millisecondsSinceEpoch.toRadixString(36)}${Random().nextInt(1296).toRadixString(36)}',
  kind: kind,
  title: kind.label,
  minutes: switch (kind) {
    PlanStepKind.slides || PlanStepKind.groups => 10,
    PlanStepKind.poll || PlanStepKind.close => 3,
    _ => 5,
  },
  slides: kind == PlanStepKind.slides ? const [Slide(title: '', lines: [])] : const [],
  question: '',
  options: kind == PlanStepKind.poll ? const ['', ''] : const [],
  mix: false,
  note: '',
);

/// Before class: the plan, and the way to start.
class PlanPage extends StatelessWidget {
  const PlanPage(this.room, {super.key});
  final Classroom room;

  Future<void> _start(BuildContext context) => attempt(context, () => room.lead(const LiveLead(what: LiveLeadWhat.start)));

  @override
  Widget build(BuildContext context) {
    final r = room.room!, c = r.live, time = c.time;
    final unfinished = r.plan.where((s) => s.missing != null).firstOrNull;
    final opens = time.startsAt.subtract(const Duration(minutes: 30));
    return SubPage(
      back: '/today',
      title: time.title,
      bottom: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          if (r.canStart && unfinished != null)
            Padding(
              padding: const EdgeInsets.only(bottom: 8),
              child: Text('Finish “${unfinished.title}” first: ${unfinished.missing!.toLowerCase()}.', textAlign: TextAlign.center, style: context.quiet),
            ),
          Btn(
            r.canStart
                ? 'Start class'
                : room.now.isAfter(time.endsAt)
                ? 'This class’s time has passed'
                : 'Starts from ${clock(opens)}${day(opens) == 'Today' ? '' : ', ${day(opens)}'}',
            wide: true,
            onTap: r.canStart && unfinished == null && r.plan.isNotEmpty ? () => _start(context) : null,
          ),
        ],
      ),
      child: Column720(
        max: 640,
        children: [
          Semantics(header: true, child: Text(time.topic ?? time.title, style: context.text.headlineMedium)),
          const SizedBox(height: 4),
          Text(
            [day(time.startsAt), '${clock(time.startsAt)} to ${clock(time.endsAt)}', ?time.group, count(c.seats.length, 'student')].join(', '),
            style: context.quiet,
          ),
          const SizedBox(height: 20),
          PlanEditor(room),
          const SizedBox(height: 20),
          Panel(
            child: StatefulBuilder(
              builder: (context, set) => Column(
                children: [
                  _Switch('Start with my microphone on', room.startMic, (v) => set(() => room.startMic = v)),
                  _Switch('Start with my camera on', room.startCamera, (v) => set(() => room.startCamera = v)),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _Switch extends StatelessWidget {
  const _Switch(this.label, this.on, this.onChanged);
  final String label;
  final bool on;
  final ValueChanged<bool> onChanged;
  @override
  Widget build(BuildContext context) => MergeSemantics(
    child: Row(
      children: [
        Expanded(child: Text(label, style: context.text.bodyMedium)),
        Switch(value: on, activeThumbColor: context.tones.onFill, activeTrackColor: context.tones.fill, onChanged: onChanged),
      ],
    ),
  );
}

/// The parts of a class, in order. Saves itself. While teaching, what has been taught stays as it was.
class PlanEditor extends StatefulWidget {
  const PlanEditor(this.room, {this.onGo, super.key});
  final Classroom room;

  /// While teaching: move the class to this part.
  final ValueChanged<int>? onGo;
  @override
  State<PlanEditor> createState() => _PlanEditorState();
}

class _PlanEditorState extends State<PlanEditor> {
  /// Changes the server doesn't have yet.
  List<PlanStep>? _mine;
  Timer? _wait;
  bool _saving = false;
  String? _failed;

  List<PlanStep> get _steps => _mine ?? widget.room.room!.plan;

  /// The parts that can no longer be changed.
  int get _fixed => widget.room.on ? widget.room.step!.index + 1 : 0;

  void _change(List<PlanStep> steps) {
    setState(() {
      _mine = steps;
      _failed = null;
    });
    _wait?.cancel();
    _wait = Timer(const Duration(milliseconds: 700), _save);
  }

  Future<void> _save() async {
    _wait = null;
    final sent = _mine;
    if (sent == null || _saving) return;
    _saving = true;
    String? failed;
    try {
      await widget.room.setPlan(sent);
    } on Exception catch (e) {
      failed = '$e';
    }
    _saving = false;
    if (!mounted) return;
    setState(() {
      _failed = failed;
      if (failed == null && identical(_mine, sent)) _mine = null;
    });
    // More was changed while that was on its way.
    if (failed == null && _mine != null && _wait == null) unawaited(_save());
  }

  @override
  void dispose() {
    if (_wait != null) {
      _wait!.cancel();
      unawaited(widget.room.setPlan(_mine!).catchError((Object _) {}));
    }
    super.dispose();
  }

  Future<void> _edit(int i) async {
    final steps = _steps, step = steps[i];
    final done = await showStepEditor(context, step);
    if (done == null || !mounted) return;
    // The list may have moved while this was open.
    final now = [..._steps], at = now.indexWhere((s) => s.id == step.id);
    if (at < _fixed) return;
    done.removed ? now.removeAt(at) : now[at] = done.step;
    _change(now);
  }

  Future<void> _add() async {
    final kind = await showDialog<PlanStepKind>(context: context, builder: (_) => const _PickKind());
    if (kind == null || !mounted) return;
    final step = _fresh(kind), done = await showStepEditor(context, step, isNew: true);
    if (done == null || done.removed || !mounted) return;
    final now = [..._steps];
    // Goes before the goodbye, when there is one.
    final end = now.isNotEmpty && now.last.kind == PlanStepKind.close && now.length > _fixed && kind != PlanStepKind.close;
    now.insert(end ? now.length - 1 : now.length, done.step);
    _change(now);
  }

  @override
  Widget build(BuildContext context) {
    final t = context.tones, steps = _steps, fixed = _fixed, time = widget.room.live!.time;
    final has = time.endsAt.difference(time.startsAt).inMinutes, total = steps.fold(0, (n, s) => n + s.minutes);
    final now = widget.room.on ? fixed - 1 : -1;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Row(
          children: [
            Expanded(
              child: Text(switch (total - has) {
                0 => 'The plan fills all ${count(has, 'minute')}',
                > 0 && final over => '${count(over, 'minute')} too long for $has',
                final under => '$total of $has minutes planned${under < -4 ? ', ${-under} free' : ''}',
              }, style: context.text.labelLarge!.copyWith(color: total > has ? t.no : null)),
            ),
            if (_mine != null && _failed == null) Text('Saving', style: context.quiet),
          ],
        ),
        if (_failed != null)
          Row(
            children: [
              Expanded(
                child: Text('Not saved. $_failed', style: context.quiet.copyWith(color: t.no)),
              ),
              Btn.quiet('Try again', onTap: _save),
            ],
          ),
        const SizedBox(height: 10),
        PlanStrip(steps: steps, now: now),
        const SizedBox(height: 14),
        ReorderableListView.builder(
          shrinkWrap: true,
          physics: const NeverScrollableScrollPhysics(),
          buildDefaultDragHandles: false,
          itemCount: steps.length,
          proxyDecorator: (child, _, _) => Material(color: t.panel, borderRadius: BorderRadius.circular(16), elevation: 4, child: child),
          onReorderItem: (from, to) {
            if (from < fixed || to < fixed) return;
            final list = [...steps];
            list.insert(to, list.removeAt(from));
            _change(list);
          },
          itemBuilder: (context, i) {
            final s = steps[i], done = i < fixed, missing = s.missing;
            return Padding(
              key: ValueKey(s.id),
              padding: const EdgeInsets.only(bottom: 8),
              child: Material(
                color: i == now ? t.soft : t.panel,
                borderRadius: BorderRadius.circular(16),
                clipBehavior: Clip.antiAlias,
                child: InkWell(
                  onTap: widget.onGo != null ? (i == now ? null : () => widget.onGo!(i)) : () => _edit(i),
                  child: Padding(
                    padding: const EdgeInsets.fromLTRB(14, 10, 4, 10),
                    child: Row(
                      children: [
                        Icon(done && i != now ? Icons.check_rounded : s.kind.icon, size: 22, color: done && i != now ? t.sub : t.ink),
                        const SizedBox(width: 14),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(s.title.isEmpty ? s.kind.label : s.title, maxLines: 1, overflow: TextOverflow.ellipsis, style: context.text.titleMedium),
                              if (i == now)
                                Text('Now', style: context.quiet)
                              else if (missing != null || s.detail.isNotEmpty)
                                Text(
                                  missing ?? s.detail,
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: missing != null ? context.quiet.copyWith(color: t.no) : context.quiet,
                                ),
                            ],
                          ),
                        ),
                        const SizedBox(width: 8),
                        Text('${s.minutes} min', style: context.quiet),
                        if (done)
                          const SizedBox(width: 10)
                        else ...[
                          if (widget.onGo != null)
                            IconButton(
                              onPressed: () => _edit(i),
                              tooltip: 'Change ${s.title}',
                              icon: Icon(Icons.edit_outlined, size: 20, color: t.sub),
                            ),
                          ReorderableDragStartListener(
                            index: i,
                            child: Semantics(
                              label: 'Move ${s.title}',
                              child: SizedBox.square(dimension: 44, child: Icon(Icons.drag_handle_rounded, color: t.sub)),
                            ),
                          ),
                        ],
                      ],
                    ),
                  ),
                ),
              ),
            );
          },
        ),
        Btn.quiet('Add a part', icon: Icons.add_rounded, onTap: steps.length >= 30 ? null : _add),
      ],
    );
  }
}

/// The whole class as one line, each part as long as it takes.
class PlanStrip extends StatelessWidget {
  const PlanStrip({required this.steps, required this.now, this.done = 0, super.key});
  final List<PlanStep> steps;
  final int now;

  /// How much of the part being taught has gone, from 0 to 1.
  final double done;

  @override
  Widget build(BuildContext context) {
    final t = context.tones;
    return ExcludeSemantics(
      child: Row(
        children: [
          for (final (i, s) in steps.indexed)
            Expanded(
              flex: s.minutes,
              child: Container(
                height: 6,
                margin: EdgeInsets.only(right: i == steps.length - 1 ? 0 : 3),
                clipBehavior: Clip.antiAlias,
                decoration: BoxDecoration(color: t.line, borderRadius: BorderRadius.circular(3)),
                child: FractionallySizedBox(
                  alignment: Alignment.centerLeft,
                  widthFactor: i < now ? 1 : (i == now ? done.clamp(.06, 1) : (now < 0 ? 1 : 0)),
                  child: ColoredBox(color: now < 0 ? t.sub : t.fill),
                ),
              ),
            ),
        ],
      ),
    );
  }
}

class _PickKind extends StatelessWidget {
  const _PickKind();
  @override
  Widget build(BuildContext context) => SimpleDialog(
    backgroundColor: context.tones.panel,
    title: Text('Add a part', style: context.text.titleLarge),
    children: [
      for (final MapEntry(key: kind, value: about) in _about.entries)
        SimpleDialogOption(
          padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 10),
          onPressed: () => Navigator.pop(context, kind),
          child: Row(
            children: [
              Icon(kind.icon, color: context.tones.ink),
              const SizedBox(width: 16),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(kind.label, style: context.text.labelLarge),
                    Text(about, style: context.quiet.copyWith(fontSize: 13.5)),
                  ],
                ),
              ),
            ],
          ),
        ),
    ],
  );
}

typedef StepEdited = ({PlanStep step, bool removed});

/// Fills a phone. A window on a computer.
Future<StepEdited?> showStepEditor(BuildContext context, PlanStep step, {bool isNew = false}) {
  final theme = Theme.of(context), child = _StepEditor(step, isNew: isNew);
  return showDialog<StepEdited>(
    context: context,
    builder: (context) => Theme(
      data: theme,
      child: MediaQuery.sizeOf(context).width < 760
          ? Dialog.fullscreen(
              backgroundColor: theme.scaffoldBackgroundColor,
              child: SafeArea(child: child),
            )
          : Dialog(
              backgroundColor: theme.scaffoldBackgroundColor,
              clipBehavior: Clip.antiAlias,
              child: ConstrainedBox(constraints: const BoxConstraints(maxWidth: 600, maxHeight: 760), child: child),
            ),
    ),
  );
}

class _StepEditor extends StatefulWidget {
  const _StepEditor(this.step, {required this.isNew});
  final PlanStep step;
  final bool isNew;
  @override
  State<_StepEditor> createState() => _StepEditorState();
}

class _StepEditorState extends State<_StepEditor> {
  late PlanStep _s = widget.step;
  int _slide = 0;

  void _set(PlanStep s) => setState(() => _s = s);

  void _done() {
    final options = [for (final o in _s.options) o.trim()].where((o) => o.isNotEmpty).toList();
    Navigator.pop(context, (
      step: _s.but(title: _s.title.trim().isEmpty ? _s.kind.label : _s.title.trim(), options: _s.kind == PlanStepKind.poll ? options : const []),
      removed: false,
    ));
  }

  Widget _label(String text) => Padding(
    padding: const EdgeInsets.only(top: 22, bottom: 8),
    child: Text(text, style: context.text.labelLarge),
  );

  Widget _field(String key, String value, ValueChanged<String> onChanged, {String? hint, int max = 200, int lines = 1}) => TextFormField(
    key: ValueKey(key),
    initialValue: value,
    onChanged: onChanged,
    maxLength: max,
    minLines: lines,
    maxLines: lines == 1 ? 1 : lines + 4,
    decoration: InputDecoration(hintText: hint, counterText: ''),
  );

  List<Widget> _slides() {
    final all = _s.slides, at = _slide.clamp(0, all.length - 1), slide = all[at];
    void put(Slide s) => _set(_s.but(slides: [...all]..[at] = s));
    return [
      const SizedBox(height: 22),
      ClipRRect(
        borderRadius: BorderRadius.circular(16),
        child: AspectRatio(
          aspectRatio: 1.6,
          child: SlidePaper(slide.title.isEmpty && slide.lines.isEmpty ? const Slide(title: 'Your slide', lines: []) : slide),
        ),
      ),
      const SizedBox(height: 8),
      Row(
        children: [
          SquareButton(Icons.chevron_left_rounded, 'Slide before', at == 0 ? null : () => setState(() => _slide = at - 1)),
          Expanded(
            child: Text('Slide ${at + 1} of ${all.length}', textAlign: TextAlign.center, style: context.quiet),
          ),
          SquareButton(Icons.chevron_right_rounded, 'Slide after', at == all.length - 1 ? null : () => setState(() => _slide = at + 1)),
        ],
      ),
      _label('Heading'),
      _field(
        'slide-title-$at-${all.length}',
        slide.title,
        (v) => put(Slide(title: v, lines: slide.lines)),
        max: 120,
        hint: 'What this slide is about',
      ),
      _label('Points, one on each line'),
      _field(
        'slide-lines-$at-${all.length}',
        slide.lines.join('\n'),
        (v) => put(
          Slide(title: slide.title, lines: [for (final l in v.split('\n').where((l) => l.trim().isNotEmpty).take(8)) l.substring(0, min(200, l.length))]),
        ),
        max: 1600,
        lines: 3,
        hint: 'Short points are easier to follow',
      ),
      const SizedBox(height: 12),
      Wrap(
        spacing: 8,
        runSpacing: 8,
        children: [
          Btn.quiet(
            'Add a slide',
            icon: Icons.add_rounded,
            onTap: all.length >= 40
                ? null
                : () {
                    _slide = at + 1;
                    _set(
                      _s.but(
                        slides: [...all]..insert(at + 1, const Slide(title: '', lines: [])),
                      ),
                    );
                  },
          ),
          if (all.length > 1)
            Btn.quiet(
              'Remove this slide',
              onTap: () {
                _slide = max(0, at - 1);
                _set(_s.but(slides: [...all]..removeAt(at)));
              },
            ),
        ],
      ),
    ];
  }

  @override
  Widget build(BuildContext context) {
    final t = context.tones;
    return Material(
      color: t.bg,
      child: Column(
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(12, 10, 12, 6),
            child: Row(
              children: [
                SquareButton(Icons.close_rounded, 'Close without saving', () => Navigator.pop(context)),
                const SizedBox(width: 12),
                Expanded(child: Text(_s.kind.label, style: context.text.titleMedium)),
                Btn(widget.isNew ? 'Add' : 'Done', onTap: _done),
              ],
            ),
          ),
          Expanded(
            child: ListView(
              padding: EdgeInsets.fromLTRB(20, 0, 20, 24 + MediaQuery.viewInsetsOf(context).bottom),
              children: [
                _label('Name of this part'),
                _field('title', _s.title, (v) => _s = _s.but(title: v), max: 60),
                _label('How long'),
                Row(
                  children: [
                    SquareButton(Icons.remove_rounded, 'A minute less', _s.minutes <= 1 ? null : () => _set(_s.but(minutes: _s.minutes - 1))),
                    SizedBox(
                      width: 104,
                      child: Semantics(
                        liveRegion: true,
                        child: Text(count(_s.minutes, 'minute'), textAlign: TextAlign.center, style: context.text.titleMedium),
                      ),
                    ),
                    SquareButton(Icons.add_rounded, 'A minute more', _s.minutes >= 180 ? null : () => _set(_s.but(minutes: _s.minutes + 1))),
                  ],
                ),
                if (_s.kind == PlanStepKind.slides) ..._slides(),
                if (_s.kind == PlanStepKind.poll) ...[
                  _label('Question'),
                  _field('question', _s.question, (v) => _s = _s.but(question: v), hint: 'What would you like to ask?'),
                  _label('Answers'),
                  for (final (i, o) in _s.options.indexed)
                    Padding(
                      padding: const EdgeInsets.only(bottom: 8),
                      child: Row(
                        children: [
                          Expanded(
                            child: _field(
                              'option-$i-${_s.options.length}',
                              o,
                              (v) => _s = _s.but(options: [..._s.options]..[i] = v),
                              max: 60,
                              hint: 'Answer ${i + 1}',
                            ),
                          ),
                          if (_s.options.length > 2) ...[
                            const SizedBox(width: 8),
                            SquareButton(Icons.close_rounded, 'Remove answer ${i + 1}', () => _set(_s.but(options: [..._s.options]..removeAt(i)))),
                          ],
                        ],
                      ),
                    ),
                  if (_s.options.length < 6)
                    Align(
                      alignment: Alignment.centerLeft,
                      child: Btn.quiet(
                        'Add an answer',
                        icon: Icons.add_rounded,
                        onTap: () => _set(_s.but(options: [..._s.options, ''])),
                      ),
                    ),
                ],
                if (_s.kind == PlanStepKind.task || _s.kind == PlanStepKind.groups) ...[
                  _label(_s.kind == PlanStepKind.task ? 'What should they do?' : 'What should they talk about?'),
                  _field('question', _s.question, (v) => _s = _s.but(question: v), lines: 2),
                ],
                if (_s.kind == PlanStepKind.groups) ...[
                  const SizedBox(height: 12),
                  _Switch('Mix people who voted differently', _s.mix, (v) => _set(_s.but(mix: v))),
                ],
                _label('Note to yourself'),
                _field('note', _s.note, (v) => _s = _s.but(note: v), max: 500, lines: 2, hint: 'Only you see this'),
                if (!widget.isNew) ...[
                  const SizedBox(height: 24),
                  Align(
                    alignment: Alignment.centerLeft,
                    child: Btn.quiet('Remove this part', icon: Icons.delete_outline_rounded, onTap: () => Navigator.pop(context, (step: _s, removed: true))),
                  ),
                ],
              ],
            ),
          ),
        ],
      ),
    );
  }
}
