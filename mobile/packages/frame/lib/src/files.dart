import 'dart:async';
import 'dart:io';

import 'package:cs_api/cs_api.dart';
import 'package:cs_design/cs_design.dart';
import 'package:file_selector/file_selector.dart';
import 'package:flutter/foundation.dart';
import 'package:image_picker/image_picker.dart';
import 'package:open_filex/open_filex.dart';
import 'package:pdf/pdf.dart';
import 'package:pdf/widgets.dart' as pw;

import 'doc_view.dart';
import 'session.dart';
import 'words.dart';

/// A file someone chose, before it is sent.
typedef Picked = ({File file, String name});

/// Parts of the phone or computer that tests stand in for.
abstract final class Device {
  static Future<List<Picked>> Function()? choosing;
  static Future<void> Function(File)? opening;
}

const biggestFile = 50 * 1024 * 1024;

/// The same list as the server's, in src/server/work/kinds.ts.
const _endings = ['pdf', 'doc', 'docx', 'txt', 'md', 'ppt', 'pptx', 'xls', 'xlsx', 'csv', ..._pictures, 'mp4', 'webm', 'mov', 'mp3', 'wav', 'zip'];
const _pictures = ['jpg', 'jpeg', 'png', 'webp', 'gif'];
String _ending(String name) => name.split('.').last.toLowerCase();
bool isPicture(String name) => _pictures.contains(_ending(name));

IconData fileIcon(String name) => switch (_ending(name)) {
  _ when isPicture(name) => Icons.image_outlined,
  'ppt' || 'pptx' => Icons.slideshow_outlined,
  'xls' || 'xlsx' || 'csv' => Icons.table_chart_outlined,
  'mp4' || 'webm' || 'mov' => Icons.movie_outlined,
  'mp3' || 'wav' => Icons.graphic_eq_rounded,
  'zip' => Icons.folder_zip_outlined,
  _ => Icons.description_outlined,
};

enum _From { camera, photos, files }

/// Asks where a file is, and gets it. Several only when they are photos: the pages of one piece of work.
Future<List<Picked>> chooseFiles(BuildContext context, {bool photosOnly = false, bool several = true}) async {
  try {
    final picked = Device.choosing != null ? await Device.choosing!() : await _choose(context, photosOnly: photosOnly, several: several);
    final ok = <Picked>[];
    for (final p in picked) {
      final problem = !_endings.contains(_ending(p.name))
          ? '${p.name} can’t be sent. Try a PDF, a document, a picture, sound or video.'
          : await p.file.length() > biggestFile
          ? '${p.name} is too big. The most is 50 MB.'
          : null;
      if (problem == null) {
        ok.add(p);
      } else if (context.mounted) {
        say(context, problem);
      }
    }
    return ok;
  } on Exception catch (e) {
    if (context.mounted) {
      say(context, '$e'.contains('camera_access_denied') ? 'Allow the camera in your phone’s settings to take a photo.' : 'That file couldn’t be opened.');
    }
    return const [];
  }
}

Future<List<Picked>> _choose(BuildContext context, {required bool photosOnly, required bool several}) async {
  final phone = Platform.isAndroid || Platform.isIOS;
  final from = !phone
      ? _From.files
      : await showModalBottomSheet<_From>(
          context: context,
          backgroundColor: context.tones.panel,
          showDragHandle: true,
          builder: (context) => SafeArea(
            child: Padding(
              padding: const EdgeInsets.fromLTRB(8, 0, 8, 12),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  for (final (from, icon, label) in [
                    (_From.camera, Icons.photo_camera_outlined, 'Take a photo'),
                    (_From.photos, Icons.image_outlined, 'Choose from your photos'),
                    if (!photosOnly) (_From.files, Icons.folder_outlined, 'Choose a file'),
                  ])
                    ListTile(
                      leading: Icon(icon),
                      title: Text(label, style: context.text.labelLarge),
                      onTap: () => Navigator.pop(context, from),
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                    ),
                ],
              ),
            ),
          ),
        );
  if (from == null) return const [];
  // Small enough to send on mobile data, and still easy to read.
  const side = 1800.0, quality = 80;
  final picker = ImagePicker();
  final List<XFile> found = switch (from) {
    _From.camera => [?await picker.pickImage(source: ImageSource.camera, maxWidth: side, maxHeight: side, imageQuality: quality)],
    _From.photos =>
      several
          ? await picker.pickMultiImage(maxWidth: side, maxHeight: side, imageQuality: quality)
          : [?await picker.pickImage(source: ImageSource.gallery, maxWidth: side, maxHeight: side, imageQuality: quality)],
    _From.files => [
      ?await openFile(
        acceptedTypeGroups: [
          XTypeGroup(label: 'Files', extensions: photosOnly ? _pictures : _endings, uniformTypeIdentifiers: const ['public.item']),
        ],
      ),
    ],
  };
  return [for (final x in found) (file: File(x.path), name: from == _From.camera ? 'Photo.${_ending(x.name)}' : x.name)];
}

/// One PDF with a photo on each page, so work on paper stays together and in order.
Future<File> joinPhotos(List<File> photos, File to) async {
  final bytes = await compute(_join, [for (final p in photos) await p.readAsBytes()]);
  return to.writeAsBytes(bytes);
}

Future<Uint8List> _join(List<Uint8List> photos) {
  final doc = pw.Document();
  for (final p in photos) {
    final image = pw.MemoryImage(p);
    final tall = (image.height ?? 1) >= (image.width ?? 1);
    doc.addPage(
      pw.Page(
        pageFormat: tall ? PdfPageFormat.a4 : PdfPageFormat.a4.landscape,
        margin: const pw.EdgeInsets.all(18),
        build: (_) => pw.Center(child: pw.Image(image)),
      ),
    );
  }
  return doc.save();
}

Future<void> _open(BuildContext context, File file, String name) async {
  if (Device.opening != null) return Device.opening!(file);
  if (isPicture(name)) {
    await Navigator.of(context, rootNavigator: true).push(MaterialPageRoute<void>(builder: (_) => _Picture(file, name)));
    return;
  }
  final result = await OpenFilex.open(file.path);
  if (result.type != ResultType.done && context.mounted) {
    say(context, result.type == ResultType.noAppToOpen ? 'There’s no app on this device that opens $name.' : 'That file couldn’t be opened.');
  }
}

/// A file that opens when tapped. It is fetched once, and stays for when there's no connection.
class FileTile extends StatefulWidget {
  const FileTile(this.file, {this.title, this.note, this.trailing, this.bare = false, super.key});
  final FileRef file;

  /// Shown in place of the file's own name.
  final String? title, note;
  final Widget? trailing;

  /// Without a card, for inside one.
  final bool bare;
  @override
  State<FileTile> createState() => _FileTileState();
}

class _FileTileState extends State<FileTile> {
  bool _here = false;
  double? _got;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _look();
  }

  @override
  void didUpdateWidget(FileTile old) {
    super.didUpdateWidget(old);
    if (old.file.key != widget.file.key) _look();
  }

  Future<void> _look() async {
    final here = await context.library.files.kept(widget.file) != null;
    if (mounted && here != _here) setState(() => _here = here);
  }

  Future<void> _tap() async {
    if (_got != null) return;
    final files = context.library.files;
    setState(() => _got = 0);
    await attempt(context, () async {
      final file = await files.get(
        widget.file,
        onProgress: (v) {
          if (mounted) setState(() => _got = v);
        },
      );
      if (!mounted) return;
      setState(() {
        _here = true;
        _got = null;
      });
      await _open(context, file, widget.file.name);
    });
    if (mounted) setState(() => _got = null);
  }

  @override
  Widget build(BuildContext context) {
    final f = widget.file;
    final row = Column(
      children: [
        Row(
          children: [
            FileBadge(fileIcon(f.name)),
            const SizedBox(width: 14),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(widget.title ?? f.name, style: context.text.labelLarge, maxLines: 2, overflow: TextOverflow.ellipsis),
                  const SizedBox(height: 2),
                  Text(
                    [?widget.note, if (f.size > 0) fileSize(f.size), if (_here) 'On this device'].join(' · '),
                    style: context.text.bodySmall!.copyWith(color: context.tones.sub),
                  ),
                ],
              ),
            ),
            ?widget.trailing,
          ],
        ),
        if (_got != null)
          Padding(
            padding: const EdgeInsets.only(top: 12),
            child: LinearProgressIndicator(
              value: _got == 0 ? null : _got,
              minHeight: 4,
              color: context.tones.tint,
              backgroundColor: context.tones.soft,
              semanticsLabel: 'Getting ${f.name}',
            ),
          ),
      ],
    );
    return widget.bare
        ? InkWell(
            onTap: _tap,
            borderRadius: BorderRadius.circular(12),
            child: Padding(padding: const EdgeInsets.symmetric(vertical: 8), child: row),
          )
        : Panel(padding: const EdgeInsets.all(14), onTap: _tap, child: row);
  }
}

class FileBadge extends StatelessWidget {
  const FileBadge(this.icon, {super.key});
  final IconData icon;
  @override
  Widget build(BuildContext context) => Container(
    width: 44,
    height: 44,
    decoration: BoxDecoration(color: context.tones.soft, borderRadius: BorderRadius.circular(12)),
    child: Icon(icon, color: context.tones.ink),
  );
}

/// A picture someone sent, shown where it is. Anything else is a [FileTile].
class SentFile extends StatefulWidget {
  const SentFile(this.file, {this.height, super.key});
  final FileRef file;

  /// Always this tall, so nothing around it moves while it loads.
  final double? height;
  @override
  State<SentFile> createState() => _SentFileState();
}

class _SentFileState extends State<SentFile> {
  File? _picture;
  bool _failed = false;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_picture == null && isPicture(widget.file.name)) unawaited(_get());
  }

  Future<void> _get() async {
    try {
      final f = await context.library.files.get(widget.file);
      if (mounted) setState(() => _picture = f);
    } on Exception {
      if (mounted) setState(() => _failed = true);
    }
  }

  @override
  Widget build(BuildContext context) {
    if (!isPicture(widget.file.name) || _failed) return FileTile(widget.file);
    final picture = _picture;
    return Semantics(
      button: true,
      label: 'Picture, ${widget.file.name}. Opens larger.',
      child: Material(
        color: context.tones.soft,
        borderRadius: BorderRadius.circular(18),
        clipBehavior: Clip.antiAlias,
        child: InkWell(
          onTap: picture == null ? null : () => _open(context, picture, widget.file.name),
          child: ConstrainedBox(
            constraints: widget.height == null
                ? const BoxConstraints(minHeight: 160, maxHeight: 460)
                : BoxConstraints.tightFor(width: 240, height: widget.height),
            child: picture == null
                ? const Center(child: SizedBox.square(dimension: 24, child: CircularProgressIndicator(strokeWidth: 2.5)))
                : Image.file(
                    picture,
                    fit: widget.height == null ? BoxFit.contain : BoxFit.cover,
                    alignment: Alignment.topCenter,
                    errorBuilder: (_, _, _) => const Center(child: Icon(Icons.broken_image_outlined)),
                  ),
          ),
        ),
      ),
    );
  }
}

class _Picture extends StatelessWidget {
  const _Picture(this.file, this.name);
  final File file;
  final String name;

  @override
  Widget build(BuildContext context) => Scaffold(
    backgroundColor: Colors.black,
    body: Stack(
      children: [
        Positioned.fill(
          child: InteractiveViewer(
            maxScale: 6,
            child: Image.file(file, fit: BoxFit.contain, semanticLabel: name),
          ),
        ),
        SafeArea(
          child: Padding(
            padding: const EdgeInsets.all(12),
            child: IconButton(
              onPressed: () => Navigator.pop(context),
              tooltip: 'Close',
              icon: const Icon(Icons.close_rounded, color: Colors.white),
              style: IconButton.styleFrom(minimumSize: const Size(48, 48), backgroundColor: Colors.black54),
            ),
          ),
        ),
      ],
    ),
  );
}

/// Opened files on this device, and a way to make room.
class KeptFiles extends StatefulWidget {
  const KeptFiles({super.key});
  @override
  State<KeptFiles> createState() => _KeptFilesState();
}

class _KeptFilesState extends State<KeptFiles> {
  int _size = 0;
  bool _shown = false;

  Future<void> _look() async {
    final n = await context.library.files.size();
    if (mounted) setState(() => _size = n);
  }

  /// This stays alive behind the other main screens, so it looks again each time it is shown.
  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    final shown = TickerMode.valuesOf(context).enabled;
    if (shown && !_shown) unawaited(_look());
    _shown = shown;
  }

  @override
  Widget build(BuildContext context) => _size == 0
      ? const SizedBox.shrink()
      : Padding(
          padding: const EdgeInsets.only(bottom: 14),
          child: Panel(
            child: SizedBox(
              width: double.infinity,
              // The button goes underneath when the words need the line.
              child: Wrap(
                alignment: WrapAlignment.spaceBetween,
                crossAxisAlignment: WrapCrossAlignment.center,
                spacing: 12,
                runSpacing: 10,
                children: [
                  Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text('Files on this device', style: context.text.titleMedium),
                      Text('${fileSize(_size)}. They open with no connection.', style: context.quiet),
                    ],
                  ),
                  Btn.quiet(
                    'Remove',
                    onTap: () async {
                      await context.library.files.clear();
                      await _look();
                    },
                  ),
                ],
              ),
            ),
          ),
        );
}
