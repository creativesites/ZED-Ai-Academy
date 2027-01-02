import 'package:cs_api/cs_api.dart';
import 'package:cs_design/cs_design.dart';

import 'call.dart';
import 'classroom.dart';
import 'faces.dart';
import 'paper.dart';

/// What the whole class is looking at. The teacher's app shows this same widget, so both always match.
class ClassStage extends StatelessWidget {
  const ClassStage(this.room, {super.key});
  final Classroom room;

  static const back = Color(0xFF131416);

  @override
  Widget build(BuildContext context) {
    final live = room.live, step = room.step;
    return AspectRatio(
      aspectRatio: 1.6,
      child: ClipRRect(
        borderRadius: BorderRadius.circular(18),
        child: ColoredBox(
          color: back,
          child: MediaQuery.withClampedTextScaling(
            maxScaleFactor: 1.2,
            child: Theme(
              data: csTheme(Brightness.dark),
              child: AnimatedSwitcher(
                duration: context.move,
                child: live == null || step == null
                    ? const SizedBox.expand()
                    : KeyedSubtree(
                        key: ValueKey(_scene(live, step)),
                        child: SizedBox.expand(child: _content(live, step)),
                      ),
              ),
            ),
          ),
        ),
      ),
    );
  }

  int? get _table => room.teaching ? room.visiting : room.live?.me.table;

  /// Changes when the picture should change over, and not when it only updates.
  String _scene(LiveClass c, LiveStep s) => '${s.id} ${s.slide?.title} ${s.slide?.lines.length} ${s.tally != null} ${c.speakerId} ${c.asking} $_table';

  Widget _content(LiveClass c, LiveStep s) {
    final speaker = c.seats.where((x) => x.id == c.speakerId).firstOrNull, teacher = c.teacher;
    final asked = c.questions.where((q) => q.id == c.asking).firstOrNull;
    if (s.kind == PlanStepKind.groups) {
      final table = _table;
      if (table == null) return WordsPaper('In small groups', s.question.isEmpty ? s.title : s.question);
      return _Tiles(room, [...c.seats.where((x) => x.table == table && x.here), if (room.teaching && teacher != null) teacher]);
    }
    return switch (s.kind) {
      PlanStepKind.slides => s.slide == null ? WordsPaper('Slides', s.title) : SlidePaper(s.slide!),
      PlanStepKind.poll => s.tally == null ? WordsPaper('Quick poll', s.question) : TallyPaper(question: s.question, options: s.options, tally: s.tally!),
      PlanStepKind.task => WordsPaper('Your turn', s.question),
      PlanStepKind.questions when asked != null => WordsPaper(asked.by == null ? 'Someone asks' : '${asked.by} asks', asked.text),
      _ when speaker != null => _Tiles(room, [speaker]),
      PlanStepKind.questions => const WordsPaper('Questions', 'What would you like to know?'),
      _ => teacher == null ? WordsPaper('Now', s.title) : _Tiles(room, [teacher]),
    };
  }
}

/// One to six people, sharing the space.
class _Tiles extends StatelessWidget {
  const _Tiles(this.room, this.people);
  final Classroom room;
  final List<Seat> people;

  @override
  Widget build(BuildContext context) {
    final shown = people.take(6).toList(), across = shown.length < 2 ? 1 : (shown.length < 5 ? 2 : 3);
    final rows = [for (var i = 0; i < shown.length; i += across) shown.sublist(i, (i + across).clamp(0, shown.length))];
    return Padding(
      padding: EdgeInsets.all(shown.length == 1 ? 0 : 4),
      child: Column(
        children: [
          for (final row in rows)
            Expanded(
              child: Row(
                children: [
                  for (final p in row)
                    Expanded(
                      child: Padding(
                        padding: EdgeInsets.all(shown.length == 1 ? 0 : 3),
                        child: _Tile(room, p, alone: shown.length == 1),
                      ),
                    ),
                ],
              ),
            ),
        ],
      ),
    );
  }
}

class _Tile extends StatelessWidget {
  const _Tile(this.room, this.person, {required this.alone});
  final Classroom room;
  final Seat person;
  final bool alone;

  @override
  Widget build(BuildContext context) {
    final t = context.tones, call = room.call, picture = call.picture(person.id), talking = call.talking.contains(person.id);
    final me = person.id == room.meId;
    return Semantics(
      label: '${me ? 'You' : person.name}${talking ? ', speaking' : ''}',
      excludeSemantics: true,
      child: AnimatedContainer(
        duration: context.move,
        clipBehavior: Clip.antiAlias,
        foregroundDecoration: BoxDecoration(
          borderRadius: BorderRadius.circular(alone ? 18 : 12),
          border: Border.all(color: talking ? t.yes : Colors.transparent, width: 2.5),
        ),
        decoration: BoxDecoration(color: const Color(0xFF212327), borderRadius: BorderRadius.circular(alone ? 18 : 12)),
        child: LayoutBuilder(
          builder: (context, box) => Stack(
            children: [
              if (picture != null)
                Positioned.fill(child: picture)
              else
                Positioned.fill(
                  // Clear of the name below.
                  bottom: box.maxHeight < 200 ? 32 : 0,
                  child: Center(child: Face(person, size: (box.biggest.shortestSide * .46).clamp(28, 180))),
                ),
              Positioned(
                left: 8,
                bottom: 8,
                right: 8,
                child: Align(
                  alignment: Alignment.bottomLeft,
                  child: Container(
                    padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                    decoration: BoxDecoration(color: const Color(0xCC131416), borderRadius: BorderRadius.circular(8)),
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        if (call.state == CallState.on && !call.micOf(person.id)) ...[
                          Icon(Icons.mic_off_outlined, size: 14, color: t.no),
                          const SizedBox(width: 5),
                        ],
                        Flexible(
                          child: Text(
                            me ? 'You' : person.name,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: context.text.bodySmall!.copyWith(fontSize: 13),
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
