import 'package:cs_api/cs_api.dart';
import 'package:cs_data/cs_data.dart';
import 'package:cs_design/cs_design.dart';
import 'package:cs_frame/cs_frame.dart';
import 'package:cs_worlds/cs_worlds.dart';
import 'package:go_router/go_router.dart';

import 'live_class.dart';
import 'world.dart';

class TimetablePage extends StatelessWidget {
  const TimetablePage({super.key});

  /// The way in shows from half an hour before.
  Widget _card(BuildContext context, ClassTime c, DateTime now) {
    final on = c.state == ClassTimeState.on, open = on || c.startsAt.difference(now).inMinutes < 30;
    void go() => context.push(classPath(c));
    return ClassCard(
      c,
      onTap: open ? go : null,
      action: !open
          ? null
          : on
          ? Btn('Join class', wide: true, onTap: go)
          : Btn.quiet('Wait for it to start', wide: true, onTap: go),
    );
  }

  @override
  Widget build(BuildContext context) => DocView(
    doc: Docs.timetable,
    builder: (context, list, _) {
      final now = DateTime.now();
      final days = <String, List<ClassTime>>{};
      for (final c in list.classes.where((c) => c.endsAt.isAfter(now) || c.state == ClassTimeState.on)) {
        days.putIfAbsent(day(c.startsAt), () => []).add(c);
      }
      return Column720(
        padding: const EdgeInsets.fromLTRB(20, 16, 20, 32),
        children: [
          Semantics(header: true, child: Text('Timetable', style: context.text.headlineMedium)),
          const SizedBox(height: 20),
          if (worldsSupported) const Padding(padding: EdgeInsets.only(bottom: 14), child: WorldDoor(WorldPlace.classroom)),
          if (days.isNotEmpty) const RemindMe(),
          if (days.isEmpty)
            const Padding(
              padding: EdgeInsets.only(top: 40),
              child: Empty('No classes this week', body: 'Classes from your academies show here.'),
            ),
          for (final MapEntry(:key, :value) in days.entries) ...[
            Padding(
              padding: const EdgeInsets.fromLTRB(4, 0, 4, 8),
              child: Semantics(header: true, child: Text(key, style: context.text.titleMedium)),
            ),
            for (final c in value) Padding(padding: const EdgeInsets.only(bottom: 10), child: _card(context, c, now)),
            const SizedBox(height: 14),
          ],
          if (list.recaps.isNotEmpty) ...[
            Padding(
              padding: const EdgeInsets.fromLTRB(4, 0, 4, 8),
              child: Semantics(header: true, child: Text('Recaps', style: context.text.titleMedium)),
            ),
            for (final c in list.recaps)
              Padding(
                padding: const EdgeInsets.only(bottom: 10),
                child: Panel(
                  onTap: () => context.push(recapPath(c.key)),
                  child: Row(
                    children: [
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(c.topic ?? c.title, style: context.text.titleMedium),
                            Text('${c.title}, ${day(c.startsAt)}', style: context.quiet),
                          ],
                        ),
                      ),
                      Icon(Icons.chevron_right_rounded, color: context.tones.sub),
                    ],
                  ),
                ),
              ),
          ],
        ],
      );
    },
  );
}
