import 'package:cs_api/cs_api.dart';
import 'package:cs_data/cs_data.dart';
import 'package:cs_design/cs_design.dart';
import 'package:cs_frame/cs_frame.dart';
import 'package:go_router/go_router.dart';

import 'fields.dart';
import 'router.dart';

extension StatusName on RegisterMarkStatus {
  String get label => switch (this) {
    RegisterMarkStatus.here => 'Here',
    RegisterMarkStatus.late => 'Late',
    RegisterMarkStatus.away => 'Away',
    RegisterMarkStatus.unknown => 'Not marked',
  };
}

String _counts(int here, int late, int away) => '$here here, $late late, $away away';

/// Every class that was held, newest first.
class RegistersPage extends StatefulWidget {
  const RegistersPage({super.key});
  @override
  State<RegistersPage> createState() => _RegistersPageState();
}

class _RegistersPageState extends State<RegistersPage> {
  final _older = <PastRegister>[];
  bool? _more;
  bool _busy = false;

  Future<void> _showOlder(PastRegister last) async {
    setState(() => _busy = true);
    await attempt(context, () async {
      final page = await context.library.api.getRegisters(context.academy.id, before: last.at.toUtc().toIso8601String());
      _older.addAll(page.registers);
      _more = page.more;
    });
    if (mounted) setState(() => _busy = false);
  }

  @override
  Widget build(BuildContext context) => SubPage(
    back: '/teaching',
    child: DocView(
      doc: Docs.registers(context.academy.id),
      builder: (context, list, _) {
        final seen = <String>{};
        final all = [...list.registers, ..._older].where((r) => seen.add(r.id)).toList();
        final months = <String, List<PastRegister>>{};
        for (final r in all) {
          months.putIfAbsent(month(r.at), () => []).add(r);
        }
        return Column720(
          children: [
            Semantics(header: true, child: Text('Registers', style: context.text.headlineMedium)),
            const SizedBox(height: 20),
            if (all.isEmpty) const Empty('No registers yet', body: 'After each class, who came is kept here.'),
            for (final MapEntry(:key, :value) in months.entries) ...[
              Padding(
                padding: const EdgeInsets.fromLTRB(4, 0, 4, 8),
                child: Semantics(header: true, child: Text(key, style: context.text.titleMedium)),
              ),
              for (final r in value) Padding(padding: const EdgeInsets.only(bottom: 10), child: _Card(r)),
              const SizedBox(height: 14),
            ],
            if (_more ?? list.more) Btn.quiet('Show older', wide: true, busy: _busy, onTap: _busy ? null : () => _showOlder(all.last)),
          ],
        );
      },
    ),
  );
}

class _Card extends StatelessWidget {
  const _Card(this.r);
  final PastRegister r;

  @override
  Widget build(BuildContext context) => Panel(
    onTap: () =>
        context.push(r.finish == null ? '/registers/${r.id}' : '/class/${r.finish}?title=${Uri.encodeQueryComponent(r.title)}&academy=${context.academy.id}'),
    child: MergeSemantics(
      child: Row(
        children: [
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(r.title, style: context.text.titleMedium),
                Text([longDate(r.at.toIso8601String()), ?r.group].join(' · '), style: context.quiet),
                const SizedBox(height: 2),
                Text(r.finish != null ? 'Check this register' : _counts(r.here, r.late, r.away), style: context.quiet.copyWith(color: context.tones.ink)),
              ],
            ),
          ),
          const SizedBox(width: 8),
          Icon(Icons.chevron_right_rounded, color: context.tones.sub),
        ],
      ),
    ),
  );
}

/// Who came to one class. Any mark can be put right.
class RegisterPageView extends StatefulWidget {
  const RegisterPageView(this.id, {super.key});
  final String id;
  @override
  State<RegisterPageView> createState() => _RegisterPageViewState();
}

class _RegisterPageViewState extends State<RegisterPageView> {
  final _changed = <String, RegisterMarkStatus>{};
  bool _busy = false;

  Future<void> _save() async {
    final library = context.library, academy = context.academy.id;
    setState(() => _busy = true);
    final ok = await attempt(context, () async {
      final page = await library.api.saveRegister(
        widget.id,
        RegisterMarks(
          marks: [for (final MapEntry(:key, :value) in _changed.entries) RegisterMark(personId: key, status: value)],
        ),
      );
      await library.save(Docs.register(widget.id), page.toJson());
      library.refresh(Docs.registers(academy)).ignore();
      for (final id in _changed.keys) {
        library.refresh(Docs.person(academy, id)).ignore();
      }
    });
    if (!mounted) return;
    setState(() {
      _busy = false;
      if (ok) _changed.clear();
    });
    if (ok) say(context, 'Saved.');
  }

  @override
  Widget build(BuildContext context) => SubPage(
    back: '/registers',
    bottom: _changed.isEmpty ? null : Btn('Save', wide: true, busy: _busy, onTap: _busy ? null : _save),
    child: DocView(
      doc: Docs.register(widget.id),
      builder: (context, page, _) {
        final r = page.register;
        RegisterMarkStatus? mark(PastRegisterRow p) => _changed[p.person.id] ?? p.status;
        int n(RegisterMarkStatus s) => page.people.where((p) => mark(p) == s).length;
        return Column720(
          max: 640,
          children: [
            Semantics(header: true, child: Text(r.title, style: context.text.headlineMedium)),
            const SizedBox(height: 6),
            Text(['${longDate(r.at.toIso8601String())}, ${clock(r.at)}', ?r.group].join(' · '), style: context.quiet),
            const SizedBox(height: 14),
            Text(_counts(n(RegisterMarkStatus.here), n(RegisterMarkStatus.late), n(RegisterMarkStatus.away)), style: context.text.titleMedium),
            const SizedBox(height: 20),
            if (page.people.isEmpty) Text('Nobody was marked.', style: context.quiet),
            for (final p in page.people)
              Padding(
                key: ValueKey(p.person.id),
                padding: const EdgeInsets.only(bottom: 10),
                child: NameLine(
                  face: Initials(p.person.name, size: 36),
                  name: p.person.name,
                  end: Semantics(
                    container: true,
                    label: '${p.person.name}${mark(p) == null ? ', not marked' : ''}',
                    child: Segments<RegisterMarkStatus?>(
                      items: const {RegisterMarkStatus.here: 'Here', RegisterMarkStatus.late: 'Late', RegisterMarkStatus.away: 'Away'},
                      value: mark(p),
                      onChanged: (v) => setState(() => v == p.status ? _changed.remove(p.person.id) : _changed[p.person.id] = v!),
                    ),
                  ),
                ),
              ),
          ],
        );
      },
    ),
  );
}

/// How often someone comes, on their own page.
class AttendancePart extends StatelessWidget {
  const AttendancePart(this.a, {super.key});
  final PersonAttendance a;

  @override
  Widget build(BuildContext context) {
    final came = a.here + a.late, all = came + a.away;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Semantics(header: true, child: Text('Classes', style: context.text.titleMedium)),
        const SizedBox(height: 8),
        if (all == 0)
          Text('None yet.', style: context.quiet)
        else ...[
          Text('Came to $came of $all${a.late > 0 ? ', late to ${a.late}' : ''}', style: context.text.bodyLarge),
          const SizedBox(height: 8),
          ProgressLine(done: came, of: all),
          const SizedBox(height: 8),
          for (final c in a.latest)
            InkWell(
              onTap: c.registerId == null ? null : () => context.push('/registers/${c.registerId}'),
              borderRadius: BorderRadius.circular(12),
              child: Padding(
                padding: const EdgeInsets.symmetric(vertical: 10),
                child: Row(
                  children: [
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(c.title, style: context.text.labelLarge),
                          Text(longDate(c.at.toIso8601String()), style: context.quiet),
                        ],
                      ),
                    ),
                    const SizedBox(width: 12),
                    Text(
                      c.status.label,
                      style: context.text.labelLarge!.copyWith(color: c.status == RegisterMarkStatus.here ? context.tones.sub : context.tones.ink),
                    ),
                  ],
                ),
              ),
            ),
        ],
      ],
    );
  }
}
