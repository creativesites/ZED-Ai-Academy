import 'dart:async';

import 'package:cs_api/cs_api.dart';
import 'package:cs_design/cs_design.dart';
import 'package:cs_frame/cs_frame.dart';

import 'call.dart';
import 'classroom.dart';

/// A square button in the row at the bottom of a class.
class DockButton extends StatelessWidget {
  const DockButton(this.icon, this.label, {required this.onTap, this.on, this.count = 0, super.key});
  final IconData icon;
  final String label;
  final VoidCallback? onTap;

  /// For something that is on or off. Null for a plain button.
  final bool? on;
  final int count;

  @override
  Widget build(BuildContext context) {
    final t = context.tones, off = on == false;
    return Semantics(
      toggled: on,
      child: Badge(
        isLabelVisible: count > 0,
        label: Text(
          '$count',
          textScaler: TextScaler.noScaling,
          style: context.text.bodySmall!.copyWith(fontSize: 13, color: t.onFill),
        ),
        backgroundColor: t.fill,
        largeSize: 20,
        child: IconButton(
          onPressed: onTap,
          tooltip: label,
          icon: Icon(icon, color: onTap == null ? t.sub.withValues(alpha: .6) : (off ? t.no : t.ink)),
          style: IconButton.styleFrom(
            minimumSize: const Size(52, 52),
            backgroundColor: t.soft,
            disabledBackgroundColor: t.soft,
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
          ),
        ),
      ),
    );
  }
}

/// The microphone and camera, which work the same for everyone.
class Devices extends StatelessWidget {
  const Devices(this.room, {super.key});
  final Classroom room;

  @override
  Widget build(BuildContext context) {
    final call = room.call, may = (room.live?.me.mayTalk ?? false) && (call.state == CallState.on || call.state == CallState.weak);
    Future<void> flip(Future<String?> Function(bool) set, bool on) async {
      final why = await set(on);
      if (why != null && context.mounted) say(context, why);
    }

    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        DockButton(
          call.mic ? Icons.mic_none_rounded : Icons.mic_off_outlined,
          call.mic ? 'Turn your microphone off' : 'Turn your microphone on',
          on: call.mic,
          onTap: may ? () => flip(room.setMic, !call.mic) : null,
        ),
        const SizedBox(width: 8),
        DockButton(
          call.camera ? Icons.videocam_outlined : Icons.videocam_off_outlined,
          call.camera ? 'Turn your camera off' : 'Turn your camera on',
          on: call.camera,
          onTap: may ? () => flip(room.setCamera, !call.camera) : null,
        ),
      ],
    );
  }
}

/// The name of the class, how long is left, and the ways out.
class ClassTop extends StatelessWidget {
  const ClassTop({required this.title, required this.below, required this.onBack, required this.end, super.key});
  final String title;
  final Widget below;
  final VoidCallback onBack;
  final Widget end;

  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.fromLTRB(12, 8, 12, 8),
    child: Row(
      children: [
        SquareButton(Icons.keyboard_arrow_down_rounded, 'Look at something else. The class carries on', onBack),
        const SizedBox(width: 12),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(title, maxLines: 1, overflow: TextOverflow.ellipsis, style: context.text.titleMedium),
              DefaultTextStyle.merge(style: context.quiet.copyWith(fontSize: 13.5), maxLines: 1, overflow: TextOverflow.ellipsis, child: below),
            ],
          ),
        ),
        const SizedBox(width: 8),
        end,
      ],
    ),
  );
}

/// What is wrong with the connection, in one line. Nothing when all is well.
class ConnectionNote extends StatelessWidget {
  const ConnectionNote(this.room, {super.key});
  final Classroom room;

  @override
  Widget build(BuildContext context) {
    final words = room.problem != null
        ? 'Reconnecting. What you see may be a little behind.'
        : switch (room.call.state) {
            CallState.lost => 'The sound dropped out. Getting it back.',
            CallState.weak => 'Weak connection. Pictures may pause, and the sound carries on.',
            CallState.joining => 'Connecting the sound.',
            _ => null,
          };
    return AnimatedSize(
      duration: context.move,
      child: words == null
          ? const SizedBox(width: double.infinity)
          : Semantics(
              liveRegion: true,
              child: Padding(
                padding: const EdgeInsets.fromLTRB(16, 0, 16, 8),
                child: Text(words, textAlign: TextAlign.center, style: context.quiet.copyWith(fontSize: 13.5)),
              ),
            ),
    );
  }
}

/// The class's questions, most wanted first.
class QuestionList extends StatelessWidget {
  const QuestionList(this.room, {super.key});
  final Classroom room;

  Future<void> _do(BuildContext context, LiveQuestion q) => attempt(
    context,
    () => room.teaching
        ? room.lead(
            room.live!.asking == q.id ? LiveLead(what: LiveLeadWhat.answered, questionId: q.id) : LiveLead(what: LiveLeadWhat.answering, questionId: q.id),
          )
        : room.act(LiveAct(what: LiveActWhat.vote, questionId: q.id, on: !q.voted)),
  );

  @override
  Widget build(BuildContext context) {
    final all = room.live?.questions ?? const <LiveQuestion>[], t = context.tones;
    final sorted = [...all.where((q) => !q.answered), ...all.where((q) => q.answered)];
    if (sorted.isEmpty) {
      return Padding(
        padding: const EdgeInsets.symmetric(vertical: 20),
        child: Text(room.teaching ? 'Questions from the class show here.' : 'Nobody has asked anything yet. Be the first.', style: context.quiet),
      );
    }
    return Column(
      children: [
        for (final q in sorted)
          Container(
            key: ValueKey(q.id),
            padding: const EdgeInsets.symmetric(vertical: 12),
            decoration: BoxDecoration(
              border: Border(bottom: BorderSide(color: t.line)),
            ),
            child: Row(
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        q.text,
                        style: context.text.bodyMedium!.copyWith(fontWeight: FontWeight.w500, color: q.answered ? t.sub : null),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        [
                          if (q.mine) 'You' else q.by ?? 'Asked quietly',
                          if (q.answered) 'answered' else if (q.id == room.live!.asking) 'being answered now' else count(q.votes, 'vote'),
                        ].join(', '),
                        style: context.quiet.copyWith(fontSize: 13.5),
                      ),
                    ],
                  ),
                ),
                if (!q.answered && (room.teaching || !q.mine)) ...[
                  const SizedBox(width: 10),
                  Btn.quiet(
                    room.teaching ? (q.id == room.live!.asking ? 'Answered' : 'Answer now') : (q.voted ? 'Voted' : 'Me too'),
                    icon: !room.teaching && q.voted ? Icons.check_rounded : null,
                    onTap: () => _do(context, q),
                  ),
                ],
              ],
            ),
          ),
      ],
    );
  }
}

/// One line of typing with a button beside it.
class SendLine extends StatefulWidget {
  const SendLine({required this.hint, required this.button, required this.onSend, this.max = 200, super.key});
  final String hint, button;
  final int max;

  /// True when it was sent, and the line can be cleared.
  final Future<bool> Function(String text) onSend;
  @override
  State<SendLine> createState() => _SendLineState();
}

class _SendLineState extends State<SendLine> {
  final _text = TextEditingController();
  bool _busy = false;

  @override
  void dispose() {
    _text.dispose();
    super.dispose();
  }

  Future<void> _send() async {
    final words = _text.text.trim();
    if (words.isEmpty || _busy) return;
    setState(() => _busy = true);
    final sent = await widget.onSend(words);
    if (!mounted) return;
    if (sent) _text.clear();
    setState(() => _busy = false);
  }

  @override
  Widget build(BuildContext context) => Row(
    crossAxisAlignment: CrossAxisAlignment.end,
    children: [
      Expanded(
        child: TextField(
          controller: _text,
          maxLength: widget.max,
          minLines: 1,
          maxLines: 3,
          textInputAction: TextInputAction.send,
          onSubmitted: (_) => _send(),
          decoration: InputDecoration(hintText: widget.hint, counterText: ''),
        ),
      ),
      const SizedBox(width: 8),
      Btn(widget.button, busy: _busy, onTap: _send),
    ],
  );
}

extension StepLook on PlanStepKind {
  String get label => switch (this) {
    PlanStepKind.talk || PlanStepKind.unknown => 'Talk',
    PlanStepKind.slides => 'Slides',
    PlanStepKind.poll => 'Poll',
    PlanStepKind.task => 'Try it',
    PlanStepKind.groups => 'Small groups',
    PlanStepKind.questions => 'Questions',
    PlanStepKind.close => 'Before you go',
  };
  IconData get icon => switch (this) {
    PlanStepKind.talk || PlanStepKind.unknown => Icons.mic_none_rounded,
    PlanStepKind.slides => Icons.co_present_outlined,
    PlanStepKind.poll => Icons.bar_chart_rounded,
    PlanStepKind.task => Icons.edit_note_rounded,
    PlanStepKind.groups => Icons.groups_outlined,
    PlanStepKind.questions => Icons.question_answer_outlined,
    PlanStepKind.close => Icons.check_rounded,
  };
}

/// How sure someone feels, in the order the server counts them.
const sureness = ['I’ve got it', 'Nearly', 'Not yet'];

/// Builds again as time passes.
class Ticking extends StatefulWidget {
  const Ticking({required this.builder, this.every = const Duration(seconds: 1), super.key});
  final Duration every;
  final WidgetBuilder builder;
  @override
  State<Ticking> createState() => _TickingState();
}

class _TickingState extends State<Ticking> {
  late final _timer = Timer.periodic(widget.every, (_) => setState(() {}));

  @override
  void initState() {
    super.initState();
    _timer.isActive;
  }

  @override
  void dispose() {
    _timer.cancel();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => widget.builder(context);
}

/// Several panels behind one row of names.
class Tabs extends StatefulWidget {
  const Tabs({required this.tabs, this.start = 0, this.end, super.key});
  final Map<String, WidgetBuilder> tabs;
  final int start;

  /// Beside the names, like a way to close.
  final Widget? end;
  @override
  State<Tabs> createState() => _TabsState();
}

class _TabsState extends State<Tabs> {
  late int _at = widget.start;

  @override
  Widget build(BuildContext context) {
    final names = widget.tabs.keys.toList(), at = _at.clamp(0, names.length - 1);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Row(
          children: [
            Expanded(
              child: SingleChildScrollView(
                scrollDirection: Axis.horizontal,
                child: Segments(items: {for (final (i, n) in names.indexed) i: n}, value: at, onChanged: (i) => setState(() => _at = i)),
              ),
            ),
            if (widget.end != null) ...[const SizedBox(width: 10), widget.end!],
          ],
        ),
        const SizedBox(height: 10),
        Expanded(
          child: KeyedSubtree(key: ValueKey(at), child: widget.tabs.values.elementAt(at)(context)),
        ),
      ],
    );
  }
}

/// The class tools on a phone: a sheet that keeps up with the class.
Future<void> showTools(BuildContext context, Classroom room, WidgetBuilder builder) {
  final theme = Theme.of(context);
  return showModalBottomSheet<void>(
    context: context,
    isScrollControlled: true,
    useSafeArea: true,
    backgroundColor: context.tones.bg,
    shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(24))),
    sheetAnimationStyle: AnimationStyle(duration: context.move, reverseDuration: context.move),
    builder: (context) => Theme(
      data: theme,
      child: FractionallySizedBox(
        heightFactor: .82,
        child: Padding(
          padding: EdgeInsets.fromLTRB(16, 14, 16, 12 + MediaQuery.viewInsetsOf(context).bottom + MediaQuery.paddingOf(context).bottom),
          child: ListenableBuilder(listenable: room, builder: (context, _) => builder(context)),
        ),
      ),
    ),
  );
}

/// Pictures off, for people paying for data.
class LightRow extends StatelessWidget {
  const LightRow(this.room, {super.key});
  final Classroom room;
  @override
  Widget build(BuildContext context) => MergeSemantics(
    child: Row(
      children: [
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('Use less data', style: context.text.labelLarge),
              Text('Sound and slides only, no cameras', style: context.quiet.copyWith(fontSize: 13.5)),
            ],
          ),
        ),
        Switch(value: room.call.light, activeThumbColor: context.tones.onFill, activeTrackColor: context.tones.fill, onChanged: (v) => room.call.light = v),
      ],
    ),
  );
}

/// How a class fits the screen: on a phone, a phone on its side, or with the tools always open.
class ClassLayout extends StatelessWidget {
  const ClassLayout({required this.top, required this.stage, required this.under, required this.dock, required this.tools, this.share = .4, super.key});
  final Widget top, stage, tools;
  final List<Widget> under;

  /// The row of buttons. It gets a button for the tools when they aren't already showing.
  final Widget Function({required bool toolsOpen}) dock;

  /// The most of a phone's height the stage takes.
  final double share;

  /// A row of buttons can't grow for ever. Each also has its name for people who listen to the screen.
  Widget _row(bool toolsOpen) => MediaQuery.withClampedTextScaling(maxScaleFactor: 1.3, child: dock(toolsOpen: toolsOpen));

  static bool sideways(BuildContext context) {
    final s = MediaQuery.sizeOf(context);
    return s.height < 520 && s.width > s.height;
  }

  @override
  Widget build(BuildContext context) {
    final size = MediaQuery.sizeOf(context);
    if (sideways(context)) {
      return Row(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Expanded(
            flex: 3,
            child: Padding(
              padding: const EdgeInsets.all(12),
              child: Center(child: stage),
            ),
          ),
          Expanded(
            flex: 2,
            child: Column(
              children: [
                top,
                Expanded(
                  child: ListView(padding: const EdgeInsets.symmetric(horizontal: 12), children: under),
                ),
                _row(false),
              ],
            ),
          ),
        ],
      );
    }
    if (size.width < 900) {
      return Column(
        children: [
          top,
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 12),
            child: ConstrainedBox(
              constraints: BoxConstraints(maxHeight: size.height * share),
              child: stage,
            ),
          ),
          Expanded(
            child: ListView(padding: const EdgeInsets.symmetric(horizontal: 12), children: under),
          ),
          _row(false),
        ],
      );
    }
    return Column(
      children: [
        top,
        Expanded(
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Expanded(
                child: Column(
                  children: [
                    Expanded(
                      child: ListView(
                        padding: const EdgeInsets.symmetric(horizontal: 24),
                        children: [
                          Center(
                            child: ConstrainedBox(
                              constraints: BoxConstraints(maxHeight: size.height * (share + .12)),
                              child: stage,
                            ),
                          ),
                          for (final w in under)
                            Center(
                              child: ConstrainedBox(constraints: const BoxConstraints(maxWidth: 760), child: w),
                            ),
                        ],
                      ),
                    ),
                    Center(
                      child: ConstrainedBox(constraints: const BoxConstraints(maxWidth: 560), child: _row(true)),
                    ),
                  ],
                ),
              ),
              Container(
                width: 396,
                margin: const EdgeInsets.fromLTRB(0, 0, 16, 16),
                padding: const EdgeInsets.all(14),
                decoration: BoxDecoration(
                  color: context.tones.bg,
                  border: Border.all(color: context.tones.line),
                  borderRadius: BorderRadius.circular(22),
                ),
                child: tools,
              ),
            ],
          ),
        ),
      ],
    );
  }
}
