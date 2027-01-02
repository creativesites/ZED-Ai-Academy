import 'package:cs_api/cs_api.dart';
import 'package:cs_data/cs_data.dart';
import 'package:cs_design/cs_design.dart';
import 'package:cs_frame/cs_frame.dart';
import 'package:flutter/services.dart';
import 'package:go_router/go_router.dart';

import 'fields.dart';
import 'router.dart';

/// Sets homework, or changes it when there is an [id].
class HomeworkFormPage extends StatelessWidget {
  const HomeworkFormPage({this.id, super.key});
  final String? id;

  @override
  Widget build(BuildContext context) => id == null ? const _Form(null) : DocView(doc: Docs.marking(id!), pull: false, builder: (_, page, _) => _Form(page));
}

class _Line {
  _Line([Criterion? c]) : title = TextEditingController(text: c?.title), points = TextEditingController(text: c == null ? '' : '${c.points}'), note = c?.note;
  final TextEditingController title, points;
  final String? note;
  void dispose() {
    title.dispose();
    points.dispose();
  }
}

class _Form extends StatefulWidget {
  const _Form(this.page);
  final MarkingPage? page;
  @override
  State<_Form> createState() => _FormState();
}

class _FormState extends State<_Form> {
  late final _title = TextEditingController(text: widget.page?.row.title);
  late final _text = TextEditingController(text: widget.page?.text);
  late final _points = TextEditingController(text: '${widget.page?.row.points ?? 10}');
  late String? _group = widget.page?.row.groupId;
  late HomeworkPageAccepts _accepts = widget.page?.accepts ?? HomeworkPageAccepts.both;
  late DateTime _due = widget.page?.row.dueAt.toLocal() ?? _inAWeek();
  late final List<_Line> _lines = [for (final c in widget.page?.criteria ?? const <Criterion>[]) _Line(c)];
  late final List<FileRef> _keep = [...?widget.page?.files];
  final List<Picked> _new = [];
  late bool _shared = widget.page?.row.shared ?? true;
  bool _busy = false;
  String? _problem;

  static DateTime _inAWeek() {
    final d = DateTime.now().add(const Duration(days: 7));
    return DateTime(d.year, d.month, d.day, 18);
  }

  @override
  void dispose() {
    for (final c in [_title, _text, _points]) {
      c.dispose();
    }
    for (final l in _lines) {
      l.dispose();
    }
    super.dispose();
  }

  Future<void> _pickDay() async {
    final now = DateTime.now();
    final d = await showDatePicker(
      context: context,
      initialDate: _due,
      firstDate: _due.isBefore(now) ? _due : now,
      lastDate: now.add(const Duration(days: 365)),
    );
    if (d != null) setState(() => _due = DateTime(d.year, d.month, d.day, _due.hour, _due.minute));
  }

  Future<void> _pickTime() async {
    final t = await showTimePicker(context: context, initialTime: TimeOfDay.fromDateTime(_due));
    if (t != null) setState(() => _due = DateTime(_due.year, _due.month, _due.day, t.hour, t.minute));
  }

  /// The parts add up to the whole mark, so there is one number to think about.
  int? get _sum {
    final all = [
      for (final l in _lines)
        if (l.title.text.trim().isNotEmpty) int.tryParse(l.points.text) ?? 0,
    ];
    final n = all.fold(0, (a, b) => a + b);
    return n > 0 ? n : null;
  }

  Future<void> _save() async {
    final title = _title.text.trim(), points = _sum ?? int.tryParse(_points.text) ?? 0;
    if (title.isEmpty) return setState(() => _problem = 'Give it a name first.');
    if (points < 1 || points > 1000) return say(context, 'The mark must be out of 1 to 1,000.');
    if (widget.page == null && _due.isBefore(DateTime.now())) return say(context, 'That time has already passed.');
    final library = context.library, academy = context.academy.id, page = widget.page;
    setState(() {
      _busy = true;
      _problem = null;
    });
    MarkingPage? saved;
    final ok = await attempt(context, () async {
      final uploads = [for (final f in _new) await library.files.send(f.file, f.name, academy: academy, use: UploadRequestUse.homework)];
      final words = _text.text.trim();
      final draft = HomeworkDraft(
        title: title,
        text: words.isEmpty ? null : words,
        groupId: _group,
        dueAt: _due,
        shared: _shared,
        points: points,
        accepts: _accepts,
        criteria: [
          for (final l in _lines)
            if (l.title.text.trim().isNotEmpty) Criterion(title: l.title.text.trim(), points: int.tryParse(l.points.text) ?? 0, note: l.note),
        ],
        keep: [for (final f in _keep) f.key],
        uploads: uploads,
      );
      saved = page == null ? await library.api.setHomework(academy, draft) : await library.api.changeHomework(page.row.id, draft);
      await library.save(Docs.marking(saved!.row.id), saved!.toJson());
      library.refresh(Docs.academyHomework(academy)).ignore();
    });
    if (!mounted) return;
    setState(() => _busy = false);
    if (!ok) return;
    say(context, page != null || !_shared ? 'Saved.' : '${count(saved!.answers.length, 'student')} can see it now.');
    page == null ? context.pushReplacement('/homework/${saved!.row.id}') : context.pop();
  }

  @override
  Widget build(BuildContext context) => SubPage(
    back: '/homework',
    bottom: Btn(widget.page == null ? 'Set homework' : 'Save', wide: true, busy: _busy, onTap: _save),
    child: Column720(
      children: [
        Semantics(header: true, child: Text(widget.page == null ? 'Set homework' : 'Change homework', style: context.text.headlineMedium)),
        const SizedBox(height: 22),
        Labelled(
          'Name',
          TextField(
            key: const ValueKey('title'),
            controller: _title,
            maxLength: 200,
            textCapitalization: TextCapitalization.sentences,
            decoration: InputDecoration(hintText: 'Price three things you sell', counterText: '', errorText: _problem),
          ),
        ),
        Labelled(
          'What should they do?',
          TextField(
            key: const ValueKey('text'),
            controller: _text,
            minLines: 4,
            maxLines: 14,
            maxLength: 10000,
            textCapitalization: TextCapitalization.sentences,
            decoration: const InputDecoration(hintText: 'Short steps work best', counterText: ''),
          ),
        ),
        GroupField(value: _group, onChanged: (g) => setState(() => _group = g)),
        Labelled(
          'When is it due?',
          Row(
            children: [
              Expanded(flex: 3, child: PickField(day(_due), Icons.calendar_today_outlined, onTap: _pickDay)),
              const SizedBox(width: 10),
              Expanded(flex: 2, child: PickField(clock(_due), Icons.schedule_rounded, onTap: _pickTime)),
            ],
          ),
        ),
        Labelled(
          'What can they send, besides words?',
          Segments(
            items: const {HomeworkPageAccepts.both: 'Either', HomeworkPageAccepts.file: 'File', HomeworkPageAccepts.link: 'Link'},
            value: _accepts,
            onChanged: (v) => setState(() => _accepts = v),
          ),
        ),
        Labelled(
          'Files to help them',
          Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              for (final f in _keep) ChosenFile(f.name, onRemove: () => setState(() => _keep.remove(f))),
              for (final f in _new) ChosenFile(f.name, onRemove: () => setState(() => _new.remove(f))),
              if (_keep.length + _new.length < 10)
                Btn.quiet(
                  'Add a file',
                  icon: Icons.attach_file_rounded,
                  onTap: () async {
                    final picked = await chooseFiles(context);
                    if (mounted) setState(() => _new.addAll(picked.take(10 - _keep.length - _new.length)));
                  },
                ),
            ],
          ),
        ),
        Labelled(
          'How will you mark it?',
          Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              for (final (i, l) in _lines.indexed)
                Padding(
                  key: ObjectKey(l),
                  padding: const EdgeInsets.only(bottom: 8),
                  child: Row(
                    children: [
                      Expanded(
                        child: TextField(
                          key: ValueKey('part$i'),
                          controller: l.title,
                          maxLength: 120,
                          onChanged: (_) => setState(() {}),
                          textCapitalization: TextCapitalization.sentences,
                          decoration: const InputDecoration(hintText: 'What you look for', counterText: ''),
                        ),
                      ),
                      const SizedBox(width: 8),
                      SizedBox(
                        width: 84,
                        child: TextField(
                          key: ValueKey('points$i'),
                          controller: l.points,
                          onChanged: (_) => setState(() {}),
                          keyboardType: TextInputType.number,
                          inputFormatters: [FilteringTextInputFormatter.digitsOnly, LengthLimitingTextInputFormatter(3)],
                          decoration: const InputDecoration(hintText: 'Points'),
                        ),
                      ),
                      IconButton(
                        tooltip: 'Remove part ${i + 1}',
                        icon: const Icon(Icons.close_rounded),
                        onPressed: () => setState(() => _lines.removeAt(i).dispose()),
                      ),
                    ],
                  ),
                ),
              SizedBox(
                width: double.infinity,
                child: Wrap(
                  alignment: WrapAlignment.spaceBetween,
                  crossAxisAlignment: WrapCrossAlignment.center,
                  spacing: 12,
                  runSpacing: 8,
                  children: [
                    if (_lines.length < 12)
                      Btn.quiet(
                        _lines.isEmpty ? 'Split the mark into parts' : 'Add a part',
                        icon: Icons.add_rounded,
                        onTap: () => setState(() => _lines.add(_Line())),
                      ),
                    if (_sum != null) Text('Out of $_sum', style: context.text.titleMedium),
                  ],
                ),
              ),
              if (_sum == null) ...[
                const SizedBox(height: 12),
                TextField(
                  key: const ValueKey('points'),
                  controller: _points,
                  keyboardType: TextInputType.number,
                  inputFormatters: [FilteringTextInputFormatter.digitsOnly, LengthLimitingTextInputFormatter(4)],
                  decoration: const InputDecoration(labelText: 'The whole mark is out of'),
                ),
              ],
            ],
          ),
        ),
        SwitchRow('Students can see it', 'They are told when you turn this on', value: _shared, onChanged: (v) => setState(() => _shared = v)),
      ],
    ),
  );
}
