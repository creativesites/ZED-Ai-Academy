import 'dart:math';

import 'package:cs_api/cs_api.dart';
import 'package:cs_design/cs_design.dart';
import 'package:cs_frame/cs_frame.dart';
import 'package:cs_live/cs_live.dart';
import 'package:go_router/go_router.dart';

import 'class_finish.dart';
import 'class_plan.dart';

String teachPath(ClassTime c) => Uri(path: '/class/${c.key}', queryParameters: {'title': c.title, 'academy': c.academyId}).toString();

/// One class, for the person teaching: the plan, then the class, then the register and recap.
class TeachPage extends StatelessWidget {
  const TeachPage({required this.classKey, required this.title, required this.academyId, required this.path, super.key});
  final String classKey, title, academyId, path;

  @override
  Widget build(BuildContext context) => ClassPage(
    classKey: classKey,
    teaching: true,
    title: title,
    academyId: academyId,
    path: path,
    builder: (context, room) {
      if (room.room == null) return SubPage(back: '/today', title: title, child: classProblem(context, room));
      return switch (room.live!.time.state) {
        ClassTimeState.on => _Teaching(room),
        ClassTimeState.planned || ClassTimeState.unknown => PlanPage(room),
        ClassTimeState.ended || ClassTimeState.done => FinishPage(classKey: classKey, academyId: academyId),
      };
    },
  );
}

class _Teaching extends StatelessWidget {
  const _Teaching(this.room);
  final Classroom room;

  Future<void> _end(BuildContext context) async {
    final sure = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        backgroundColor: context.tones.panel,
        title: Text('End the class for everyone?', style: context.text.titleLarge),
        content: Text('You can check the register and send the recap next.', style: context.text.bodyMedium),
        actions: [
          Btn.quiet('Carry on', onTap: () => Navigator.pop(context, false)),
          Btn('End class', onTap: () => Navigator.pop(context, true)),
        ],
      ),
    );
    if (sure == true && context.mounted) await attempt(context, () => room.lead(const LiveLead(what: LiveLeadWhat.end)));
  }

  @override
  Widget build(BuildContext context) {
    final r = room.room!, c = r.live, step = c.step!;
    final note = r.plan[step.index].note;
    final stage = Stack(
      children: [
        ClassStage(room),
        if (step.kind == PlanStepKind.slides && r.slide > 0)
          Positioned(
            left: 8,
            bottom: 8,
            child: IconButton.filled(
              onPressed: () => attempt(context, () => room.lead(LiveLead(what: LiveLeadWhat.slide, index: r.slide - 1))),
              tooltip: 'Slide before',
              style: IconButton.styleFrom(backgroundColor: const Color(0xCC131416), foregroundColor: const Color(0xFFF2F2F0), minimumSize: const Size(44, 44)),
              icon: const Icon(Icons.chevron_left_rounded),
            ),
          ),
        if (step.kind == PlanStepKind.slides && r.plan[step.index].slides.length > 1)
          Positioned(
            right: 10,
            bottom: 10,
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 3),
              decoration: BoxDecoration(color: const Color(0xCC131416), borderRadius: BorderRadius.circular(8)),
              child: Text(
                '${r.slide + 1} of ${r.plan[step.index].slides.length}',
                style: context.text.bodySmall!.copyWith(fontSize: 13, color: const Color(0xFFF2F2F0)),
              ),
            ),
          ),
      ],
    );
    final under = [
      if (note.isNotEmpty)
        Padding(
          padding: const EdgeInsets.only(top: 12),
          child: Text(note, style: context.quiet),
        ),
      const SizedBox(height: 12),
      _Attention(room),
      _Class(room),
    ];
    Widget dock({required bool toolsOpen}) => Padding(
      padding: const EdgeInsets.fromLTRB(12, 8, 12, 12),
      child: Row(
        children: [
          Devices(room),
          const SizedBox(width: 8),
          Expanded(child: _Next(room, onEnd: () => _end(context))),
          if (!toolsOpen) ...[
            const SizedBox(width: 8),
            DockButton(
              Icons.view_agenda_outlined,
              'Plan, questions and board',
              count: c.questions.where((q) => !q.answered).length,
              onTap: () => showTools(context, room, (context) => room.on ? _Tools(room, close: true) : const SizedBox.shrink()),
            ),
          ],
        ],
      ),
    );
    final top = Column(
      children: [
        Ticking(
          builder: (context) {
            final gone = room.now.difference(step.startedAt).inSeconds, left = step.minutes * 60 - gone;
            return Column(
              children: [
                ClassTop(
                  title: step.title,
                  below: Text(
                    '${clock(DateTime.now())} · ${left >= 60
                        ? '${(left / 60).round()} min left on this'
                        : left >= 0
                        ? 'Less than a minute left'
                        : left > -60
                        ? 'Time for the next part'
                        : '${-left ~/ 60} min over'}',
                    style: left < 0 ? TextStyle(color: context.tones.no) : null,
                  ),
                  onBack: () => context.canPop() ? context.pop() : context.go('/today'),
                  end: Btn.quiet('End', onTap: () => _end(context)),
                ),
                Padding(
                  padding: const EdgeInsets.fromLTRB(16, 2, 16, 12),
                  child: PlanStrip(steps: r.plan, now: step.index, done: gone / (step.minutes * 60)),
                ),
              ],
            );
          },
        ),
        ConnectionNote(room),
      ],
    );
    return Scaffold(
      body: SafeArea(
        child: ClassLayout(
          top: top,
          stage: AspectRatio(aspectRatio: 1.6, child: stage),
          share: .3,
          under: under,
          dock: dock,
          tools: _Tools(room),
        ),
      ),
    );
  }
}

/// Moves the class on. Always one button, that says what happens next.
class _Next extends StatefulWidget {
  const _Next(this.room, {required this.onEnd});
  final Classroom room;
  final VoidCallback onEnd;
  @override
  State<_Next> createState() => _NextState();
}

class _NextState extends State<_Next> {
  bool _busy = false;

  @override
  Widget build(BuildContext context) {
    final room = widget.room, r = room.room!, step = r.live.step!, next = step.index + 1;
    final (String label, Future<void> Function()? go) = switch (step.kind) {
      PlanStepKind.slides when r.slide + 1 < r.plan[step.index].slides.length => (
        'Next slide',
        () => room.lead(LiveLead(what: LiveLeadWhat.slide, index: r.slide + 1)),
      ),
      PlanStepKind.poll when step.tally == null => ('Show the votes', () => room.lead(const LiveLead(what: LiveLeadWhat.show))),
      PlanStepKind.groups when room.visiting != null => ('Leave the table', () => room.visit(null)),
      _ when next >= r.plan.length => ('End class', null),
      PlanStepKind.groups => ('Bring everyone back', () => room.lead(LiveLead(what: LiveLeadWhat.step, index: next))),
      _ => ('Next: ${r.plan[next].title}', () => room.lead(LiveLead(what: LiveLeadWhat.step, index: next))),
    };
    return Btn(
      label,
      wide: true,
      busy: _busy,
      onTap: go == null
          ? widget.onEnd
          : () async {
              if (_busy) return;
              setState(() => _busy = true);
              await attempt(context, go);
              if (mounted) setState(() => _busy = false);
            },
    );
  }
}

/// The one thing in the room that most needs the teacher.
class _Attention extends StatelessWidget {
  const _Attention(this.room);
  final Classroom room;

  @override
  Widget build(BuildContext context) {
    final r = room.room!, c = r.live, names = shortNames(c.seats);
    String who(String id) => names[id] ?? 'Someone';
    final here = c.seats.where((s) => s.here).toList(), hereIds = {for (final s in here) s.id};
    final hands = here.where((s) => s.hand && s.id != c.speakerId).toList();
    final lost = r.marks.where((m) => m.lost && hereIds.contains(m.id)).toList();
    final stuck = c.step!.kind == PlanStepKind.task ? r.marks.where((m) => m.answer == 1 && hereIds.contains(m.id)).toList() : const <SeatMark>[];
    final asking = c.questions.where((q) => q.id == c.asking).firstOrNull;
    void lead(LiveLead a) => attempt(context, () => room.lead(a));

    final (String, String?, List<Widget>)? card = switch (null) {
      _ when c.speakerId != null => (
        '${who(c.speakerId!)} is speaking',
        'Everyone can hear them.',
        [Btn('Thank them', onTap: () => lead(const LiveLead(what: LiveLeadWhat.speaker)))],
      ),
      _ when hands.isNotEmpty => (
        hands.length == 1 ? '${who(hands.first.id)} has a hand up' : '${who(hands.first.id)} and ${count(hands.length - 1, 'other')} have a hand up',
        null,
        [
          Btn(
            'Bring them in',
            onTap: () => lead(LiveLead(what: LiveLeadWhat.speaker, personId: hands.first.id)),
          ),
          Btn.quiet(
            'Not now',
            onTap: () => lead(LiveLead(what: LiveLeadWhat.lowerHand, personId: hands.first.id)),
          ),
        ],
      ),
      _ when lost.isNotEmpty => (
        lost.length == 1 ? '${who(lost.first.id)} is lost' : '${count(lost.length, 'person', 'people')} are lost',
        'Only you can see this. Try saying it another way.',
        [Btn('I’ve said it again', onTap: () => lead(const LiveLead(what: LiveLeadWhat.again)))],
      ),
      _ when stuck.isNotEmpty => (
        stuck.length == 1 ? '${who(stuck.first.id)} is stuck' : '${count(stuck.length, 'person', 'people')} are stuck',
        null,
        [
          Btn(
            'Ask ${who(stuck.first.id)}',
            onTap: () => lead(LiveLead(what: LiveLeadWhat.speaker, personId: stuck.first.id)),
          ),
        ],
      ),
      _ when asking != null => (
        asking.text,
        asking.by == null ? 'Asked quietly' : 'From ${asking.by}',
        [
          Btn(
            'Answered',
            onTap: () => lead(LiveLead(what: LiveLeadWhat.answered, questionId: asking.id)),
          ),
        ],
      ),
      _ => null,
    };
    return AnimatedSize(
      duration: context.move,
      alignment: Alignment.topCenter,
      child: card == null
          ? const SizedBox(width: double.infinity)
          : Padding(
              padding: const EdgeInsets.only(bottom: 16),
              child: Semantics(
                liveRegion: true,
                container: true,
                child: Panel(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      Text(card.$1, style: context.text.titleMedium),
                      if (card.$2 != null) Text(card.$2!, style: context.quiet),
                      const SizedBox(height: 12),
                      Wrap(spacing: 8, runSpacing: 8, children: card.$3),
                    ],
                  ),
                ),
              ),
            ),
    );
  }
}

typedef _Pile = ({String title, List<Seat> people, int? table});

/// The class, sorted by what matters now. Faces walk to their new place when it changes.
class _Class extends StatelessWidget {
  const _Class(this.room);
  final Classroom room;

  List<_Pile> _piles() {
    final r = room.room!, c = r.live, step = c.step!, marks = {for (final m in r.marks) m.id: m};
    final here = c.seats.where((s) => s.here).toList(), away = c.seats.where((s) => !s.here).toList();
    List<_Pile> by(List<String> names, String none, [List<int>? order]) => [
      for (final i in order ?? List.generate(names.length, (i) => i))
        (title: names[i], people: here.where((s) => marks[s.id]?.answer == i).toList(), table: null),
      (title: none, people: here.where((s) => marks[s.id]?.answer == null).toList(), table: null),
    ];
    return [
      ...switch (step.kind) {
        PlanStepKind.poll => by(step.options, 'Still to vote'),
        PlanStepKind.task => by(const ['Done', 'Stuck'], 'Working on it', const [1, 0]),
        PlanStepKind.close => by(sureness, 'Still to say'),
        PlanStepKind.groups => [
          for (var i = 0; i < r.tables; i++) (title: 'Table ${i + 1}', people: here.where((s) => s.table == i).toList(), table: i),
          (title: 'Finding a table', people: here.where((s) => s.table == null).toList(), table: null),
        ],
        _ => [(title: 'Here', people: here, table: null)],
      }.where((p) => p.people.isNotEmpty || p.table != null),
      if (away.isNotEmpty) (title: 'Not here', people: away, table: null),
    ];
  }

  Future<void> _person(BuildContext context, Seat s) async {
    final r = room.room!, c = r.live, speaking = c.speakerId == s.id;
    final what = await showDialog<LiveLead>(
      context: context,
      builder: (context) => SimpleDialog(
        backgroundColor: context.tones.panel,
        title: Text(s.name, style: context.text.titleLarge),
        children: [
          for (final (label, lead) in [
            if (s.here && !speaking) ('Bring them in to speak', LiveLead(what: LiveLeadWhat.speaker, personId: s.id)),
            if (speaking) ('Stop them speaking to everyone', const LiveLead(what: LiveLeadWhat.speaker)),
            if (s.hand) ('Lower their hand', LiveLead(what: LiveLeadWhat.lowerHand, personId: s.id)),
            if (c.step!.kind == PlanStepKind.groups && s.here)
              for (var i = 0; i < r.tables; i++)
                if (i != s.table) ('Move to table ${i + 1}', LiveLead(what: LiveLeadWhat.table, personId: s.id, index: i)),
          ])
            SimpleDialogOption(
              padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 13),
              onPressed: () => Navigator.pop(context, lead),
              child: Text(label, style: context.text.bodyLarge),
            ),
          if (!s.here)
            Padding(
              padding: const EdgeInsets.fromLTRB(24, 4, 24, 12),
              child: Text('Not in class at the moment.', style: context.quiet),
            ),
        ],
      ),
    );
    if (what != null && context.mounted) await attempt(context, () => room.lead(what));
  }

  @override
  Widget build(BuildContext context) {
    final r = room.room!, c = r.live, t = context.tones, marks = {for (final m in r.marks) m.id: m}, names = shortNames(c.seats), piles = _piles();
    if (c.seats.isEmpty) return Text('Nobody is in this class yet. Add students to its group from People.', style: context.quiet);
    return MediaQuery.withClampedTextScaling(
      maxScaleFactor: 1.35,
      child: LayoutBuilder(
        builder: (context, box) {
          final cell = 48 + 24 * MediaQuery.textScalerOf(context).scale(1);
          final words = MediaQuery.textScalerOf(context).scale(13) * 1.45, high = 48 + 6 + words + 10, head = max(44.0, words + 18);
          // Side by side when there is room, so the whole class shows at once.
          final columns = max(1, min(piles.length, box.maxWidth ~/ 230)), wide = box.maxWidth / columns, across = max(1, (wide - 12) ~/ cell);
          final titles = <Widget>[], faces = <String, Widget>{}, deep = List.filled(columns, 0.0);
          for (final (n, p) in piles.indexed) {
            final column = n % columns, x = column * wide;
            var y = deep[column];
            titles.add(
              AnimatedPositioned(
                key: ValueKey('t${p.title}'),
                duration: context.move,
                curve: Curves.easeOutCubic,
                left: x,
                width: wide - 12,
                top: y,
                height: head,
                child: Row(
                  children: [
                    Expanded(
                      child: Text.rich(
                        TextSpan(
                          text: p.title,
                          children: [
                            TextSpan(
                              text: '  ${p.people.length}',
                              style: TextStyle(color: t.sub, fontWeight: FontWeight.w400),
                            ),
                          ],
                        ),
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: context.text.labelLarge,
                      ),
                    ),
                    if (p.table != null && p.people.isNotEmpty)
                      TextButton(
                        onPressed: () => room.visit(room.visiting == p.table ? null : p.table),
                        style: TextButton.styleFrom(foregroundColor: t.ink, minimumSize: const Size(64, 44)),
                        child: Text(
                          room.visiting == p.table ? 'Leave' : 'Drop in',
                          semanticsLabel: '${room.visiting == p.table ? 'Leave' : 'Drop in on'} ${p.title}',
                        ),
                      ),
                  ],
                ),
              ),
            );
            y += head;
            for (final (i, s) in p.people.indexed) {
              final lost = marks[s.id]?.lost ?? false, talking = s.id == c.speakerId || room.call.talking.contains(s.id);
              faces[s.id] = AnimatedPositioned(
                key: ValueKey(s.id),
                duration: context.move * 2,
                curve: Curves.easeInOutCubic,
                // Lined up with the title, which starts where the face does.
                left: x - (cell - 48) / 2 + (i % across) * cell,
                top: y + (i ~/ across) * high,
                width: cell,
                height: high,
                child: Semantics(
                  button: true,
                  label: [s.name, p.title, if (s.hand) 'hand up', if (lost) 'lost', if (talking) 'speaking'].join(', '),
                  excludeSemantics: true,
                  child: InkWell(
                    borderRadius: BorderRadius.circular(14),
                    onTap: () => _person(context, s),
                    child: Opacity(
                      opacity: s.here ? 1 : .55,
                      child: Column(
                        children: [
                          Face(
                            s,
                            talking: talking,
                            badge: s.hand ? Icons.back_hand_outlined : (lost ? Icons.question_mark_rounded : null),
                            badgeColour: !s.hand && lost ? t.no : null,
                          ),
                          const SizedBox(height: 4),
                          Text(names[s.id]!, maxLines: 1, overflow: TextOverflow.ellipsis, style: context.text.bodySmall!.copyWith(fontSize: 13)),
                        ],
                      ),
                    ),
                  ),
                ),
              );
            }
            deep[column] = y + (p.people.length / across).ceil() * high + 4;
          }
          return SizedBox(
            height: deep.reduce(max) + 12,
            // The same order every time, so each face keeps its own movement.
            child: Stack(clipBehavior: Clip.none, children: [...titles, for (final s in c.seats) ?faces[s.id]]),
          );
        },
      ),
    );
  }
}

class _Tools extends StatelessWidget {
  const _Tools(this.room, {this.close = false});
  final Classroom room;
  final bool close;

  @override
  Widget build(BuildContext context) {
    final r = room.room!, waiting = r.live.questions.where((q) => !q.answered).length;
    void lead(LiveLead a) => attempt(context, () => room.lead(a));
    Widget option(String title, String about, Widget end) => Padding(
      padding: const EdgeInsets.only(bottom: 16),
      child: MergeSemantics(
        child: Row(
          children: [
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(title, style: context.text.labelLarge),
                  Text(about, style: context.quiet.copyWith(fontSize: 13.5)),
                ],
              ),
            ),
            const SizedBox(width: 10),
            end,
          ],
        ),
      ),
    );
    return Tabs(
      end: close ? SquareButton(Icons.close_rounded, 'Close', () => Navigator.pop(context)) : null,
      start: waiting > 0 ? 1 : 0,
      tabs: {
        'Plan': (context) => ListView(
          children: [
            PlanEditor(
              room,
              onGo: (i) async {
                final ok = await attempt(context, () => room.lead(LiveLead(what: LiveLeadWhat.step, index: i)));
                if (ok && close && context.mounted) Navigator.pop(context);
              },
            ),
          ],
        ),
        'Questions': (_) => SingleChildScrollView(child: QuestionList(room)),
        'Board': (context) => Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Expanded(
              child: ListView(
                children: [
                  if (r.live.board.isEmpty) Text('Write a word or a rule. Everyone sees it, and it goes in the recap.', style: context.quiet),
                  for (final (i, line) in r.live.board.indexed)
                    Row(
                      children: [
                        Expanded(child: Text(line, style: context.text.bodyLarge)),
                        IconButton(
                          onPressed: () => lead(LiveLead(what: LiveLeadWhat.unboard, index: i)),
                          tooltip: 'Rub out $line',
                          icon: Icon(Icons.close_rounded, size: 20, color: context.tones.sub),
                        ),
                      ],
                    ),
                ],
              ),
            ),
            const SizedBox(height: 8),
            SendLine(
              hint: 'Write on the board',
              button: 'Write',
              onSend: (words) => attempt(context, () => room.lead(LiveLead(what: LiveLeadWhat.board, text: words))),
            ),
          ],
        ),
        'Class': (context) => ListView(
          children: [
            option(
              'Everyone may speak',
              'Off, people raise a hand first',
              Switch(
                value: r.openMics,
                activeThumbColor: context.tones.onFill,
                activeTrackColor: context.tones.fill,
                onChanged: (v) => lead(LiveLead(what: LiveLeadWhat.talk, on: v)),
              ),
            ),
            if (r.live.step!.kind == PlanStepKind.groups)
              option(
                'Deal the tables again',
                'Puts people who voted differently together',
                Btn.quiet('Mix', onTap: () => lead(const LiveLead(what: LiveLeadWhat.mix, on: true))),
              ),
            LightRow(room),
          ],
        ),
      },
    );
  }
}
