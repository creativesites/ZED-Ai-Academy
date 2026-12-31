import 'package:cs_api/cs_api.dart';
import 'package:cs_data/cs_data.dart';
import 'package:cs_design/cs_design.dart';
import 'package:cs_frame/cs_frame.dart';
import 'package:cs_lessons/cs_lessons.dart';

import 'fields.dart';

/// Writing a lesson: its parts in order, then the quiz. Nothing changes for students until Save.
class LessonEditorPage extends StatelessWidget {
  const LessonEditorPage({required this.courseId, required this.lessonId, super.key});
  final String courseId, lessonId;

  @override
  Widget build(BuildContext context) => DocView(
    doc: Docs.studioLesson(lessonId),
    pull: false,
    builder: (context, lesson, _) => DocView(doc: Docs.studioCourse(courseId), pull: false, builder: (_, course, _) => _Editor(lesson, course)),
  );
}

const _kinds = <String, (String, IconData)>{
  'text': ('Writing', Icons.notes_rounded),
  'video': ('YouTube video', Icons.play_circle_outline_rounded),
  'steps': ('Steps', Icons.format_list_numbered_rounded),
  'checklist': ('Checklist', Icons.checklist_rounded),
  'key_takeaway': ('What to remember', Icons.bookmark_border_rounded),
  'callout': ('A note to notice', Icons.info_outline_rounded),
  'tutor_session': ('Practice with the tutor', Icons.mic_none_rounded),
};

/// One part being written. Text fields are made as they are first shown.
class _Part {
  _Part(this.type, {this.id, this.editable = true, Map<String, dynamic>? content}) : content = {...?content} {
    if (type == 'steps') {
      for (final s in this.content['steps'] as List? ?? const [{}]) {
        steps.add(_Step((s as Map)['title'] as String? ?? '', s['body'] as String? ?? ''));
      }
    }
  }
  final String type;
  final String? id;
  final bool editable;
  final Map<String, dynamic> content;
  final Map<String, TextEditingController> _fields = {};
  final List<_Step> steps = [];
  bool changed = false;

  TextEditingController field(String name) => _fields[name] ??= TextEditingController(
    text: switch (content[name]) {
      final List<dynamic> l => l.join('\n'),
      final String s => s,
      _ => '',
    },
  );

  /// What to send. Only the fields this kind has, and only those that were on the screen.
  Map<String, dynamic> toContent() {
    String words(String name) => field(name).text.trim();
    List<String> lines(String name) => [
      for (final l in words(name).split('\n'))
        if (l.trim().isNotEmpty) l.trim(),
    ];
    return switch (type) {
      'text' => {'text': words('text')},
      'video' => {'youtube_id': words('youtube_id'), 'title': words('title')},
      'key_takeaway' => {'title': words('title'), 'points': lines('points')},
      'checklist' => {'title': words('title'), 'items': lines('items')},
      'steps' => {
        'title': words('title'),
        'steps': [
          for (final s in steps) {'title': s.title.text.trim(), 'body': s.body.text.trim()},
        ],
      },
      'callout' => {'title': words('title'), 'body': words('body'), 'variant': content['variant'] ?? 'tip'},
      'tutor_session' => {'scenarioId': content['scenarioId'], 'required': content['required'] == true, 'title': words('title'), 'intro': words('intro')},
      _ => content,
    };
  }

  void dispose() {
    for (final c in _fields.values) {
      c.dispose();
    }
    for (final s in steps) {
      s.dispose();
    }
  }
}

class _Step {
  _Step([String title = '', String body = '']) : title = TextEditingController(text: title), body = TextEditingController(text: body);
  final TextEditingController title, body;
  void dispose() {
    title.dispose();
    body.dispose();
  }
}

class _Question {
  _Question([StudioQuestion? q])
    : id = q?.id,
      text = TextEditingController(text: q?.text),
      why = TextEditingController(text: q?.why),
      options = [
        for (final o in q?.options ?? const ['', '']) TextEditingController(text: o),
      ],
      right = {...?q?.right};
  final String? id;
  final TextEditingController text, why;
  final List<TextEditingController> options;
  final Set<int> right;
  void dispose() {
    for (final c in [text, why, ...options]) {
      c.dispose();
    }
  }
}

class _Editor extends StatefulWidget {
  const _Editor(this.lesson, this.course);
  final StudioLesson lesson;
  final StudioCourse course;
  @override
  State<_Editor> createState() => _EditorState();
}

class _EditorState extends State<_Editor> {
  late StudioLesson _from;
  late final TextEditingController _title = TextEditingController();
  late final TextEditingController _pass = TextEditingController();
  bool _preview = false, _busy = false, _changed = false;
  List<_Part> _parts = [];
  List<_Question>? _quiz;

  /// Things taken off the screen, kept until the page closes so their fields aren't disposed while still shown.
  final List<VoidCallback> _discarded = [];

  @override
  void initState() {
    super.initState();
    _load(widget.lesson);
  }

  @override
  void didUpdateWidget(_Editor old) {
    super.didUpdateWidget(old);
    // News from the server, unless someone is in the middle of writing.
    if (!_changed && widget.lesson.rev != _from.rev) _load(widget.lesson);
  }

  void _load(StudioLesson l) {
    _from = l;
    for (final p in _parts) {
      _discarded.add(p.dispose);
    }
    for (final q in _quiz ?? <_Question>[]) {
      _discarded.add(q.dispose);
    }
    _title.text = l.title;
    _pass.text = '${l.quiz?.passMark ?? 70}';
    _preview = l.preview;
    _parts = [for (final b in l.blocks) _Part(b.type, id: b.id, editable: b.editable, content: b.content)];
    _quiz = l.quiz == null ? null : [for (final q in l.quiz!.questions) _Question(q)];
    _changed = false;
  }

  @override
  void dispose() {
    for (final d in _discarded) {
      d();
    }
    for (final p in _parts) {
      p.dispose();
    }
    for (final q in _quiz ?? <_Question>[]) {
      q.dispose();
    }
    _title.dispose();
    _pass.dispose();
    super.dispose();
  }

  void _touch([_Part? part]) => setState(() {
    part?.changed = true;
    _changed = true;
  });

  Future<bool> _mayLeave() async =>
      !_changed || await askFirst(context, 'Leave without saving?', 'What you changed in this lesson will be lost.', yes: 'Leave');

  String? _missing() {
    if (_title.text.trim().isEmpty) return 'Give the lesson a name.';
    for (final q in _quiz ?? <_Question>[]) {
      if (q.text.text.trim().isEmpty) return 'One of the questions is empty.';
      if (q.options.any((o) => o.text.trim().isEmpty)) return 'Fill in every answer, or remove the empty ones.';
      if (q.right.isEmpty) return 'Tick the right answer to “${q.text.text.trim()}”.';
    }
    final pass = int.tryParse(_pass.text.trim());
    if (_quiz != null && (pass == null || pass < 1 || pass > 100)) return 'The pass mark is a number from 1 to 100.';
    return null;
  }

  Future<void> _save() async {
    final missing = _missing();
    if (missing != null) return say(context, missing);
    setState(() => _busy = true);
    final library = context.library;
    final quiz = _quiz;
    await attempt(context, () async {
      final saved = await library.api.saveStudioLesson(
        _from.id,
        LessonEdit(
          title: _title.text.trim(),
          preview: _preview,
          rev: _from.rev,
          // A part that wasn't touched is sent by name only, and stays exactly as it was.
          blocks: [for (final p in _parts) BlockEdit(id: p.id, type: p.type, content: p.id == null || p.changed ? p.toContent() : null)],
          quiz: quiz == null || quiz.isEmpty
              ? null
              : StudioQuiz(
                  passMark: int.parse(_pass.text.trim()),
                  questions: [
                    for (final q in quiz)
                      StudioQuestion(
                        id: q.id,
                        text: q.text.text.trim(),
                        options: [for (final o in q.options) o.text.trim()],
                        right: q.right.toList()..sort(),
                        why: q.why.text.trim().isEmpty ? null : q.why.text.trim(),
                      ),
                  ],
                ),
        ),
      );
      await library.save(Docs.studioLesson(saved.id), saved.toJson());
      library.refresh(Docs.studioCourse(widget.course.id)).ignore();
      if (!mounted) return;
      setState(() => _load(saved));
      say(context, 'Saved.');
    });
    if (mounted) setState(() => _busy = false);
  }

  Future<void> _add() async {
    final type = await showModalBottomSheet<String>(
      context: context,
      backgroundColor: context.tones.panel,
      isScrollControlled: true,
      builder: (context) => SafeArea(
        child: ListView(
          shrinkWrap: true,
          padding: const EdgeInsets.symmetric(vertical: 8),
          children: [
            for (final MapEntry(:key, value: (name, icon)) in _kinds.entries)
              ListTile(
                leading: Icon(icon, color: context.tones.sub),
                title: Text(name, style: context.text.labelLarge),
                onTap: () => Navigator.pop(context, key),
              ),
          ],
        ),
      ),
    );
    if (type == null || !mounted) return;
    setState(() {
      _parts.add(_Part(type));
      _changed = true;
    });
  }

  void _move(int from, int to) => setState(() {
    _parts.insert(to, _parts.removeAt(from));
    _changed = true;
  });

  Future<void> _remove(int i) async {
    final part = _parts[i];
    // A part that can't be rebuilt here gets a question; the rest can be undone.
    if (!part.editable && !await askFirst(context, 'Remove this part?', 'It was made on the website and can’t be remade here.', yes: 'Remove')) return;
    if (!mounted) return;
    setState(() {
      _parts.remove(part);
      _changed = true;
    });
    _discarded.add(part.dispose);
    if (part.editable) {
      say(
        context,
        'Removed.',
        action: 'Undo',
        onAction: () {
          if (!mounted) return;
          setState(() {
            _discarded.remove(part.dispose);
            _parts.insert(i.clamp(0, _parts.length), part);
          });
        },
      );
    }
  }

  Future<void> _newPractice(_Part part) async {
    final draft = await showDialog<PracticeDraft>(context: context, builder: (_) => const _PracticeDialog());
    if (draft == null || !mounted) return;
    final library = context.library;
    await attempt(context, () async {
      final before = {for (final p in widget.course.practices) p.id};
      final course = await library.api.addPractice(widget.course.id, draft);
      await library.save(Docs.studioCourse(course.id), course.toJson());
      if (!mounted) return;
      part.content['scenarioId'] = course.practices.firstWhere((p) => !before.contains(p.id)).id;
      _touch(part);
    });
  }

  Widget _field(TextEditingController c, String label, {_Part? part, String? hint, int lines = 1, int? most, Key? key}) => Padding(
    padding: const EdgeInsets.only(bottom: 12),
    child: TextField(
      key: key,
      controller: c,
      minLines: lines,
      maxLines: lines == 1 ? 1 : lines + 14,
      maxLength: most,
      textCapitalization: TextCapitalization.sentences,
      onChanged: (_) => _touch(part),
      decoration: InputDecoration(labelText: label, hintText: hint, counterText: '', alignLabelWithHint: true),
    ),
  );

  List<Widget> _fields(_Part p, int i) => switch (p.type) {
    'text' => [
      _field(p.field('text'), 'Writing', part: p, lines: 5, most: 40000, key: ValueKey('text-$i')),
      Text('Start a line with # for a heading or - for a list. Put **two stars** round bold words.', style: context.quiet),
    ],
    'video' => [
      _field(p.field('youtube_id'), 'YouTube link', part: p, key: ValueKey('video-$i')),
      _field(p.field('title'), 'Name of the video (if you like)', part: p, most: 160),
    ],
    'key_takeaway' => [
      _field(p.field('title'), 'Heading (if you like)', part: p, most: 160),
      _field(p.field('points'), 'One thing on each line', part: p, lines: 3, key: ValueKey('points-$i')),
    ],
    'checklist' => [
      _field(p.field('title'), 'Heading (if you like)', part: p, most: 160),
      _field(p.field('items'), 'One thing to tick on each line', part: p, lines: 3, key: ValueKey('items-$i')),
    ],
    'steps' => [
      _field(p.field('title'), 'Heading (if you like)', part: p, most: 160),
      for (final (n, s) in p.steps.indexed) ...[
        Row(
          children: [
            Expanded(child: Text('Step ${n + 1}', style: context.text.labelLarge)),
            if (p.steps.length > 1)
              SquareButton(Icons.close_rounded, 'Remove step ${n + 1}', () {
                p.steps.remove(s);
                _discarded.add(s.dispose);
                _touch(p);
              }),
          ],
        ),
        const SizedBox(height: 8),
        _field(s.title, 'What to do', part: p, most: 160),
        _field(s.body, 'More about it', part: p, lines: 2, most: 2000),
      ],
      Btn.quiet(
        'Add a step',
        icon: Icons.add_rounded,
        onTap: () {
          p.steps.add(_Step());
          _touch(p);
        },
      ),
    ],
    'callout' => [
      Segments(
        items: const {'tip': 'Tip', 'warning': 'Warning'},
        value: p.content['variant'] as String? ?? 'tip',
        onChanged: (v) {
          p.content['variant'] = v;
          _touch(p);
        },
      ),
      const SizedBox(height: 12),
      _field(p.field('title'), 'Heading (if you like)', part: p, most: 160),
      _field(p.field('body'), 'The note', part: p, lines: 3, most: 4000, key: ValueKey('body-$i')),
    ],
    'tutor_session' => [
      DropdownButtonFormField<String>(
        key: ValueKey('session-$i-${p.content['scenarioId']}-${widget.course.practices.length}'),
        initialValue: widget.course.practices.any((x) => x.id == p.content['scenarioId']) ? p.content['scenarioId'] as String : null,
        isExpanded: true,
        dropdownColor: context.tones.panel,
        decoration: const InputDecoration(labelText: 'Session'),
        items: [
          for (final x in widget.course.practices)
            DropdownMenuItem(
              value: x.id,
              child: Text(x.title, overflow: TextOverflow.ellipsis),
            ),
        ],
        onChanged: (v) {
          p.content['scenarioId'] = v;
          _touch(p);
        },
      ),
      const SizedBox(height: 8),
      Btn.quiet('Write a new session', icon: Icons.add_rounded, onTap: () => _newPractice(p)),
      const SizedBox(height: 12),
      _field(p.field('title'), 'Heading (if you like)', part: p, most: 120),
      _field(p.field('intro'), 'What to tell students first', part: p, lines: 2, most: 600),
      SwitchRow(
        'Must be done',
        'The lesson can’t be finished without it.',
        value: p.content['required'] == true,
        onChanged: (v) {
          p.content['required'] = v;
          _touch(p);
        },
      ),
    ],
    _ => const [],
  };

  Widget _part(_Part p, int i) {
    final name = _kinds[p.type]?.$1 ?? 'Made on the website';
    return Padding(
      key: ObjectKey(p),
      padding: const EdgeInsets.only(bottom: 12),
      child: Panel(
        padding: const EdgeInsets.fromLTRB(16, 8, 16, 16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Row(
              children: [
                Expanded(child: Text(name, style: context.text.titleMedium)),
                if (i > 0) SquareButton(Icons.arrow_upward_rounded, 'Move $name up', () => _move(i, i - 1)),
                const SizedBox(width: 6),
                if (i < _parts.length - 1) SquareButton(Icons.arrow_downward_rounded, 'Move $name down', () => _move(i, i + 1)),
                const SizedBox(width: 6),
                SquareButton(Icons.delete_outline_rounded, 'Remove $name', () => _remove(i)),
              ],
            ),
            const SizedBox(height: 12),
            if (p.editable)
              ..._fields(p, i)
            else ...[
              LessonBlock(
                Block(id: p.id ?? '', type: p.type, content: p.content),
                webUrl: '',
              ),
              const SizedBox(height: 8),
              Text('Change what’s in this part on the website.', style: context.quiet),
            ],
          ],
        ),
      ),
    );
  }

  Widget _questionCard(_Question q, int i) => Padding(
    key: ObjectKey(q),
    padding: const EdgeInsets.only(bottom: 12),
    child: Panel(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            children: [
              Expanded(child: Text('Question ${i + 1}', style: context.text.titleMedium)),
              SquareButton(Icons.delete_outline_rounded, 'Remove question ${i + 1}', () {
                _quiz!.remove(q);
                _discarded.add(q.dispose);
                _touch();
              }),
            ],
          ),
          const SizedBox(height: 12),
          _field(q.text, 'Question', lines: 2, most: 600, key: ValueKey('question-$i')),
          for (final (n, o) in q.options.indexed)
            Row(
              children: [
                Semantics(
                  label: 'Answer ${n + 1} is right',
                  child: Padding(
                    padding: const EdgeInsets.only(bottom: 12),
                    child: Checkbox(
                      key: ValueKey('right-$i-$n'),
                      value: q.right.contains(n),
                      onChanged: (v) {
                        v! ? q.right.add(n) : q.right.remove(n);
                        _touch();
                      },
                    ),
                  ),
                ),
                Expanded(child: _field(o, 'Answer ${n + 1}', most: 300, key: ValueKey('option-$i-$n'))),
                if (q.options.length > 2)
                  Padding(
                    padding: const EdgeInsets.only(left: 6, bottom: 12),
                    child: SquareButton(Icons.close_rounded, 'Remove answer ${n + 1}', () {
                      q.options.remove(o);
                      _discarded.add(o.dispose);
                      // The ticks follow their answers down.
                      final ticked = [
                        for (final r in q.right)
                          if (r != n) r > n ? r - 1 : r,
                      ];
                      q.right
                        ..clear()
                        ..addAll(ticked);
                      _touch();
                    }),
                  ),
              ],
            ),
          if (q.options.length < 8)
            Btn.quiet(
              'Add an answer',
              icon: Icons.add_rounded,
              onTap: () {
                q.options.add(TextEditingController());
                _touch();
              },
            ),
          const SizedBox(height: 12),
          _field(q.why, 'Why that’s right (if you like)', lines: 2, most: 1000),
        ],
      ),
    ),
  );

  @override
  Widget build(BuildContext context) => PopScope(
    canPop: !_changed,
    onPopInvokedWithResult: (didPop, _) async {
      if (didPop) return;
      final navigator = Navigator.of(context);
      if (await _mayLeave() && mounted) {
        setState(() => _changed = false);
        navigator.pop();
      }
    },
    child: SubPage(
      back: '/courses/${widget.course.id}',
      title: widget.course.title,
      mayLeave: _mayLeave,
      bottom: Btn('Save', wide: true, busy: _busy, onTap: _changed ? _save : null),
      child: Column720(
        children: [
          Labelled(
            'Lesson name',
            TextField(
              key: const ValueKey('title'),
              controller: _title,
              maxLength: 160,
              onChanged: (_) => _touch(),
              decoration: const InputDecoration(counterText: ''),
            ),
          ),
          SwitchRow(
            'Free to look at',
            'People can read this lesson before they pay.',
            value: _preview,
            onChanged: (v) {
              _preview = v;
              _touch();
            },
          ),
          const SizedBox(height: 18),
          for (final (i, p) in _parts.indexed) _part(p, i),
          Btn.quiet('Add a part', icon: Icons.add_rounded, wide: true, onTap: _add),
          const SizedBox(height: 28),
          Semantics(header: true, child: Text('Quiz', style: context.text.titleLarge)),
          const SizedBox(height: 10),
          if (_quiz != null && _quiz!.isNotEmpty) ...[_field(_pass, 'Pass mark, out of 100'), for (final (i, q) in _quiz!.indexed) _questionCard(q, i)],
          Btn.quiet(
            _quiz == null || _quiz!.isEmpty ? 'Add a quiz' : 'Add a question',
            icon: Icons.add_rounded,
            wide: true,
            onTap: () {
              (_quiz ??= []).add(_Question());
              _touch();
            },
          ),
        ],
      ),
    ),
  );
}

class _PracticeDialog extends StatefulWidget {
  const _PracticeDialog();
  @override
  State<_PracticeDialog> createState() => _PracticeDialogState();
}

class _PracticeDialogState extends State<_PracticeDialog> {
  final _title = TextEditingController(), _goal = TextEditingController();
  int _minutes = 8;

  @override
  void dispose() {
    _title.dispose();
    _goal.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => AlertDialog(
    backgroundColor: context.tones.panel,
    scrollable: true,
    title: Text('A new session', style: context.text.titleLarge),
    content: SizedBox(
      width: 420,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          TextField(
            key: const ValueKey('session-title'),
            controller: _title,
            maxLength: 120,
            textCapitalization: TextCapitalization.sentences,
            decoration: const InputDecoration(labelText: 'Name', hintText: 'Say your price', counterText: ''),
          ),
          const SizedBox(height: 12),
          TextField(
            key: const ValueKey('session-goal'),
            controller: _goal,
            minLines: 3,
            maxLines: 6,
            maxLength: 600,
            textCapitalization: TextCapitalization.sentences,
            decoration: const InputDecoration(labelText: 'By the end, the student can…', counterText: '', alignLabelWithHint: true),
          ),
          const SizedBox(height: 12),
          Text('How long', style: context.text.labelLarge),
          const SizedBox(height: 8),
          Segments(items: const {5: '5 min', 8: '8 min', 15: '15 min'}, value: _minutes, onChanged: (v) => setState(() => _minutes = v)),
        ],
      ),
    ),
    actions: [
      Btn.quiet('Cancel', onTap: () => Navigator.pop(context)),
      Btn(
        'Add it',
        onTap: () {
          final title = _title.text.trim(), goal = _goal.text.trim();
          if (title.isEmpty || goal.isEmpty) return say(context, 'Fill in both boxes.');
          Navigator.pop(context, PracticeDraft(title: title, goal: goal, minutes: _minutes));
        },
      ),
    ],
  );
}
