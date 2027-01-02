import 'package:cs_design/cs_design.dart';
import 'package:flutter/gestures.dart';
import 'package:html/dom.dart' as dom;
import 'package:html/parser.dart' as html;
import 'package:url_launcher/url_launcher.dart';

/// Opens web, email and phone links. Anything else in a lesson is ignored.
Future<void> openLink(BuildContext context, String? address) async {
  final uri = Uri.tryParse(address?.trim() ?? '');
  if (uri == null || !const {'https', 'http', 'mailto', 'tel'}.contains(uri.scheme)) return;
  var ok = false;
  try {
    ok = await launchUrl(uri, mode: LaunchMode.externalApplication);
  } on Exception {
    ok = false;
  }
  if (!ok && context.mounted) say(context, 'That link couldn\'t be opened.');
}

/// The HTML the website's editor makes: headings, lists, quotes, code, tables and pictures. Unknown tags show their words.
class RichHtml extends StatefulWidget {
  const RichHtml(this.source, {super.key});
  final String source;

  @override
  State<RichHtml> createState() => _RichHtmlState();
}

class _RichHtmlState extends State<RichHtml> {
  final _taps = <TapGestureRecognizer>[];

  void _clear() {
    for (final t in _taps) {
      t.dispose();
    }
    _taps.clear();
  }

  @override
  void dispose() {
    _clear();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    _clear();
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      spacing: 14,
      children: _flow(html.parseFragment(widget.source).nodes, context.text.bodyLarge!),
    );
  }

  static const _hidden = {'script', 'style', 'iframe', 'object', 'svg', 'template'};
  static const _blocks = {
    'p', 'div', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'ul', 'ol', 'blockquote', 'pre', 'table', 'hr', 'img', 'figure', 'figcaption', 'section', 'article', //
  };

  /// Runs of words become one paragraph; block tags become widgets of their own.
  List<Widget> _flow(List<dom.Node> nodes, TextStyle style) {
    final out = <Widget>[], run = <dom.Node>[];
    void flush() {
      final spans = _trim(_inline(run, style));
      run.clear();
      if (spans.isNotEmpty) out.add(Text.rich(TextSpan(children: spans, style: style)));
    }

    for (final n in nodes) {
      if (n is dom.Element && _blocks.contains(n.localName)) {
        flush();
        out.addAll(_block(n, style));
      } else {
        run.add(n);
      }
    }
    flush();
    return out;
  }

  List<Widget> _block(dom.Element e, TextStyle style) {
    final t = context.tones;
    switch (e.localName) {
      case 'h1' || 'h2':
        return [
          Padding(
            padding: const EdgeInsets.only(top: 8),
            child: Semantics(header: true, child: _para(e, context.text.titleLarge!)),
          ),
        ];
      case 'h3' || 'h4' || 'h5' || 'h6':
        return [
          Padding(
            padding: const EdgeInsets.only(top: 4),
            child: Semantics(header: true, child: _para(e, context.text.titleMedium!)),
          ),
        ];
      case 'ul' || 'ol':
        final start = int.tryParse(e.attributes['start'] ?? '') ?? 1;
        final items = e.children.where((c) => c.localName == 'li').toList();
        return [
          Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            spacing: 8,
            children: [
              for (final (i, li) in items.indexed)
                Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    SizedBox(
                      width: 28,
                      child: Text(e.localName == 'ol' ? '${start + i}.' : '•', style: style.copyWith(color: t.sub)),
                    ),
                    Expanded(
                      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, spacing: 8, children: _flow(li.nodes, style)),
                    ),
                  ],
                ),
            ],
          ),
        ];
      case 'blockquote':
        return [
          Container(
            padding: const EdgeInsets.only(left: 16),
            decoration: BoxDecoration(
              border: Border(left: BorderSide(color: t.tint, width: 3)),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              spacing: 10,
              children: _flow(e.nodes, style.copyWith(color: t.sub)),
            ),
          ),
        ];
      case 'pre':
        return [CodeBox(e.text)];
      case 'hr':
        return [const Divider()];
      case 'table':
        final rows = e.querySelectorAll('tr');
        return [
          Grid(
            rows: [
              for (final r in rows)
                [
                  for (final c in r.children)
                    Text.rich(
                      TextSpan(
                        children: _trim(_inline(c.nodes, context.text.bodyMedium!)),
                        style: context.text.bodyMedium!.copyWith(fontWeight: c.localName == 'th' ? FontWeight.w600 : null),
                      ),
                    ),
                ],
            ],
          ),
        ];
      case 'img':
        return [LessonImage(e.attributes['src'], alt: e.attributes['alt'])];
      case 'figcaption':
        return [_para(e, context.text.bodySmall!.copyWith(color: t.sub))];
      default:
        return _flow(e.nodes, style);
    }
  }

  Widget _para(dom.Element e, TextStyle style) => Text.rich(TextSpan(children: _trim(_inline(e.nodes, style)), style: style));

  List<TextSpan> _inline(List<dom.Node> nodes, TextStyle style, {GestureRecognizer? tap}) {
    final t = context.tones;
    final out = <TextSpan>[];
    for (final n in nodes) {
      if (n is dom.Text) {
        out.add(TextSpan(text: n.text.replaceAll(RegExp(r'[ \t\n\r]+'), ' '), style: style, recognizer: tap));
      } else if (n is dom.Element && !_hidden.contains(n.localName)) {
        if (n.localName == 'br') {
          out.add(TextSpan(text: '\n', style: style));
          continue;
        }
        var s = style;
        var link = tap;
        switch (n.localName) {
          case 'strong' || 'b' || 'th':
            s = s.copyWith(fontWeight: FontWeight.w600);
          case 'em' || 'i':
            s = s.copyWith(fontStyle: FontStyle.italic);
          case 'u':
            s = s.copyWith(decoration: TextDecoration.underline);
          case 's' || 'del':
            s = s.copyWith(decoration: TextDecoration.lineThrough);
          case 'mark':
            s = s.copyWith(backgroundColor: t.tint.withValues(alpha: .22));
          case 'code' || 'kbd':
            s = s.copyWith(fontFamily: 'monospace', fontSize: (s.fontSize ?? 15) - 1, backgroundColor: t.soft);
          case 'a':
            s = s.copyWith(decoration: TextDecoration.underline, decorationColor: t.tint);
            link = TapGestureRecognizer()..onTap = () => openLink(context, n.attributes['href']);
            _taps.add(link as TapGestureRecognizer);
        }
        out.addAll(_inline(n.nodes, s, tap: link));
        // A block hiding inside a line, like a paragraph in a span, still ends the line.
        if (_blocks.contains(n.localName)) out.add(TextSpan(text: '\n', style: style));
      }
    }
    return out;
  }

  /// No blank space at either end, and nothing at all when there are no words.
  static List<TextSpan> _trim(List<TextSpan> spans) {
    final s = [...spans];
    while (s.isNotEmpty && s.first.text!.trimLeft().isEmpty) {
      s.removeAt(0);
    }
    while (s.isNotEmpty && s.last.text!.trimRight().isEmpty) {
      s.removeLast();
    }
    if (s.isEmpty) return s;
    s.first = TextSpan(text: s.first.text!.trimLeft(), style: s.first.style, recognizer: s.first.recognizer);
    s.last = TextSpan(text: s.last.text!.trimRight(), style: s.last.style, recognizer: s.last.recognizer);
    return s;
  }
}

class CodeBox extends StatelessWidget {
  const CodeBox(this.code, {super.key});
  final String code;

  @override
  Widget build(BuildContext context) => DecoratedBox(
    decoration: BoxDecoration(color: context.tones.soft, borderRadius: BorderRadius.circular(12)),
    child: SingleChildScrollView(
      scrollDirection: Axis.horizontal,
      padding: const EdgeInsets.all(14),
      child: SelectableText(code.trimRight(), style: context.text.bodyMedium!.copyWith(fontFamily: 'monospace', fontSize: 14)),
    ),
  );
}

/// A table that scrolls sideways when the screen is too narrow for it.
class Grid extends StatelessWidget {
  const Grid({required this.rows, super.key});
  final List<List<Widget>> rows;

  @override
  Widget build(BuildContext context) {
    final columns = rows.fold(0, (n, r) => r.length > n ? r.length : n);
    if (columns == 0) return const SizedBox.shrink();
    return LayoutBuilder(
      builder: (context, box) => SingleChildScrollView(
        scrollDirection: Axis.horizontal,
        child: ConstrainedBox(
          constraints: BoxConstraints(minWidth: box.maxWidth),
          child: Table(
            defaultColumnWidth: _Share(box.maxWidth / columns < 110 ? 130 : box.maxWidth / columns),
            border: TableBorder(
              horizontalInside: BorderSide(color: context.tones.line),
              bottom: BorderSide(color: context.tones.line),
            ),
            children: [
              for (final r in rows)
                TableRow(
                  children: [
                    for (var i = 0; i < columns; i++)
                      Padding(padding: const EdgeInsets.fromLTRB(0, 10, 12, 10), child: i < r.length ? r[i] : const SizedBox.shrink()),
                  ],
                ),
            ],
          ),
        ),
      ),
    );
  }
}

typedef _Share = FixedColumnWidth;

class LessonImage extends StatelessWidget {
  const LessonImage(this.src, {this.alt, this.caption, super.key});
  final String? src, alt, caption;

  @override
  Widget build(BuildContext context) {
    final uri = Uri.tryParse(src ?? '');
    final words = [caption, alt].nonNulls.where((s) => s.isNotEmpty).firstOrNull;
    if (uri == null || !const {'https', 'http'}.contains(uri.scheme)) return words == null ? const SizedBox.shrink() : Text(words, style: context.quiet);
    Widget missing(String why) => Container(
      constraints: const BoxConstraints(minHeight: 120),
      alignment: Alignment.center,
      padding: const EdgeInsets.all(16),
      color: context.tones.soft,
      child: Text(why, style: context.quiet, textAlign: TextAlign.center),
    );
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        ClipRRect(
          borderRadius: BorderRadius.circular(12),
          child: Image.network(
            src!,
            semanticLabel: alt ?? caption,
            fit: BoxFit.contain,
            loadingBuilder: (_, child, p) => p == null ? child : missing('Loading the picture'),
            errorBuilder: (_, _, _) => missing(words == null ? 'This picture needs a connection.' : 'Picture: $words'),
          ),
        ),
        if (caption?.isNotEmpty ?? false)
          Padding(
            padding: const EdgeInsets.only(top: 8),
            child: Text(caption!, style: context.quiet),
          ),
      ],
    );
  }
}
