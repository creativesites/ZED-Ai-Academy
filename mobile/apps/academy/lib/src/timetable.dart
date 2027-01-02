import 'package:cs_api/cs_api.dart';
import 'package:cs_data/cs_data.dart';
import 'package:cs_design/cs_design.dart';
import 'package:cs_frame/cs_frame.dart';
import 'package:go_router/go_router.dart';

import 'fields.dart';
import 'router.dart';
import 'teach.dart';

/// Every class, by weekday, then the ones that happen once.
class TimetablePage extends StatelessWidget {
  const TimetablePage({super.key});

  @override
  Widget build(BuildContext context) => SubPage(
    back: '/teaching',
    bottom: Btn('Add a class', wide: true, onTap: () => context.push('/timetable/new')),
    child: DocView(
      key: ValueKey(context.academy.id),
      doc: Docs.entries(context.academy.id),
      builder: (context, list, _) {
        final parts = <String, List<TimetableEntry>>{};
        for (final e in list.entries) {
          parts.putIfAbsent(e.weekday == null ? 'Once' : '${weekday(e.weekday!)}s', () => []).add(e);
        }
        return Column720(
          children: [
            Semantics(header: true, child: Text('Timetable', style: context.text.headlineMedium)),
            const SizedBox(height: 20),
            if (list.entries.isEmpty) const Empty('No classes yet', body: 'Add one, and it shows on your students’ phones.'),
            for (final MapEntry(:key, :value) in parts.entries) ...[
              Padding(
                padding: const EdgeInsets.fromLTRB(4, 0, 4, 8),
                child: Semantics(header: true, child: Text(key, style: context.text.titleMedium)),
              ),
              for (final e in value) Padding(padding: const EdgeInsets.only(bottom: 10), child: _Card(e)),
              const SizedBox(height: 14),
            ],
          ],
        );
      },
    ),
  );
}

class _Card extends StatelessWidget {
  const _Card(this.e);
  final TimetableEntry e;

  @override
  Widget build(BuildContext context) => Panel(
    onTap: () => context.push('/timetable/${e.id}'),
    child: MergeSemantics(
      child: Row(
        children: [
          Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(e.start, style: context.text.titleMedium),
              Text(e.end, style: context.quiet),
            ],
          ),
          const SizedBox(width: 20),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(e.title, style: context.text.titleMedium),
                Text([if (e.date != null && e.next != null) day(e.next!.startsAt), e.group ?? 'Everyone', ?e.teacher?.name].join(' · '), style: context.quiet),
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

/// One entry, and its next classes. Any of them can be called off.
class EntryPageView extends StatefulWidget {
  const EntryPageView(this.id, {super.key});
  final String id;
  @override
  State<EntryPageView> createState() => _EntryPageViewState();
}

class _EntryPageViewState extends State<EntryPageView> {
  String? _busy;

  Future<void> _remove(TimetableEntry e) async {
    final sure = await askFirst(
      context,
      'Take ${e.title} off the timetable?',
      'Your students will be told. Past registers and recaps stay.',
      yes: 'Take it off',
    );
    if (!sure || !mounted) return;
    final library = context.library, academy = context.academy.id;
    if (await attempt(context, () => library.api.removeEntry(e.id)) && mounted) {
      _refreshLists(library, academy);
      context.canPop() ? context.pop() : context.go('/timetable');
    }
  }

  Future<void> _setOff(TimetableEntry e, ComingClass c) async {
    final when = '${longDate(c.time.startsAt.toIso8601String())}, ${e.start}';
    if (!c.off) {
      final sure = await askFirst(context, 'No class this time?', '$when. Your students will be told. The weeks after stay as they are.', yes: 'Call it off');
      if (!sure || !mounted) return;
    }
    final library = context.library, academy = context.academy.id;
    setState(() => _busy = c.time.key);
    await attempt(context, () async {
      final page = await library.api.setClassOff(c.time.key, ClassOff(off: !c.off));
      await library.save(Docs.entry(widget.id), page.toJson());
      _refreshLists(library, academy);
    });
    if (mounted) setState(() => _busy = null);
  }

  void _plan(ClassTime c) => context.push(teachPath(c));

  @override
  Widget build(BuildContext context) => DocView(
    doc: Docs.entry(widget.id),
    pull: false,
    builder: (context, page, refresh) {
      final e = page.entry;
      return SubPage(
        back: '/timetable',
        actions: [
          SquareButton(Icons.edit_outlined, 'Change this class', () => context.push('/timetable/${e.id}/change')),
          const SizedBox(width: 8),
          SquareButton(Icons.delete_outline_rounded, 'Take this class off the timetable', () => _remove(e)),
        ],
        child: RefreshIndicator(
          onRefresh: refresh,
          child: Column720(
            children: [
              Semantics(header: true, child: Text(e.title, style: context.text.headlineMedium)),
              const SizedBox(height: 6),
              Text('${e.weekday != null ? 'Every ${weekday(e.weekday!)}' : longDate(e.date!)}, ${e.start} to ${e.end}', style: context.text.bodyLarge),
              Text([e.group ?? 'Everyone', ?e.teacher?.name].join(' · '), style: context.quiet),
              if (e.topic?.isNotEmpty ?? false) ...[const SizedBox(height: 14), Text(e.topic!, style: context.text.bodyLarge)],
              const SizedBox(height: 24),
              if (e.weekday == null && e.next != null) Btn('Plan this class', wide: true, onTap: () => _plan(e.next!)),
              if (page.coming.isNotEmpty) ...[
                Padding(
                  padding: const EdgeInsets.fromLTRB(4, 0, 4, 8),
                  child: Semantics(header: true, child: Text('Next classes', style: context.text.titleMedium)),
                ),
                for (final c in page.coming)
                  Padding(
                    padding: const EdgeInsets.only(bottom: 10),
                    child: Panel(
                      onTap: c.off ? null : () => _plan(c.time),
                      padding: const EdgeInsets.fromLTRB(18, 10, 10, 10),
                      child: Row(
                        children: [
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  longDate(c.time.startsAt.toIso8601String()),
                                  style: context.text.titleMedium!.copyWith(
                                    color: c.off ? context.tones.sub : null,
                                    decoration: c.off ? TextDecoration.lineThrough : null,
                                  ),
                                ),
                                Text(c.off ? 'Called off' : 'Open the plan', style: context.quiet),
                              ],
                            ),
                          ),
                          const SizedBox(width: 8),
                          Btn.quiet(c.off ? 'Put it back' : 'Call off', busy: _busy == c.time.key, onTap: _busy != null ? null : () => _setOff(e, c)),
                        ],
                      ),
                    ),
                  ),
              ],
            ],
          ),
        ),
      );
    },
  );
}

void _refreshLists(Library library, String academy) {
  library.refresh(Docs.entries(academy)).ignore();
  library.refresh(Docs.today(academy)).ignore();
}

/// A new class, or changes to one.
class EntryFormPage extends StatelessWidget {
  const EntryFormPage({this.id, super.key});
  final String? id;

  @override
  Widget build(BuildContext context) => id == null
      ? const _Form()
      : DocView(
          doc: Docs.entry(id!),
          pull: false,
          builder: (_, page, _) => _Form(entry: page.entry),
        );
}

class _Form extends StatefulWidget {
  const _Form({this.entry});
  final TimetableEntry? entry;
  @override
  State<_Form> createState() => _FormState();
}

class _FormState extends State<_Form> {
  late final _title = TextEditingController(text: widget.entry?.title), _topic = TextEditingController(text: widget.entry?.topic);
  late bool _weekly = widget.entry == null || widget.entry!.weekday != null;
  late DateTime _date = DateTime.tryParse(widget.entry?.date ?? '') ?? DateTime.now().add(const Duration(days: 1));
  late int _weekday = widget.entry?.weekday ?? _date.weekday;
  late TimeOfDay _start = _time(widget.entry?.start ?? '18:00'), _end = _time(widget.entry?.end ?? '19:00');
  late String? _group = widget.entry?.groupId, _teacher = widget.entry?.teacher?.id;
  List<PersonRef> _teachers = const [];
  bool _busy = false, _asked = false;
  String? _problem;

  static TimeOfDay _time(String s) => TimeOfDay(hour: int.parse(s.substring(0, 2)), minute: int.parse(s.substring(3, 5)));
  static String _words(TimeOfDay t) => '${t.hour.toString().padLeft(2, '0')}:${t.minute.toString().padLeft(2, '0')}';
  static int _minutes(TimeOfDay t) => t.hour * 60 + t.minute;
  static TimeOfDay _after(TimeOfDay t, int minutes) {
    final m = (_minutes(t) + minutes) % 1440;
    return TimeOfDay(hour: m ~/ 60, minute: m % 60);
  }

  /// How long it is, past midnight too.
  int get _length => (_minutes(_end) - _minutes(_start)) % 1440;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_asked) return;
    _asked = true;
    final library = context.library, doc = Docs.entries(context.academy.id);
    Future<void> load() async {
      final TimetableEntries list = await library.read(doc) ?? await library.refresh(doc);
      final me = (await library.read(Docs.me))?.id;
      if (!mounted) return;
      setState(() {
        _teachers = list.teachers;
        // Whoever adds a class usually teaches it.
        if (widget.entry == null && _teachers.any((t) => t.id == me)) _teacher = me;
      });
    }

    load().ignore();
  }

  @override
  void dispose() {
    _title.dispose();
    _topic.dispose();
    super.dispose();
  }

  Future<void> _pickDate() async {
    final now = DateTime.now();
    final d = await showDatePicker(
      context: context,
      initialDate: _date,
      firstDate: _date.isBefore(now) ? _date : now,
      lastDate: now.add(const Duration(days: 365)),
    );
    if (d != null) setState(() => _date = d);
  }

  Future<void> _pickTime({required bool start}) async {
    final t = await showTimePicker(context: context, initialTime: start ? _start : _end);
    if (t == null) return;
    setState(() {
      if (!start) {
        _end = t;
        return;
      }
      // It stays as long as it was.
      final length = _length;
      _start = t;
      _end = _after(t, length);
    });
  }

  Future<void> _save() async {
    final title = _title.text.trim(), topic = _topic.text.trim();
    if (title.isEmpty) return setState(() => _problem = 'Give it a name first.');
    if (_length == 0) return say(context, 'Check when it ends.');
    final library = context.library, academy = context.academy.id, entry = widget.entry;
    final draft = EntryDraft(
      title: title,
      topic: topic.isEmpty ? null : topic,
      groupId: _group,
      teacherId: _teacher,
      weekday: _weekly ? _weekday : null,
      date: _weekly ? null : '${_date.year}-${'${_date.month}'.padLeft(2, '0')}-${'${_date.day}'.padLeft(2, '0')}',
      start: _words(_start),
      end: _words(_end),
    );
    setState(() {
      _busy = true;
      _problem = null;
    });
    EntryPage? saved;
    final ok = await attempt(context, () async {
      saved = entry == null ? await library.api.addEntry(academy, draft) : await library.api.changeEntry(entry.id, draft);
      await library.save(Docs.entry(saved!.entry.id), saved!.toJson());
      _refreshLists(library, academy);
    });
    if (!mounted) return;
    setState(() => _busy = false);
    if (!ok) return;
    say(context, entry == null ? 'It’s on the timetable, and your students have been told.' : 'Saved.');
    entry == null ? context.pushReplacement('/timetable/${saved!.entry.id}') : context.pop();
  }

  @override
  Widget build(BuildContext context) {
    final hours = _length ~/ 60, minutes = _length % 60;
    final length = [if (hours > 0) count(hours, 'hour'), if (minutes > 0) count(minutes, 'minute')].join(' ');
    return SubPage(
      back: '/timetable',
      bottom: Btn(widget.entry == null ? 'Add to the timetable' : 'Save', wide: true, busy: _busy, onTap: _save),
      child: Column720(
        children: [
          Semantics(header: true, child: Text(widget.entry == null ? 'Add a class' : 'Change this class', style: context.text.headlineMedium)),
          const SizedBox(height: 22),
          Labelled(
            'Name',
            TextField(
              key: const ValueKey('title'),
              controller: _title,
              maxLength: 120,
              textCapitalization: TextCapitalization.sentences,
              decoration: InputDecoration(hintText: 'Business 101', counterText: '', errorText: _problem),
            ),
          ),
          Labelled('How often?', Segments(items: const {true: 'Every week', false: 'Once'}, value: _weekly, onChanged: (v) => setState(() => _weekly = v))),
          if (_weekly)
            Labelled('Which day?', _Days(_weekday, (d) => setState(() => _weekday = d)))
          else
            Labelled('Which day?', PickField(longDate(_date.toIso8601String()), Icons.calendar_today_outlined, onTap: _pickDate)),
          Labelled(
            'What time?',
            Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Expanded(
                      child: Semantics(
                        label: 'Starts',
                        child: PickField(_words(_start), Icons.schedule_rounded, onTap: () => _pickTime(start: true)),
                      ),
                    ),
                    Padding(
                      padding: const EdgeInsets.symmetric(horizontal: 12),
                      child: Text('to', style: context.quiet),
                    ),
                    Expanded(
                      child: Semantics(
                        label: 'Ends',
                        child: PickField(_words(_end), Icons.schedule_rounded, onTap: () => _pickTime(start: false)),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 6),
                Text(
                  length.isEmpty ? 'Choose when it ends' : '$length${_minutes(_end) < _minutes(_start) ? ', ending the next day' : ''}',
                  style: context.quiet,
                ),
              ],
            ),
          ),
          GroupField(value: _group, onChanged: (g) => setState(() => _group = g)),
          if (_teachers.length > 1)
            Labelled(
              'Who teaches it?',
              DropdownButtonFormField<String?>(
                key: ValueKey('teacher$_teacher'),
                initialValue: _teachers.any((t) => t.id == _teacher) ? _teacher : null,
                isExpanded: true,
                dropdownColor: context.tones.panel,
                borderRadius: BorderRadius.circular(12),
                style: context.text.bodyMedium,
                items: [
                  const DropdownMenuItem(child: Text('Not decided')),
                  for (final t in _teachers)
                    DropdownMenuItem(
                      value: t.id,
                      child: Text(t.name, overflow: TextOverflow.ellipsis),
                    ),
                ],
                onChanged: (t) => setState(() => _teacher = t),
              ),
            ),
          Labelled(
            'What is it about? You can leave this empty.',
            TextField(
              key: const ValueKey('topic'),
              controller: _topic,
              maxLength: 300,
              minLines: 1,
              maxLines: 3,
              textCapitalization: TextCapitalization.sentences,
              decoration: const InputDecoration(hintText: 'Pricing and break-even', counterText: ''),
            ),
          ),
        ],
      ),
    );
  }
}

/// Seven days, one chosen.
class _Days extends StatelessWidget {
  const _Days(this.value, this.onChanged);
  final int value;
  final ValueChanged<int> onChanged;

  @override
  Widget build(BuildContext context) => ConstrainedBox(
    constraints: const BoxConstraints(maxWidth: 420),
    child: Row(
      spacing: 4,
      children: [
        for (var d = 1; d <= 7; d++)
          Expanded(
            child: Semantics(
              button: true,
              selected: d == value,
              label: weekday(d),
              excludeSemantics: true,
              onTap: () => onChanged(d),
              child: Material(
                color: d == value ? context.tones.ink : context.tones.soft,
                borderRadius: BorderRadius.circular(12),
                clipBehavior: Clip.antiAlias,
                child: InkWell(
                  key: ValueKey('day$d'),
                  onTap: () => onChanged(d),
                  child: SizedBox(
                    height: 48,
                    child: Center(
                      child: FittedBox(
                        child: Padding(
                          padding: const EdgeInsets.symmetric(horizontal: 4),
                          child: Text(
                            weekday(d).substring(0, 3),
                            style: context.text.labelLarge!.copyWith(color: d == value ? context.tones.bg : context.tones.ink),
                          ),
                        ),
                      ),
                    ),
                  ),
                ),
              ),
            ),
          ),
      ],
    ),
  );
}
