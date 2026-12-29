import 'package:cs_api/cs_api.dart';
import 'package:cs_data/cs_data.dart';
import 'package:cs_design/cs_design.dart';
import 'package:cs_frame/cs_frame.dart';

import 'fields.dart';
import 'router.dart';

class FilesPage extends StatelessWidget {
  const FilesPage({super.key});

  Future<void> _edit(BuildContext context, List<ClassFile> all, ClassFile? file) => Navigator.of(context, rootNavigator: true).push(
    MaterialPageRoute<void>(
      fullscreenDialog: true,
      builder: (_) => InColourOf(
        context.academy.tint,
        child: CurrentAcademy(
          membership: CurrentAcademy.of(context).membership,
          all: CurrentAcademy.of(context).all,
          choose: CurrentAcademy.of(context).choose,
          child: _FileForm(file, folders: {for (final f in all) ?f.folder}.toList()..sort()),
        ),
      ),
    ),
  );

  @override
  Widget build(BuildContext context) => DocView(
    key: ValueKey(context.academy.id),
    doc: Docs.academyFiles(context.academy.id),
    pull: false,
    builder: (context, list, refresh) {
      final parts = <String, List<ClassFile>>{};
      for (final f in list.files) {
        parts.putIfAbsent(f.pinned ? 'Shown first' : f.folder ?? 'Files', () => []).add(f);
      }
      return SubPage(
        back: '/teaching',
        bottom: Btn('Add a file or link', wide: true, onTap: () => _edit(context, list.files, null)),
        child: RefreshIndicator(
          onRefresh: refresh,
          child: Column720(
            children: [
              Semantics(header: true, child: Text('Files', style: context.text.headlineMedium)),
              const SizedBox(height: 20),
              if (list.files.isEmpty) const Empty('No files yet', body: 'Add notes, worksheets or links. Your students can keep them on their phones.'),
              for (final MapEntry(:key, :value) in parts.entries) ...[
                Padding(
                  padding: const EdgeInsets.fromLTRB(4, 0, 4, 8),
                  child: Semantics(header: true, child: Text(key, style: context.text.titleMedium)),
                ),
                for (final f in value)
                  Padding(key: ValueKey(f.id), padding: const EdgeInsets.only(bottom: 10), child: _row(context, f, () => _edit(context, list.files, f))),
                const SizedBox(height: 14),
              ],
            ],
          ),
        ),
      );
    },
  );

  Widget _row(BuildContext context, ClassFile f, VoidCallback edit) {
    final change = IconButton(tooltip: 'Change ${f.title}', icon: const Icon(Icons.edit_outlined), onPressed: edit);
    final note = [f.group ?? 'Everyone', if (!f.shared) 'Only staff'].join(' · ');
    return f.link != null
        ? LinkTile(f.link!, title: f.title, note: note, trailing: change)
        : f.file != null
        ? FileTile(f.file!, title: f.title, note: note, trailing: change)
        : Panel(
            onTap: edit,
            child: Text('${f.title} is missing. Add it again.', style: context.quiet),
          );
  }
}

class _FileForm extends StatefulWidget {
  const _FileForm(this.file, {required this.folders});
  final ClassFile? file;
  final List<String> folders;
  @override
  State<_FileForm> createState() => _FileFormState();
}

class _FileFormState extends State<_FileForm> {
  late final _title = TextEditingController(text: widget.file?.title);
  late final _note = TextEditingController(text: widget.file?.note);
  late final _folder = TextEditingController(text: widget.file?.folder);
  late final _link = TextEditingController(text: widget.file?.link);
  late bool _isLink = widget.file?.link != null, _pinned = widget.file?.pinned ?? false, _shared = widget.file?.shared ?? true;
  late String? _group = widget.file?.groupId;
  Picked? _new;
  bool _busy = false;
  double? _sent;
  String? _problem;

  @override
  void dispose() {
    for (final c in [_title, _note, _folder, _link]) {
      c.dispose();
    }
    super.dispose();
  }

  Future<void> _pick() async {
    final p = (await chooseFiles(context, several: false)).firstOrNull;
    if (p == null || !mounted) return;
    setState(() {
      _new = p;
      if (_title.text.trim().isEmpty) _title.text = p.name.replaceFirst(RegExp(r'\.\w+$'), '').replaceAll('_', ' ');
    });
  }

  String? _words(TextEditingController c) => c.text.trim().isEmpty ? null : c.text.trim();

  Future<void> _save() async {
    final before = widget.file, title = _title.text.trim();
    var link = _isLink ? _link.text.trim() : '';
    if (link.isNotEmpty && !link.contains('://')) link = 'https://$link';
    if (_isLink && !(Uri.tryParse(link)?.host.contains('.') ?? false)) return say(context, 'That link doesn’t look right. Copy it again.');
    if (!_isLink && _new == null && before?.file == null) return say(context, 'Choose a file first.');
    if (title.isEmpty) return setState(() => _problem = 'Give it a name.');
    final library = context.library, academy = context.academy.id;
    setState(() {
      _busy = true;
      _problem = null;
    });
    final ok = await attempt(context, () async {
      final p = _isLink ? null : _new;
      final upload = p == null
          ? null
          : await library.files.send(
              p.file,
              p.name,
              academy: academy,
              use: UploadRequestUse.file,
              onProgress: (v) {
                if (mounted) setState(() => _sent = v);
              },
            );
      final draft = ClassFileDraft(
        title: title,
        note: _words(_note),
        folder: _words(_folder),
        groupId: _group,
        pinned: _pinned,
        shared: _shared,
        upload: upload,
        link: _isLink && link != before?.link ? link : null,
      );
      before == null ? await library.api.addFile(academy, draft) : await library.api.changeFile(before.id, draft);
    });
    if (ok) library.refresh(Docs.academyFiles(academy)).ignore();
    if (!mounted) return;
    setState(() {
      _busy = false;
      _sent = null;
    });
    if (ok) Navigator.pop(context);
  }

  Future<void> _remove() async {
    final sure = await askFirst(context, 'Remove ${widget.file!.title}?', 'Your students won’t see it any more. You can’t undo this.', yes: 'Remove it');
    if (!sure || !mounted) return;
    final library = context.library, academy = context.academy.id;
    if (!await attempt(context, () => library.api.removeFile(widget.file!.id))) return;
    library.refresh(Docs.academyFiles(academy)).ignore();
    if (mounted) Navigator.pop(context);
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    body: SafeArea(
      child: Column(
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(12, 8, 12, 4),
            child: Row(
              children: [
                SquareButton(Icons.close_rounded, 'Close', () => Navigator.pop(context)),
                const Spacer(),
                if (widget.file != null) SquareButton(Icons.delete_outline_rounded, 'Remove this file', _busy ? null : _remove),
              ],
            ),
          ),
          Expanded(
            child: Column720(
              children: [
                Semantics(header: true, child: Text(widget.file == null ? 'Add a file or link' : 'Change this', style: context.text.headlineMedium)),
                const SizedBox(height: 20),
                Align(
                  alignment: Alignment.centerLeft,
                  child: Segments(items: const {false: 'File', true: 'Link'}, value: _isLink, onChanged: (v) => setState(() => _isLink = v)),
                ),
                const SizedBox(height: 14),
                if (_isLink)
                  TextField(
                    key: const ValueKey('link'),
                    controller: _link,
                    keyboardType: TextInputType.url,
                    autocorrect: false,
                    decoration: const InputDecoration(hintText: 'Paste a link', prefixIcon: Icon(Icons.link_rounded)),
                  )
                else ...[
                  if (_new != null)
                    ChosenFile(_new!.name, onRemove: () => setState(() => _new = null))
                  else if (widget.file?.file != null)
                    FileTile(widget.file!.file!),
                  if (_new == null) ...[
                    if (widget.file?.file != null) const SizedBox(height: 8),
                    Btn.quiet(widget.file?.file == null ? 'Choose a file' : 'Replace it', icon: Icons.attach_file_rounded, wide: true, onTap: _pick),
                  ],
                ],
                const SizedBox(height: 20),
                Labelled(
                  'Name',
                  TextField(
                    key: const ValueKey('title'),
                    controller: _title,
                    maxLength: 200,
                    textCapitalization: TextCapitalization.sentences,
                    decoration: InputDecoration(counterText: '', errorText: _problem),
                  ),
                ),
                Labelled(
                  'A note, if you like',
                  TextField(
                    controller: _note,
                    maxLength: 1000,
                    minLines: 1,
                    maxLines: 4,
                    decoration: const InputDecoration(counterText: ''),
                  ),
                ),
                GroupField(value: _group, onChanged: (g) => setState(() => _group = g)),
                Labelled(
                  'Folder, if you like',
                  Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      TextField(
                        key: const ValueKey('folder'),
                        controller: _folder,
                        maxLength: 60,
                        onChanged: (_) => setState(() {}),
                        textCapitalization: TextCapitalization.sentences,
                        decoration: const InputDecoration(counterText: ''),
                      ),
                      if (widget.folders.isNotEmpty) ...[
                        const SizedBox(height: 8),
                        Wrap(
                          spacing: 8,
                          runSpacing: 8,
                          children: [
                            for (final f in widget.folders)
                              if (f != _folder.text.trim()) Btn.quiet(f, onTap: () => setState(() => _folder.text = f)),
                          ],
                        ),
                      ],
                    ],
                  ),
                ),
                SwitchRow('Students can see it', 'They are told when you turn this on', value: _shared, onChanged: (v) => setState(() => _shared = v)),
                SwitchRow('Show it first', 'At the top of the list', value: _pinned, onChanged: (v) => setState(() => _pinned = v)),
                const SizedBox(height: 20),
                Btn(_busy && _sent != null && _sent! < 1 ? 'Sending ${(_sent! * 100).round()}%' : 'Save', wide: true, busy: _busy, onTap: _save),
              ],
            ),
          ),
        ],
      ),
    ),
  );
}
