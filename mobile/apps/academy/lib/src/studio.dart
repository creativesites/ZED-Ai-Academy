import 'package:cs_api/cs_api.dart';
import 'package:cs_data/cs_data.dart';
import 'package:cs_design/cs_design.dart';
import 'package:cs_frame/cs_frame.dart';
import 'package:go_router/go_router.dart';

import 'fields.dart';
import 'router.dart';

/// Asks for a name. Null when the person backs out or leaves it empty.
Future<String?> askName(BuildContext context, String title, {String start = '', String yes = 'Save', String? hint}) =>
    showDialog<String>(context: context, builder: (_) => _NameDialog(title, start, yes, hint));

class _NameDialog extends StatefulWidget {
  const _NameDialog(this.title, this.start, this.yes, this.hint);
  final String title, start, yes;
  final String? hint;
  @override
  State<_NameDialog> createState() => _NameDialogState();
}

class _NameDialogState extends State<_NameDialog> {
  late final _name = TextEditingController(text: widget.start);

  @override
  void dispose() {
    _name.dispose();
    super.dispose();
  }

  void _done() {
    final name = _name.text.trim();
    if (name.isNotEmpty) Navigator.pop(context, name);
  }

  @override
  Widget build(BuildContext context) => AlertDialog(
    backgroundColor: context.tones.panel,
    title: Text(widget.title, style: context.text.titleLarge),
    content: SizedBox(
      width: 420,
      child: TextField(
        key: const ValueKey('name'),
        controller: _name,
        autofocus: true,
        maxLength: 160,
        textCapitalization: TextCapitalization.sentences,
        onSubmitted: (_) => _done(),
        decoration: InputDecoration(hintText: widget.hint, counterText: ''),
      ),
    ),
    actions: [
      Btn.quiet('Cancel', onTap: () => Navigator.pop(context)),
      Btn(widget.yes, onTap: _done),
    ],
  );
}

Future<void> newCourse(BuildContext context) async {
  final title = await askName(context, 'New course', yes: 'Start it', hint: 'Selling at the market');
  if (title == null || !context.mounted) return;
  final library = context.library, academy = context.academy.id;
  StudioCourse? made;
  await attempt(context, () async {
    made = await library.api.createCourse(academy, CourseDraft(title: title));
    await library.save(Docs.studioCourse(made!.id), made!.toJson());
    library.refresh(Docs.academyCourses(academy)).ignore();
  });
  if (made != null && context.mounted) context.push('/courses/${made!.id}').ignore();
}

/// A course as its makers see it: chapters, lessons and whether students can see it.
class CourseStudioPage extends StatelessWidget {
  const CourseStudioPage(this.id, {super.key});
  final String id;

  @override
  Widget build(BuildContext context) => SubPage(
    back: '/courses',
    child: DocView(doc: Docs.studioCourse(id), builder: (context, course, _) => _Studio(course)),
  );
}

class _Studio extends StatefulWidget {
  const _Studio(this.course);
  final StudioCourse course;
  @override
  State<_Studio> createState() => _StudioState();
}

class _StudioState extends State<_Studio> {
  bool _busy = false;
  StudioCourse get c => widget.course;

  Future<void> _change(Future<StudioCourse> Function(Api api) work, [String? done]) async {
    if (_busy) return;
    setState(() => _busy = true);
    final library = context.library, academy = context.academy.id;
    await attempt(context, () async {
      final saved = await work(library.api);
      await library.save(Docs.studioCourse(c.id), saved.toJson());
      library.refresh(Docs.academyCourses(academy)).ignore();
      if (done != null && mounted) say(context, done);
    });
    if (mounted) setState(() => _busy = false);
  }

  /// The chapters as they are now, ready to be rearranged and sent back.
  List<_Chapter> _outline() => [
    for (final ch in c.chapters) _Chapter(ch.id, ch.title, [for (final l in ch.lessons) OutlineLesson(id: l.id, title: l.title)]),
  ];

  Future<void> _save(List<_Chapter> chapters, [List<String> removed = const []]) => _change(
    (api) => api.saveOutline(
      c.id,
      Outline(
        chapters: [for (final ch in chapters) OutlineChapter(id: ch.id, title: ch.title, lessons: ch.lessons)],
        removed: removed,
      ),
    ),
  );

  Future<void> _addLesson(int chapter) async {
    final title = await askName(context, 'New lesson', yes: 'Add it');
    if (title == null || !mounted) return;
    await _save(_outline()..[chapter].lessons.add(OutlineLesson(title: title)));
  }

  Future<void> _addChapter() async {
    final title = await askName(context, 'New chapter', yes: 'Add it');
    if (title == null || !mounted) return;
    await _save(_outline()..add(_Chapter(null, title, [])));
  }

  Future<void> _chapter(int i, _Act act) async {
    final all = _outline(), ch = all[i];
    switch (act) {
      case _Act.rename:
        final title = await askName(context, 'Rename chapter', start: ch.title);
        if (title == null || !mounted) return;
        all[i] = _Chapter(ch.id, title, ch.lessons);
        await _save(all);
      case _Act.up || _Act.down:
        all.insert(act == _Act.up ? i - 1 : i + 1, all.removeAt(i));
        await _save(all);
      case _Act.delete:
        final body = ch.lessons.isEmpty ? 'It has no lessons.' : 'Its ${count(ch.lessons.length, 'lesson')} go with it. This can’t be undone.';
        if (!await askFirst(context, 'Delete “${ch.title}”?', body, yes: 'Delete') || !mounted) return;
        all.removeAt(i);
        await _save(all, [ch.id!, for (final l in ch.lessons) l.id!]);
    }
  }

  Future<void> _lesson(int i, int j, _Act act) async {
    final all = _outline(), lessons = all[i].lessons, lesson = lessons[j];
    switch (act) {
      case _Act.rename:
        final title = await askName(context, 'Rename lesson', start: lesson.title);
        if (title == null || !mounted) return;
        lessons[j] = OutlineLesson(id: lesson.id, title: title);
        await _save(all);
      case _Act.up || _Act.down:
        lessons.insert(act == _Act.up ? j - 1 : j + 1, lessons.removeAt(j));
        await _save(all);
      case _Act.delete:
        if (!await askFirst(context, 'Delete “${lesson.title}”?', 'Everything in it goes too. This can’t be undone.', yes: 'Delete') || !mounted) return;
        lessons.removeAt(j);
        await _save(all, [lesson.id!]);
    }
  }

  Widget _menu(String what, int at, int length, void Function(_Act) onPick) => PopupMenuButton<_Act>(
    tooltip: 'Change $what',
    enabled: !_busy,
    icon: Icon(Icons.more_horiz_rounded, color: context.tones.sub),
    color: context.tones.panel,
    onSelected: onPick,
    itemBuilder: (_) => [
      const PopupMenuItem(value: _Act.rename, child: Text('Rename')),
      if (at > 0) const PopupMenuItem(value: _Act.up, child: Text('Move up')),
      if (at < length - 1) const PopupMenuItem(value: _Act.down, child: Text('Move down')),
      const PopupMenuItem(value: _Act.delete, child: Text('Delete')),
    ],
  );

  @override
  Widget build(BuildContext context) {
    final published = c.status == AcademyCourseStatus.published;
    return Column720(
      children: [
        Semantics(header: true, child: Text(c.title, style: context.text.headlineMedium)),
        const SizedBox(height: 4),
        Text(
          '${switch (c.status) {
            AcademyCourseStatus.published => 'Students can see it',
            AcademyCourseStatus.archived => 'Archived',
            _ => 'Not published',
          }} · ${priceOf(c.price)}',
          style: context.quiet,
        ),
        const SizedBox(height: 14),
        Wrap(
          spacing: 10,
          runSpacing: 10,
          children: [
            Btn.quiet('Name and price', icon: Icons.edit_outlined, onTap: () => context.push('/courses/${c.id}/details')),
            if (published)
              Btn.quiet(
                'Take it back',
                onTap: () async {
                  final sure = await askFirst(
                    context,
                    'Stop showing this course?',
                    'New students won’t see it. People already on it keep what they have.',
                    yes: 'Take it back',
                  );
                  if (!sure) return;
                  await _change((api) => api.setPublished(c.id, const Publishing(published: false)), 'Taken back.');
                },
              )
            else
              Btn('Publish', busy: _busy, onTap: () => _change((api) => api.setPublished(c.id, const Publishing(published: true)), 'Students can see it now.')),
          ],
        ),
        for (final (i, ch) in c.chapters.indexed) ...[
          const SizedBox(height: 24),
          Row(
            children: [
              Expanded(
                child: Semantics(header: true, child: Text(ch.title, style: context.text.titleLarge)),
              ),
              _menu('chapter ${ch.title}', i, c.chapters.length, (a) => _chapter(i, a)),
            ],
          ),
          const SizedBox(height: 8),
          for (final (j, l) in ch.lessons.indexed)
            Padding(
              padding: const EdgeInsets.only(bottom: 8),
              child: Panel(
                padding: const EdgeInsets.fromLTRB(16, 10, 6, 10),
                onTap: () => context.push('/courses/${c.id}/lessons/${l.id}'),
                child: Row(
                  children: [
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(l.title, style: context.text.labelLarge),
                          Text(l.parts == 0 ? 'Nothing in it yet' : count(l.parts, 'part'), style: context.quiet),
                        ],
                      ),
                    ),
                    _menu('lesson ${l.title}', j, ch.lessons.length, (a) => _lesson(i, j, a)),
                  ],
                ),
              ),
            ),
          Btn.quiet('Add a lesson', icon: Icons.add_rounded, wide: true, onTap: _busy ? null : () => _addLesson(i)),
        ],
        const SizedBox(height: 24),
        Btn.quiet('Add a chapter', icon: Icons.add_rounded, wide: true, onTap: _busy ? null : _addChapter),
      ],
    );
  }
}

enum _Act { rename, up, down, delete }

class _Chapter {
  _Chapter(this.id, this.title, this.lessons);
  final String? id;
  final String title;
  final List<OutlineLesson> lessons;
}

/// The course's name, what it says about itself, and its price.
class CourseDetailsPage extends StatelessWidget {
  const CourseDetailsPage(this.id, {super.key});
  final String id;

  @override
  Widget build(BuildContext context) => DocView(doc: Docs.studioCourse(id), pull: false, builder: (context, course, _) => _Details(course));
}

class _Details extends StatefulWidget {
  const _Details(this.course);
  final StudioCourse course;
  @override
  State<_Details> createState() => _DetailsState();
}

class _DetailsState extends State<_Details> {
  late final _title = TextEditingController(text: widget.course.title);
  late final _about = TextEditingController(text: widget.course.description);
  late final _price = TextEditingController(text: widget.course.price == null ? '' : '${widget.course.price!.amount.round()}');
  bool _busy = false;

  @override
  void dispose() {
    for (final c in [_title, _about, _price]) {
      c.dispose();
    }
    super.dispose();
  }

  Future<void> _save() async {
    final title = _title.text.trim(), price = _price.text.trim();
    if (title.isEmpty) return say(context, 'Give the course a name.');
    final amount = price.isEmpty ? null : num.tryParse(price);
    if (price.isNotEmpty && (amount == null || amount < 0 || amount > 1000000)) return say(context, 'Write the price as a number, such as 150.');
    setState(() => _busy = true);
    final library = context.library, academy = context.academy.id, id = widget.course.id;
    final ok = await attempt(context, () async {
      final about = _about.text.trim();
      final saved = await library.api.saveStudioCourse(id, CourseEdit(title: title, description: about.isEmpty ? null : about, amount: amount));
      await library.save(Docs.studioCourse(id), saved.toJson());
      library.refresh(Docs.academyCourses(academy)).ignore();
    });
    if (!mounted) return;
    setState(() => _busy = false);
    if (!ok) return;
    say(context, 'Saved.');
    context.canPop() ? context.pop() : context.go('/courses/$id');
  }

  @override
  Widget build(BuildContext context) => SubPage(
    back: '/courses/${widget.course.id}',
    bottom: Btn('Save', wide: true, busy: _busy, onTap: _save),
    child: Column720(
      children: [
        Semantics(header: true, child: Text('Name and price', style: context.text.headlineMedium)),
        const SizedBox(height: 22),
        Labelled(
          'Name',
          TextField(
            key: const ValueKey('title'),
            controller: _title,
            maxLength: 160,
            decoration: const InputDecoration(counterText: ''),
          ),
        ),
        Labelled(
          'What will students be able to do after it?',
          TextField(
            key: const ValueKey('about'),
            controller: _about,
            minLines: 3,
            maxLines: 10,
            maxLength: 4000,
            textCapitalization: TextCapitalization.sentences,
            decoration: const InputDecoration(counterText: ''),
          ),
        ),
        if (widget.course.priceLocked)
          Text('The price of this course is set on the website.', style: context.quiet)
        else
          Labelled(
            'Price in kwacha',
            TextField(
              key: const ValueKey('price'),
              controller: _price,
              keyboardType: TextInputType.number,
              decoration: const InputDecoration(hintText: 'Leave empty if it’s free'),
            ),
          ),
      ],
    ),
  );
}
