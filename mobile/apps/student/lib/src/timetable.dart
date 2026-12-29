import 'package:cs_api/cs_api.dart';
import 'package:cs_data/cs_data.dart';
import 'package:cs_design/cs_design.dart';
import 'package:cs_frame/cs_frame.dart';

class TimetablePage extends StatelessWidget {
  const TimetablePage({super.key});

  @override
  Widget build(BuildContext context) => DocView(
    doc: Docs.timetable,
    builder: (context, list, _) {
      final now = DateTime.now();
      final days = <String, List<ClassTime>>{};
      for (final c in list.classes.where((c) => c.endsAt.isAfter(now))) {
        days.putIfAbsent(day(c.startsAt), () => []).add(c);
      }
      return Column720(
        padding: const EdgeInsets.fromLTRB(20, 16, 20, 32),
        children: [
          Semantics(header: true, child: Text('Timetable', style: context.text.headlineMedium)),
          const SizedBox(height: 20),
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
            for (final c in value) Padding(padding: const EdgeInsets.only(bottom: 10), child: ClassCard(c)),
            const SizedBox(height: 14),
          ],
        ],
      );
    },
  );
}
