import 'package:cs_api/cs_api.dart';
import 'package:cs_data/cs_data.dart';
import 'package:cs_design/cs_design.dart';
import 'package:cs_frame/cs_frame.dart';
import 'package:go_router/go_router.dart';

import 'router.dart';

/// What students are stuck on, going by their sessions with the tutor, and how much they may use it.
class TutorOverviewPage extends StatelessWidget {
  const TutorOverviewPage({super.key});

  @override
  Widget build(BuildContext context) => SubPage(
    back: '/academy',
    title: 'The tutor',
    child: DocView(doc: Docs.tutorOverview(context.academy.id), builder: (context, o, refresh) => _Overview(context.academy.id, o, refresh)),
  );
}

class _Overview extends StatefulWidget {
  const _Overview(this.academy, this.o, this.refresh);
  final String academy;
  final TutorOverview o;
  final Future<void> Function() refresh;
  @override
  State<_Overview> createState() => _OverviewState();
}

class _OverviewState extends State<_Overview> {
  late bool _on = widget.o.settings.practiceOn;
  late final _minutes = TextEditingController(text: '${widget.o.settings.minutesPerMonth}');
  bool _busy = false, _changed = false;

  @override
  void didUpdateWidget(_Overview old) {
    super.didUpdateWidget(old);
    // News from the server, unless someone is in the middle of changing it.
    if (!_changed) {
      _on = widget.o.settings.practiceOn;
      _minutes.text = '${widget.o.settings.minutesPerMonth}';
    }
  }

  @override
  void dispose() {
    _minutes.dispose();
    super.dispose();
  }

  Future<void> _save() async {
    final minutes = int.tryParse(_minutes.text.trim());
    if (minutes == null || minutes < 0 || minutes > 100000) return say(context, 'Write the minutes as a whole number.');
    setState(() => _busy = true);
    final library = context.library;
    await attempt(context, () async {
      final saved = await library.api.setTutorSettings(widget.academy, TutorSettings(practiceOn: _on, minutesPerMonth: minutes));
      await library.save(Docs.tutorOverview(widget.academy), saved.toJson());
      _changed = false;
      if (mounted) say(context, 'Saved.');
    });
    if (mounted) setState(() => _busy = false);
  }

  @override
  Widget build(BuildContext context) {
    final o = widget.o;
    Widget heading(String text) => Padding(
      padding: const EdgeInsets.only(top: 22, bottom: 10),
      child: Semantics(header: true, child: Text(text, style: context.text.titleLarge)),
    );
    return Column720(
      children: [
        Panel(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Text('In the last 30 days', style: context.text.titleMedium),
              const SizedBox(height: 6),
              Fact('Sessions', '${o.sessions}'),
              Fact('Students who practised', '${o.students}'),
              Fact('Minutes spoken', '${o.minutes}'),
            ],
          ),
        ),
        heading('Where students get stuck'),
        if (o.stuck.isEmpty) Text('Nothing stands out yet.', style: context.quiet),
        for (final s in o.stuck)
          Padding(
            padding: const EdgeInsets.only(bottom: 10),
            child: Panel(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Text(s.what, style: context.text.labelLarge),
                  const SizedBox(height: 3),
                  Text(count(s.students, 'student'), style: context.quiet),
                  if (s.example != null) ...[const SizedBox(height: 6), Text(s.example!, style: context.text.bodyMedium)],
                ],
              ),
            ),
          ),
        if (o.struggling.isNotEmpty) ...[
          heading('Who could use a hand'),
          for (final s in o.struggling)
            Padding(
              padding: const EdgeInsets.only(bottom: 10),
              child: Panel(
                onTap: () => context.push('/person/${s.person.id}'),
                child: Row(
                  children: [
                    Initials(s.person.name),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(s.person.name, style: context.text.labelLarge),
                          Text(s.about.join(', '), style: context.quiet),
                        ],
                      ),
                    ),
                    Icon(Icons.chevron_right_rounded, color: context.tones.sub),
                  ],
                ),
              ),
            ),
        ],
        heading('Limits'),
        Panel(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              SwitchRow(
                'Students can practise on their own',
                'Lessons that ask for practice are not affected.',
                value: _on,
                onChanged: (v) => setState(() {
                  _on = v;
                  _changed = true;
                }),
              ),
              const SizedBox(height: 12),
              TextField(
                key: const ValueKey('minutes'),
                controller: _minutes,
                keyboardType: TextInputType.number,
                onChanged: (_) => setState(() => _changed = true),
                decoration: const InputDecoration(labelText: 'Minutes of practice for each student in a month'),
              ),
              const SizedBox(height: 14),
              Btn('Save', wide: true, busy: _busy, onTap: _changed ? _save : null),
            ],
          ),
        ),
      ],
    );
  }
}
