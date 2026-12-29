import 'package:cs_api/cs_api.dart';
import 'package:cs_data/cs_data.dart';
import 'package:cs_design/cs_design.dart';
import 'package:cs_frame/cs_frame.dart';

/// Files from every academy, inside the library.
class FilesView extends StatefulWidget {
  const FilesView({super.key});
  @override
  State<FilesView> createState() => _FilesViewState();
}

class _FilesViewState extends State<FilesView> {
  String _q = '';

  @override
  Widget build(BuildContext context) => DocView(
    doc: Docs.files,
    builder: (context, list, refresh) {
      if (list.files.isEmpty) {
        return ListView(
          children: const [
            SizedBox(height: 60),
            Empty('No files yet', body: 'Notes, worksheets and links from your teachers show here.'),
          ],
        );
      }
      final words = _q.toLowerCase().split(' ').where((w) => w.isNotEmpty);
      final found = list.files.where((f) => words.every('${f.title} ${f.folder ?? ''} ${f.note ?? ''}'.toLowerCase().contains)).toList();
      // What a teacher put first, then everything else by folder.
      final parts = <String, List<ClassFile>>{};
      for (final f in found) {
        parts.putIfAbsent(f.pinned ? 'Start here' : f.folder ?? 'Files', () => []).add(f);
      }
      return Column720(
        padding: const EdgeInsets.fromLTRB(20, 8, 20, 32),
        children: [
          if (list.files.length > 8) ...[
            TextField(
              onChanged: (v) => setState(() => _q = v),
              textInputAction: TextInputAction.search,
              decoration: const InputDecoration(hintText: 'Search files', prefixIcon: Icon(Icons.search_rounded)),
            ),
            const SizedBox(height: 20),
          ],
          if (found.isEmpty) Empty('Nothing called “$_q”', body: 'Try fewer words.'),
          for (final MapEntry(:key, :value) in parts.entries) ...[
            Padding(
              padding: const EdgeInsets.fromLTRB(4, 4, 4, 8),
              child: Semantics(header: true, child: Text(key, style: context.text.titleMedium)),
            ),
            for (final f in value)
              Padding(
                key: ValueKey(f.id),
                padding: const EdgeInsets.only(bottom: 10),
                child: _FileCard(f, onConfirmed: refresh),
              ),
            const SizedBox(height: 14),
          ],
        ],
      );
    },
  );
}

class _FileCard extends StatefulWidget {
  const _FileCard(this.item, {required this.onConfirmed});
  final ClassFile item;
  final Future<void> Function() onConfirmed;
  @override
  State<_FileCard> createState() => _FileCardState();
}

class _FileCardState extends State<_FileCard> {
  bool _busy = false;

  @override
  Widget build(BuildContext context) {
    final f = widget.item, api = context.session.api;
    final tile = f.link != null
        ? LinkTile(f.link!, title: f.title, note: f.group)
        : f.file != null
        ? FileTile(f.file!, title: f.title, note: f.group)
        : Panel(child: Text('${f.title} can’t be opened. Ask your teacher to add it again.', style: context.quiet));
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        tile,
        if (f.note?.isNotEmpty ?? false)
          Padding(
            padding: const EdgeInsets.fromLTRB(14, 8, 14, 0),
            child: Text(f.note!, style: context.quiet),
          ),
        if (f.mustConfirm)
          Padding(
            padding: const EdgeInsets.only(top: 8),
            child: f.confirmed
                ? Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 14),
                    child: Text('You’ve read this', style: context.quiet.copyWith(color: context.tones.yes)),
                  )
                : Btn.quiet(
                    'I’ve read this',
                    busy: _busy,
                    onTap: () async {
                      setState(() => _busy = true);
                      if (await attempt(context, () => api.confirmFile(f.id))) await widget.onConfirmed();
                      if (mounted) setState(() => _busy = false);
                    },
                  ),
          ),
      ],
    );
  }
}
