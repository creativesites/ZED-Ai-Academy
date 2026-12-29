import 'dart:async';
import 'dart:io';

import 'package:cs_api/cs_api.dart';
import 'package:cs_data/cs_data.dart';
import 'package:cs_design/cs_design.dart';
import 'package:cs_frame/cs_frame.dart';
import 'package:go_router/go_router.dart';

/// Not sent, and too long ago to still be waiting for.
bool _missed(Homework h) => h.state == HomeworkState.todo && DateTime.now().difference(h.dueAt).inDays >= 14;
bool isToDo(Homework h) => (h.state == HomeworkState.todo || h.state == HomeworkState.again) && !_missed(h);

class HomeworkListPage extends StatelessWidget {
  const HomeworkListPage({super.key});

  @override
  Widget build(BuildContext context) => DocView(
    doc: Docs.homework,
    builder: (context, list, _) {
      final all = list.homework, late = all.reversed;
      final parts = {
        'To do': all.where(isToDo).toList()..sort((a, b) => (a.state == HomeworkState.again ? 0 : 1) - (b.state == HomeworkState.again ? 0 : 1)),
        'Waiting to be marked': late.where((h) => h.state == HomeworkState.sent).toList(),
        'Marked': late.where((h) => h.state == HomeworkState.marked).toList(),
        'Missed': late.where(_missed).toList(),
      };
      return Column720(
        padding: const EdgeInsets.fromLTRB(20, 16, 20, 32),
        children: [
          Semantics(header: true, child: Text('Homework', style: context.text.headlineMedium)),
          const SizedBox(height: 20),
          if (all.isEmpty)
            const Padding(
              padding: EdgeInsets.only(top: 40),
              child: Empty('No homework yet', body: 'When a teacher sets some, it shows here.'),
            )
          else if (parts['To do']!.isEmpty)
            Padding(
              padding: const EdgeInsets.fromLTRB(4, 0, 4, 22),
              child: Text('You’re up to date.', style: context.quiet),
            ),
          for (final MapEntry(:key, :value) in parts.entries)
            if (value.isNotEmpty) ...[
              Padding(
                padding: const EdgeInsets.fromLTRB(4, 0, 4, 8),
                child: Semantics(header: true, child: Text(key, style: context.text.titleMedium)),
              ),
              for (final h in value) Padding(padding: const EdgeInsets.only(bottom: 10), child: _Card(h)),
              const SizedBox(height: 14),
            ],
        ],
      );
    },
  );
}

class _Card extends StatelessWidget {
  const _Card(this.h);
  final Homework h;

  @override
  Widget build(BuildContext context) {
    final overdue = h.state == HomeworkState.todo && h.dueAt.isBefore(DateTime.now());
    return Panel(
      onTap: () => context.push('/homework/${h.id}'),
      child: MergeSemantics(
        child: Row(
          children: [
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(h.title, style: context.text.titleMedium),
                  const SizedBox(height: 2),
                  Text(switch (h.state) {
                    HomeworkState.again => 'Your teacher asked for another try',
                    HomeworkState.sent => 'Sent',
                    HomeworkState.marked => day(h.dueAt),
                    _ => due(h.dueAt),
                  }, style: context.quiet.copyWith(color: overdue || h.state == HomeworkState.again ? context.tones.no : null)),
                ],
              ),
            ),
            const SizedBox(width: 12),
            if (h.grade != null)
              Text('${points(h.grade!)} / ${h.points}', style: context.text.titleMedium)
            else
              Icon(Icons.chevron_right_rounded, color: context.tones.sub),
          ],
        ),
      ),
    );
  }
}

class HomeworkDetailPage extends StatelessWidget {
  const HomeworkDetailPage(this.id, {super.key});
  final String id;

  @override
  Widget build(BuildContext context) => SubPage(
    back: '/homework',
    child: DocView(
      doc: Docs.homeworkPage(id),
      builder: (context, page, refresh) => _Detail(page, refresh, key: ValueKey(id)),
    ),
  );
}

class _Detail extends StatelessWidget {
  const _Detail(this.page, this.refresh, {super.key});
  final HomeworkPage page;
  final Future<void> Function() refresh;

  @override
  Widget build(BuildContext context) {
    final h = page.homework;
    return Column720(
      children: [
        Semantics(header: true, child: Text(h.title, style: context.text.headlineMedium)),
        const SizedBox(height: 6),
        Text([due(h.dueAt), 'Out of ${h.points}', ?h.group].join(' · '), style: context.quiet),
        const SizedBox(height: 20),
        if (h.state == HomeworkState.marked) ...[_Mark(page), const SizedBox(height: 20)],
        if (page.text?.isNotEmpty ?? false) ...[SelectableText(page.text!, style: context.text.bodyLarge), const SizedBox(height: 20)],
        for (final f in page.files) Padding(padding: const EdgeInsets.only(bottom: 10), child: FileTile(f)),
        if (page.files.isNotEmpty) const SizedBox(height: 10),
        if (page.criteria.isNotEmpty) ...[CriteriaPanel(page.criteria), const SizedBox(height: 20)],
        _Answering(page, refresh),
      ],
    );
  }
}

class _Mark extends StatelessWidget {
  const _Mark(this.page);
  final HomeworkPage page;

  @override
  Widget build(BuildContext context) {
    final a = page.answer!, h = page.homework;
    return Panel(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Semantics(
            label: '${points(h.grade ?? 0)} out of ${h.points}',
            excludeSemantics: true,
            child: Text.rich(
              TextSpan(
                text: points(h.grade ?? 0),
                style: context.text.headlineMedium!.copyWith(fontSize: 44, height: 1.1),
                children: [TextSpan(text: ' out of ${h.points}', style: context.quiet)],
              ),
            ),
          ),
          if (a.feedback?.isNotEmpty ?? false) ...[
            const SizedBox(height: 12),
            Text('From your teacher', style: context.text.bodySmall!.copyWith(color: context.tones.sub)),
            const SizedBox(height: 2),
            SelectableText(a.feedback!, style: context.text.bodyLarge),
          ],
        ],
      ),
    );
  }
}

/// What was sent, or a place to write and send it.
class _Answering extends StatefulWidget {
  const _Answering(this.page, this.refresh);
  final HomeworkPage page;
  final Future<void> Function() refresh;
  @override
  State<_Answering> createState() => _AnsweringState();
}

class _AnsweringState extends State<_Answering> {
  final _text = TextEditingController(), _link = TextEditingController();
  late final Library _library = context.library;
  String get _id => widget.page.homework.id;
  late final Doc<Map<String, dynamic>> _draft = Doc('homework-draft:$_id', (j) => j, (_) => throw UnsupportedError('Only kept here'));

  /// Photos are the pages of one answer. Anything else is on its own.
  List<Picked> _files = [];
  bool _open = false, _keep = true, _ready = false, _busy = false;
  double? _sent;
  Timer? _pause;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (!_ready) unawaited(_restore());
  }

  @override
  void didUpdateWidget(_Answering old) {
    super.didUpdateWidget(old);
    // The teacher asked for another try, or marked it, while this was open.
    if (old.page.homework.state != widget.page.homework.state && !_busy) {
      _open = widget.page.homework.state == HomeworkState.again;
      if (_open && _text.text.isEmpty) _fill();
    }
  }

  void _fill() {
    _text.text = widget.page.answer?.text ?? '';
    _link.text = widget.page.answer?.link ?? '';
    _keep = true;
  }

  /// What was being written last time, even if the app was closed.
  Future<void> _restore() async {
    final d = await _library.read(_draft);
    final files = <Picked>[];
    for (final f in d?['files'] as List? ?? const []) {
      final held = await _library.files.held((f as Map)['at'] as String);
      if (held != null) files.add((file: held, name: f['name'] as String));
    }
    if (!mounted) return;
    setState(() {
      _ready = true;
      _open = d != null || widget.page.homework.state == HomeworkState.again;
      if (d == null) return _fill();
      _text.text = d['text'] as String? ?? '';
      _link.text = d['link'] as String? ?? '';
      _keep = d['keep'] as bool? ?? true;
      _files = files;
    });
  }

  @override
  void dispose() {
    if (_pause?.isActive ?? false) {
      _pause!.cancel();
      unawaited(_save());
    }
    _text.dispose();
    _link.dispose();
    super.dispose();
  }

  Future<void> _save() => _library.save(_draft, {
    'text': _text.text,
    'link': _link.text,
    'keep': _keep,
    'files': [
      for (final f in _files) {'at': Files.shortOf(f.file), 'name': f.name},
    ],
  });
  void _typed(String _) {
    _pause?.cancel();
    _pause = Timer(const Duration(milliseconds: 500), _save);
    setState(() {});
  }

  Future<void> _add() async {
    final more = _files.isNotEmpty;
    final picked = await chooseFiles(context, photosOnly: more);
    if (picked.isEmpty || !mounted) return;
    final held = <Picked>[for (final p in picked) (file: await _library.files.hold(p.file, p.name, of: _id), name: p.name)];
    if (!mounted) return;
    setState(() {
      final pages = [..._files, ...held];
      _files = pages.every((p) => isPicture(p.name)) ? pages.take(12).toList() : [held.last];
      _keep = false;
    });
    await _save();
  }

  Future<void> _remove(Picked p) async {
    setState(() => _files = [..._files]..remove(p));
    await _save();
  }

  bool get _empty => _text.text.trim().isEmpty && _link.text.trim().isEmpty && _files.isEmpty && !(_keep && widget.page.answer?.file != null);

  Future<void> _send() async {
    var link = _link.text.trim();
    if (link.isNotEmpty && !link.contains('://')) link = 'https://$link';
    if (link.isNotEmpty && !(Uri.tryParse(link)?.host.contains('.') ?? false)) return say(context, 'That link doesn’t look right. Copy it again.');
    FocusScope.of(context).unfocus();
    setState(() {
      _busy = true;
      _sent = null;
    });
    final text = _text.text.trim(), h = widget.page.homework;
    final done = await attempt(context, () async {
      Uploaded? upload;
      if (_files.isNotEmpty) {
        var file = _files.first.file, name = _files.first.name;
        if (_files.length > 1) {
          name = '${h.title}.pdf';
          file = await joinPhotos([for (final f in _files) f.file], File('${file.parent.path}/pages.pdf'));
        }
        upload = await _library.files.send(
          file,
          name,
          academy: h.academyId,
          use: UploadRequestUse.answer,
          onProgress: (v) {
            if (mounted) setState(() => _sent = v);
          },
        );
      }
      final page = await _library.api.sendHomework(
        h.id,
        AnswerDraft(text: text.isEmpty ? null : text, link: link.isEmpty ? null : link, upload: upload, keepFile: _keep && upload == null),
      );
      _pause?.cancel();
      await _library.save(Docs.homeworkPage(h.id), page.toJson());
      await _library.store.removeDocs(_library.userId, [_draft.key]);
      await _library.files.letGo(of: h.id);
      _library.refresh(Docs.homework).ignore();
    });
    if (!mounted) return;
    setState(() {
      _busy = false;
      if (done) {
        _open = false;
        _files = [];
        _fill();
      }
    });
    if (done) {
      say(context, 'Sent to your teacher.');
      unawaited(widget.refresh());
    }
  }

  @override
  Widget build(BuildContext context) {
    final a = widget.page.answer, state = widget.page.homework.state;
    if (!_ready) return const SizedBox.shrink();
    if (a != null && (!_open || state == HomeworkState.marked)) return _sentView(context, a, change: state == HomeworkState.sent);
    final takes = widget.page.accepts, file = takes != HomeworkPageAccepts.link, link = takes != HomeworkPageAccepts.file;
    final photos = _files.isNotEmpty && _files.every((f) => isPicture(f.name));
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        if (state == HomeworkState.again && (a?.feedback?.isNotEmpty ?? false)) ...[
          Panel(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('Your teacher asked for another try', style: context.text.titleMedium),
                const SizedBox(height: 6),
                SelectableText(a!.feedback!, style: context.text.bodyLarge),
              ],
            ),
          ),
          const SizedBox(height: 20),
        ],
        Semantics(header: true, child: Text('Your answer', style: context.text.titleMedium)),
        const SizedBox(height: 10),
        TextField(
          key: const ValueKey('answer'),
          controller: _text,
          onChanged: _typed,
          enabled: !_busy,
          minLines: 3,
          maxLines: 14,
          maxLength: 10000,
          textCapitalization: TextCapitalization.sentences,
          decoration: const InputDecoration(hintText: 'Write here', counterText: ''),
        ),
        if (link) ...[
          const SizedBox(height: 10),
          TextField(
            key: const ValueKey('link'),
            controller: _link,
            onChanged: _typed,
            enabled: !_busy,
            keyboardType: TextInputType.url,
            autocorrect: false,
            decoration: const InputDecoration(hintText: 'Paste a link', prefixIcon: Icon(Icons.link_rounded)),
          ),
        ],
        if (file) ...[
          const SizedBox(height: 10),
          if (_keep && _files.isEmpty && a?.file != null)
            FileTile(
              a!.file!,
              trailing: IconButton(
                tooltip: 'Remove ${a.file!.name}',
                icon: const Icon(Icons.close_rounded),
                onPressed: () {
                  setState(() => _keep = false);
                  unawaited(_save());
                },
              ),
            ),
          if (photos) _Pages(_files, onRemove: _busy ? null : _remove) else for (final f in _files) _Chosen(f, onRemove: _busy ? null : () => _remove(f)),
          if (_files.isNotEmpty || (_keep && a?.file != null)) const SizedBox(height: 10),
          Btn.quiet(
            photos
                ? 'Add another page'
                : _files.isEmpty
                ? 'Add a photo or file'
                : 'Choose a different file',
            icon: Icons.attach_file_rounded,
            wide: true,
            onTap: _busy ? null : _add,
          ),
        ],
        const SizedBox(height: 20),
        Btn(
          !_busy
              ? a == null
                    ? 'Send'
                    : 'Send again'
              : _sent == null || _sent == 1
              ? 'Sending'
              : 'Sending ${(_sent! * 100).round()}%',
          wide: true,
          busy: _busy,
          onTap: _empty ? null : _send,
        ),
        const SizedBox(height: 10),
        Text(
          state == HomeworkState.todo && widget.page.homework.dueAt.isBefore(DateTime.now())
              ? 'The time has passed. You can still send it, and it will say it was late.'
              : 'What you write is kept on this device until you send it.',
          style: context.text.bodySmall!.copyWith(color: context.tones.sub),
          textAlign: TextAlign.center,
        ),
      ],
    );
  }

  Widget _sentView(BuildContext context, Answer a, {required bool change}) => Column(
    crossAxisAlignment: CrossAxisAlignment.stretch,
    children: [
      Semantics(header: true, child: Text('Your answer', style: context.text.titleMedium)),
      const SizedBox(height: 2),
      Text('Sent ${dayIn(a.sentAt)}, ${clock(a.sentAt)}${a.late ? ', late' : ''}', style: context.quiet),
      const SizedBox(height: 12),
      AnswerBody(a),
      if (change) ...[
        const SizedBox(height: 14),
        Btn.quiet('Change it', wide: true, onTap: () => setState(() => _open = true)),
        const SizedBox(height: 10),
        Text(
          'You can change it until it’s marked.',
          style: context.text.bodySmall!.copyWith(color: context.tones.sub),
          textAlign: TextAlign.center,
        ),
      ],
    ],
  );
}

class _Chosen extends StatelessWidget {
  const _Chosen(this.file, {required this.onRemove});
  final Picked file;
  final VoidCallback? onRemove;

  @override
  Widget build(BuildContext context) => Panel(
    padding: const EdgeInsets.fromLTRB(14, 8, 6, 8),
    child: Row(
      children: [
        FileBadge(fileIcon(file.name)),
        const SizedBox(width: 14),
        Expanded(
          child: Text(file.name, style: context.text.labelLarge, maxLines: 2, overflow: TextOverflow.ellipsis),
        ),
        IconButton(tooltip: 'Remove ${file.name}', onPressed: onRemove, icon: const Icon(Icons.close_rounded)),
      ],
    ),
  );
}

/// Photos in the order they will be read.
class _Pages extends StatelessWidget {
  const _Pages(this.pages, {required this.onRemove});
  final List<Picked> pages;
  final void Function(Picked)? onRemove;

  @override
  Widget build(BuildContext context) => Wrap(
    spacing: 10,
    runSpacing: 10,
    children: [
      for (final (i, p) in pages.indexed)
        SizedBox(
          width: 104,
          height: 138,
          child: Stack(
            children: [
              Positioned.fill(
                child: ClipRRect(
                  borderRadius: BorderRadius.circular(12),
                  child: ColoredBox(
                    color: context.tones.soft,
                    child: Image.file(p.file, fit: BoxFit.cover, cacheWidth: 312, semanticLabel: 'Page ${i + 1}'),
                  ),
                ),
              ),
              Positioned(
                right: 2,
                top: 2,
                child: IconButton(
                  tooltip: 'Remove page ${i + 1}',
                  onPressed: onRemove == null ? null : () => onRemove!(p),
                  icon: const Icon(Icons.close_rounded, size: 18, color: Colors.white),
                  style: IconButton.styleFrom(minimumSize: const Size(44, 44), backgroundColor: Colors.black54),
                ),
              ),
            ],
          ),
        ),
    ],
  );
}
