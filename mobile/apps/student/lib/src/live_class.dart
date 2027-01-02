import 'dart:async';

import 'package:cs_api/cs_api.dart';
import 'package:cs_design/cs_design.dart';
import 'package:cs_frame/cs_frame.dart';
import 'package:cs_live/cs_live.dart';
import 'package:go_router/go_router.dart';

String classPath(ClassTime c) => Uri(path: '/class/${c.key}', queryParameters: {'title': c.title, 'academy': c.academyId}).toString();
String recapPath(String key) => '/class/$key/recap';

/// One live class, from the waiting room to the end.
class LiveClassPage extends StatelessWidget {
  const LiveClassPage({required this.classKey, required this.title, required this.academyId, required this.path, super.key});
  final String classKey, title, academyId, path;

  @override
  Widget build(BuildContext context) => ClassPage(
    classKey: classKey,
    teaching: false,
    title: title,
    academyId: academyId,
    path: path,
    builder: (context, room) {
      final live = room.live;
      if (live == null) return SubPage(back: '/timetable', title: title, child: classProblem(context, room));
      return switch (live.time.state) {
        // The lights go down while a class is on.
        ClassTimeState.on => Theme(data: csTheme(Brightness.dark), child: _InClass(room)),
        ClassTimeState.planned || ClassTimeState.unknown => _Waiting(room),
        ClassTimeState.ended || ClassTimeState.done => _Over(room),
      };
    },
  );
}

void _away(BuildContext context) => context.canPop() ? context.pop() : context.go('/timetable');

class _Waiting extends StatelessWidget {
  const _Waiting(this.room);
  final Classroom room;

  @override
  Widget build(BuildContext context) {
    final c = room.live!, teacher = c.teacher;
    return SubPage(
      back: '/timetable',
      child: Ticking(
        every: const Duration(seconds: 5),
        builder: (context) {
          final left = c.time.startsAt.difference(room.now);
          return Column720(
            max: 520,
            children: [
              const SizedBox(height: 24),
              Semantics(
                header: true,
                child: Text(switch (left) {
                  _ when left.inMinutes < -1 => 'Your teacher will be here soon',
                  _ when left.inSeconds < 60 => 'Starting any moment',
                  _ when left.inMinutes < 60 => 'Starts in ${count(left.inMinutes, 'minute')}',
                  _ => 'Starts ${day(c.time.startsAt).toLowerCase()} at ${clock(c.time.startsAt)}',
                }, style: context.text.headlineMedium),
              ),
              const SizedBox(height: 8),
              Text('Stay on this page and you’ll go straight in.', style: context.quiet),
              const SizedBox(height: 24),
              Panel(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(c.time.title, style: context.text.titleLarge),
                    if (c.time.topic != null) Text(c.time.topic!, style: context.quiet),
                    const SizedBox(height: 14),
                    if (teacher != null)
                      Row(
                        children: [
                          Face(teacher, size: 40),
                          const SizedBox(width: 12),
                          Expanded(child: Text('With ${teacher.name}', style: context.text.bodyMedium)),
                        ],
                      ),
                  ],
                ),
              ),
              const SizedBox(height: 12),
              Panel(child: LightRow(room)),
              const SizedBox(height: 16),
              Text('Your microphone and camera start off. Raise your hand in class when you want to speak.', style: context.quiet),
            ],
          );
        },
      ),
    );
  }
}

class _Over extends StatelessWidget {
  const _Over(this.room);
  final Classroom room;
  @override
  Widget build(BuildContext context) {
    final done = room.live!.time.state == ClassTimeState.done;
    return SubPage(
      back: '/timetable',
      child: Empty(
        'That’s the end of class',
        body: done ? 'Your recap is ready.' : 'Your teacher is putting the recap together. It will be in your timetable, with your notes.',
        action: done
            ? Btn('See the recap', onTap: () => context.pushReplacement(recapPath(room.classKey)))
            : Btn('Back to your timetable', onTap: () => context.go('/timetable')),
      ),
    );
  }
}

class _InClass extends StatelessWidget {
  const _InClass(this.room);
  final Classroom room;

  Future<void> _leave(BuildContext context) async {
    final host = LiveHost.of(context), router = GoRouter.of(context);
    router.canPop() ? router.pop() : router.go('/timetable');
    await host.leave();
  }

  @override
  Widget build(BuildContext context) {
    final c = room.live!;
    final top = ClassTop(
      title: c.time.topic ?? c.time.title,
      below: Text('${c.step?.title ?? ''} · ${count(c.seats.where((s) => s.here).length, 'person', 'people')} here'),
      onBack: () => _away(context),
      end: Btn.quiet('Leave', onTap: () => _leave(context)),
    );
    final middle = [
      const SizedBox(height: 14),
      _Now(room),
      const SizedBox(height: 18),
      ClassSeats(seats: c.seats, meId: room.meId, talking: room.call.talking, speakerId: c.speakerId),
    ];
    return Scaffold(
      body: SafeArea(
        child: ClassLayout(
          top: Column(children: [top, ConnectionNote(room)]),
          stage: ClassStage(room),
          under: middle,
          dock: ({required toolsOpen}) => _Dock(room, tools: !toolsOpen),
          tools: _Tools(room),
        ),
      ),
    );
  }
}

/// The one thing this student can do now. It changes with the class.
class _Now extends StatelessWidget {
  const _Now(this.room);
  final Classroom room;

  @override
  Widget build(BuildContext context) {
    final c = room.live!, s = c.step;
    return AnimatedSwitcher(
      duration: context.move,
      child: s == null
          ? const SizedBox.shrink()
          : KeyedSubtree(
              key: ValueKey((s.id, c.me.speaking, s.tally != null)),
              child: SizedBox(width: double.infinity, child: _card(context, c, s)),
            ),
    );
  }

  Widget _card(BuildContext context, LiveClass c, LiveStep s) {
    if (c.me.speaking) {
      return const _Card('Everyone can hear you', body: 'Ask your question. Lower your hand when you’re done.');
    }
    if (c.me.hand) return _Card('Your hand is up', body: '${_first(c.teacher)} can see it, and will bring you in.');
    void choose(int i) => attempt(context, () => room.choose(i));
    return switch (s.kind) {
      PlanStepKind.poll => _Card(
        s.tally != null
            ? 'That’s how the class voted'
            : room.answer == null
            ? 'Pick one'
            : 'Your vote is in',
        body: s.tally == null && room.answer != null ? 'You can still change it.' : null,
        child: _Options(s.options, room.answer, s.tally, s.tally != null ? null : choose),
      ),
      PlanStepKind.task => _Card(
        switch (room.answer) {
          0 => 'Well done',
          1 => 'Keep trying',
          _ => 'How is it going?',
        },
        body: switch (room.answer) {
          0 => 'The class comes back together when everyone is ready.',
          1 => '${_first(c.teacher)} knows you’re stuck.',
          _ => null,
        },
        child: Row(
          children: [
            Expanded(child: _Choice('I’ve done it', room.answer == 0, () => choose(0))),
            const SizedBox(width: 8),
            Expanded(child: _Choice('I’m stuck', room.answer == 1, () => choose(1))),
          ],
        ),
      ),
      PlanStepKind.groups => _Card(
        c.me.table == null ? 'Finding you a table' : 'You’re at table ${c.me.table! + 1}',
        body: [if (s.question.isNotEmpty) s.question, if (c.me.mayTalk) 'Only your table hears you, so turn your microphone on.'].join('\n'),
      ),
      PlanStepKind.close => _Card(
        'How sure do you feel?',
        body: room.answer == null ? 'Only your teacher sees this.' : 'Thank you. That helps ${_first(c.teacher)} plan the next class.',
        child: _Options(sureness, room.answer, null, choose),
      ),
      _ => _Lost(room),
    };
  }

  static String _first(Seat? teacher) => teacher?.name.split(' ').first ?? 'Your teacher';
}

class _Card extends StatelessWidget {
  const _Card(this.title, {this.body, this.child});
  final String title;
  final String? body;
  final Widget? child;
  @override
  Widget build(BuildContext context) => Panel(
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Text(title, style: context.text.titleMedium),
        if (body != null && body!.isNotEmpty) ...[const SizedBox(height: 4), Text(body!, style: context.quiet)],
        if (child != null) ...[const SizedBox(height: 14), child!],
      ],
    ),
  );
}

class _Choice extends StatelessWidget {
  const _Choice(this.label, this.on, this.onTap);
  final String label;
  final bool on;
  final VoidCallback onTap;
  @override
  Widget build(BuildContext context) => Semantics(
    selected: on,
    child: on ? Btn(label, icon: Icons.check_rounded, wide: true, onTap: onTap) : Btn.quiet(label, wide: true, onTap: onTap),
  );
}

/// Answers to pick from. Once the teacher shows the votes, each fills up to its share.
class _Options extends StatelessWidget {
  const _Options(this.options, this.picked, this.tally, this.onPick);
  final List<String> options;
  final int? picked;
  final List<int>? tally;
  final ValueChanged<int>? onPick;

  @override
  Widget build(BuildContext context) {
    final t = context.tones, all = tally?.fold(0, (a, b) => a + b) ?? 0;
    return Column(
      children: [
        for (final (i, o) in options.indexed)
          Padding(
            padding: EdgeInsets.only(top: i == 0 ? 0 : 8),
            child: Semantics(
              button: onPick != null,
              selected: picked == i,
              child: Material(
                color: t.soft,
                clipBehavior: Clip.antiAlias,
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(14),
                  side: picked == i ? BorderSide(color: t.ink, width: 2) : BorderSide.none,
                ),
                child: InkWell(
                  onTap: onPick == null ? null : () => onPick!(i),
                  child: Stack(
                    children: [
                      if (tally != null)
                        Positioned.fill(
                          child: TweenAnimationBuilder<double>(
                            tween: Tween(begin: 0, end: all == 0 ? 0 : tally![i] / all),
                            duration: context.move * 3,
                            curve: Curves.easeOutCubic,
                            builder: (_, v, _) => FractionallySizedBox(
                              alignment: Alignment.centerLeft,
                              widthFactor: v,
                              child: ColoredBox(color: t.soft),
                            ),
                          ),
                        ),
                      ConstrainedBox(
                        constraints: const BoxConstraints(minHeight: 50),
                        child: Padding(
                          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                          child: Row(
                            children: [
                              Expanded(child: Text(o, style: context.text.labelLarge)),
                              if (tally != null)
                                Text('${all == 0 ? 0 : (tally![i] / all * 100).round()}%', style: context.text.labelLarge)
                              else if (picked == i)
                                Icon(Icons.check_rounded, size: 20, color: t.ink),
                            ],
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ),
          ),
      ],
    );
  }
}

class _Lost extends StatelessWidget {
  const _Lost(this.room);
  final Classroom room;
  @override
  Widget build(BuildContext context) {
    final lost = room.live!.me.lost;
    return Column(
      children: [
        Btn.quiet(
          lost ? 'Your teacher knows' : 'I’m lost',
          icon: lost ? Icons.check_rounded : Icons.help_outline_rounded,
          onTap: () => attempt(context, () => room.act(LiveAct(what: LiveActWhat.lost, on: !lost))),
        ),
        if (lost)
          Padding(
            padding: const EdgeInsets.only(top: 6),
            child: Text('Nobody else can see this.', style: context.quiet.copyWith(fontSize: 13.5)),
          ),
      ],
    );
  }
}

class _Dock extends StatelessWidget {
  const _Dock(this.room, {required this.tools});
  final Classroom room;
  final bool tools;

  @override
  Widget build(BuildContext context) {
    final me = room.live!.me, up = me.hand || me.speaking;
    void hand() => attempt(context, () => room.act(LiveAct(what: LiveActWhat.hand, on: !up)));
    return Padding(
      padding: const EdgeInsets.fromLTRB(12, 8, 12, 12),
      child: Row(
        children: [
          Devices(room),
          const SizedBox(width: 8),
          Expanded(
            child: up ? Btn.quiet('Lower hand', wide: true, onTap: hand) : Btn('Raise hand', icon: Icons.back_hand_outlined, wide: true, onTap: hand),
          ),
          if (tools) ...[
            const SizedBox(width: 8),
            DockButton(
              Icons.chat_bubble_outline_rounded,
              'Questions, board and notes',
              onTap: () => showTools(context, room, (context) => _Tools(room, close: true)),
            ),
          ],
        ],
      ),
    );
  }
}

class _Tools extends StatelessWidget {
  const _Tools(this.room, {this.close = false});
  final Classroom room;
  final bool close;

  @override
  Widget build(BuildContext context) => Tabs(
    end: close ? SquareButton(Icons.close_rounded, 'Close', () => Navigator.pop(context)) : null,
    tabs: {
      'Questions': (_) => _Questions(room),
      'Board': (context) => ListView(
        children: [
          if (room.live!.board.isEmpty) Text('What your teacher writes shows here.', style: context.quiet),
          for (final line in room.live!.board) BoardLine(line),
          const SizedBox(height: 18),
          LightRow(room),
        ],
      ),
      'My notes': (_) => _Notes(room),
    },
  );
}

class BoardLine extends StatelessWidget {
  const BoardLine(this.text, {super.key});
  final String text;
  @override
  Widget build(BuildContext context) => Container(
    padding: const EdgeInsets.symmetric(vertical: 10),
    decoration: BoxDecoration(
      border: Border(bottom: BorderSide(color: context.tones.line)),
    ),
    child: Text(text, style: context.text.bodyLarge),
  );
}

class _Questions extends StatefulWidget {
  const _Questions(this.room);
  final Classroom room;
  @override
  State<_Questions> createState() => _QuestionsState();
}

class _QuestionsState extends State<_Questions> {
  bool _quiet = false;

  @override
  Widget build(BuildContext context) => Column(
    crossAxisAlignment: CrossAxisAlignment.stretch,
    children: [
      Expanded(child: SingleChildScrollView(child: QuestionList(widget.room))),
      MergeSemantics(
        child: InkWell(
          onTap: () => setState(() => _quiet = !_quiet),
          child: Row(
            children: [
              Checkbox(value: _quiet, onChanged: (v) => setState(() => _quiet = v!)),
              Expanded(child: Text('Ask without my name', style: context.text.bodyMedium)),
            ],
          ),
        ),
      ),
      const SizedBox(height: 4),
      SendLine(
        hint: 'Ask the class',
        button: 'Ask',
        max: 300,
        onSend: (words) => attempt(context, () => widget.room.act(LiveAct(what: LiveActWhat.ask, text: words, on: _quiet))),
      ),
    ],
  );
}

class _Notes extends StatefulWidget {
  const _Notes(this.room);
  final Classroom room;
  @override
  State<_Notes> createState() => _NotesState();
}

class _NotesState extends State<_Notes> {
  late final _text = TextEditingController(text: widget.room.live!.me.notes);
  Timer? _wait;
  String _state = 'Only you can see these. They go in your recap.';

  void _typed(String _) {
    _wait?.cancel();
    _wait = Timer(const Duration(seconds: 1), _save);
  }

  Future<void> _save() async {
    _wait?.cancel();
    _wait = null;
    var state = 'Saved. Only you can see these.';
    try {
      await widget.room.act(LiveAct(what: LiveActWhat.notes, text: _text.text));
    } on Exception {
      state = 'Not saved yet. We’ll try again when you type.';
    }
    if (mounted) setState(() => _state = state);
  }

  @override
  void dispose() {
    // Closed in the middle of a thought.
    if (_wait != null) {
      _wait!.cancel();
      unawaited(widget.room.act(LiveAct(what: LiveActWhat.notes, text: _text.text)).catchError((Object _) {}));
    }
    _text.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => Column(
    crossAxisAlignment: CrossAxisAlignment.stretch,
    children: [
      Expanded(
        child: TextField(
          controller: _text,
          onChanged: _typed,
          expands: true,
          maxLines: null,
          maxLength: 4000,
          textAlignVertical: TextAlignVertical.top,
          decoration: const InputDecoration(hintText: 'Write anything you want to remember', counterText: ''),
        ),
      ),
      const SizedBox(height: 8),
      Text(_state, style: context.quiet.copyWith(fontSize: 13.5)),
    ],
  );
}
