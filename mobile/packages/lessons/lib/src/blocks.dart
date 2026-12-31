import 'package:cs_api/cs_api.dart';
import 'package:cs_design/cs_design.dart';
import 'package:flutter/services.dart';

import 'rich_text.dart';
import 'video.dart';

/// One piece of a lesson. A kind this app doesn't know shows a way to open it on the website.
class LessonBlock extends StatelessWidget {
  const LessonBlock(this.block, {required this.webUrl, this.onPractise, super.key});
  final Block block;
  final String webUrl;

  /// Opens a practice with the tutor. Without it, the part points to the website.
  final void Function(String scenarioId)? onPractise;

  @override
  Widget build(BuildContext context) {
    final c = _Content(block.content);
    try {
      return switch (block.type) {
        'text' => RichHtml(c.text('html')),
        'video' => switch (youtubeId(block.content['youtube_id'])) {
          final id? => LessonVideo(id: id, title: c.text('title')),
          null => const SizedBox.shrink(),
        },
        'image' => LessonImage(c.text('url'), alt: c.text('alt'), caption: c.text('caption')),
        'before_after' => _BeforeAfter(c),
        'callout' => _Note(title: c.text('title'), strong: c.text('variant') == 'warning', children: [_Words(c.text('body'))]),
        'key_takeaway' => _Note(title: c.or('title', 'What to remember'), children: [_Points(c.list('points'))]),
        'learning_objectives' => _Note(title: c.or('title', 'What you will learn'), children: [_Points(c.list('objectives'))]),
        'expert_note' => _Note(
          title: c.or('title', 'From the teacher'),
          children: [_Words(c.or('body', c.text('note'))), if (c.has('author')) _Quiet(c.text('author'))],
        ),
        'steps' => _Titled(c.text('title'), [for (final (i, s) in c.objects('steps').indexed) _Step(i + 1, s.text('title'), s.text('body'))]),
        'checklist' => _Checklist(title: c.or('title', 'Checklist'), items: c.list('items')),
        'comparison_table' => _Titled(c.text('title'), [_Comparison(block.content)]),
        'case_study' => _Titled(c.or('title', 'A real example'), [
          if (c.has('body')) RichHtml(c.text('body')),
          _Labelled('What was going on', c.text('context')),
          _Labelled('What they did', c.text('action')),
          _Labelled('What happened', c.or('result', c.text('outcome'))),
        ]),
        'glossary' => _Titled(c.or('title', 'Words to know'), [for (final t in c.objects('terms')) _Labelled(t.text('term'), t.text('definition'))]),
        'ai_prompt' => _Prompt(c),
        'tool_spotlight' => _Note(
          title: c.or('name', 'A tool to try'),
          children: [_Words(c.text('description')), if (c.has('url')) _Open('Open the website', c.text('url'))],
        ),
        'resource' => _Note(
          title: c.or('file_name', 'A file to keep'),
          children: [_Words(c.text('description')), if (c.has('file_url')) _Open('Open the file', c.text('file_url'))],
        ),
        'practice_exercise' => _Titled(c.or('title', 'Try it yourself'), [
          _Words(c.text('brief')),
          for (final (i, s) in c.list('instructions').indexed) _Step(i + 1, '', s),
          _Points([
            for (final d in c.objects('deliverables')) c.join([d.or('label', d.text('type')), if (d.map['required'] == false) 'if you like']),
          ]),
          _Minutes(c),
        ]),
        'discussion_prompt' => _Note(title: c.or('title', 'Talk about it'), children: [_Words(c.text('prompt')), _Points(c.list('guidance'))]),
        'assignment' => _Titled(c.or('title', 'Assignment'), [
          _Words(c.text('summary')),
          _Points(c.list('deliverables')),
          _Labelled('How it is marked', c.text('assessment')),
          _Minutes(c),
          _Open('Hand it in on the website', webUrl),
        ]),
        'risk_assessment' => _Titled(c.or('title', 'What could go wrong'), [
          for (final r in c.objects('rows')) _Labelled(r.text('hazard'), r.join([if (r.has('risk')) 'Risk: ${r.text('risk')}', r.text('control')], '\n')),
        ]),
        'meeting' => _Note(
          title: c.or('title', 'Live class'),
          children: [const _Words('This lesson has a live class.'), _Open('See it on the website', webUrl)],
        ),
        'tutor_session' => _Note(
          title: c.or('title', 'Practise with your tutor'),
          children: [
            _Words(c.or('intro', 'Go over this out loud with your tutor.')),
            if (onPractise != null && c.has('scenarioId'))
              Padding(
                padding: const EdgeInsets.only(top: 10),
                child: Btn.quiet('Practise now', icon: Icons.mic_none_rounded, onTap: () => onPractise!(c.text('scenarioId'))),
              )
            else
              _Open('Practise on the website', webUrl),
          ],
        ),
        _ => _onWeb(),
      };
    } on Object {
      // Saved in a shape nobody expected. The rest of the lesson still opens.
      return _onWeb();
    }
  }

  Widget _onWeb() => _Note(title: 'This part opens on the website', children: [_Open('Open the lesson', webUrl)]);
}

/// Reads what was typed in the editor, where any field may be missing.
extension type _Content(Map<String, dynamic> map) {
  String text(String k) => switch (map[k]) {
    final String s => s.trim(),
    final num n => '$n',
    _ => '',
  };
  bool has(String k) => text(k).isNotEmpty;
  String or(String k, String other) => has(k) ? text(k) : other;
  List<String> list(String k) => [
    for (final v in map[k] as List? ?? const [])
      if (v is String && v.trim().isNotEmpty) v.trim(),
  ];
  List<_Content> objects(String k) => [
    for (final v in map[k] as List? ?? const [])
      if (v is Map) _Content(v.cast<String, dynamic>()),
  ];
  String join(List<String> parts, [String by = ', ']) => parts.where((p) => p.isNotEmpty).join(by);
}

class _Words extends StatelessWidget {
  const _Words(this.text);
  final String text;
  @override
  Widget build(BuildContext context) => text.isEmpty ? const SizedBox.shrink() : Text(text, style: context.text.bodyLarge);
}

class _Quiet extends StatelessWidget {
  const _Quiet(this.text);
  final String text;
  @override
  Widget build(BuildContext context) => Text(text, style: context.quiet);
}

class _Minutes extends StatelessWidget {
  const _Minutes(this.c);
  final _Content c;
  @override
  Widget build(BuildContext context) => switch (c.map['estimated_minutes']) {
    final num n when n > 0 => _Quiet('About ${n.round()} minutes'),
    _ => const SizedBox.shrink(),
  };
}

List<Widget> _spaced(List<Widget> children, double gap) => [
  for (final (i, c) in children.indexed) ...[if (i > 0) SizedBox(height: gap), c],
];

class _Titled extends StatelessWidget {
  const _Titled(this.title, this.children);
  final String title;
  final List<Widget> children;
  @override
  Widget build(BuildContext context) => Column(
    crossAxisAlignment: CrossAxisAlignment.stretch,
    children: _spaced([if (title.isNotEmpty) Semantics(header: true, child: Text(title, style: context.text.titleMedium)), ...children], 12),
  );
}

/// Set apart from the running text on a pale card.
class _Note extends StatelessWidget {
  const _Note({required this.title, required this.children, this.strong = false});
  final String title;
  final List<Widget> children;
  final bool strong;
  @override
  Widget build(BuildContext context) => Container(
    padding: const EdgeInsets.all(18),
    decoration: BoxDecoration(
      color: context.tones.panel,
      borderRadius: BorderRadius.circular(16),
      border: Border.all(color: strong ? context.tones.no : context.tones.line, width: strong ? 1.5 : 1),
    ),
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: _spaced([if (title.isNotEmpty) Text(title, style: context.text.titleMedium), ...children], 10),
    ),
  );
}

class _Points extends StatelessWidget {
  const _Points(this.items);
  final List<String> items;
  @override
  Widget build(BuildContext context) => Column(
    crossAxisAlignment: CrossAxisAlignment.stretch,
    children: _spaced([
      for (final i in items)
        Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            SizedBox(
              width: 22,
              child: Text('•', style: context.text.bodyLarge!.copyWith(color: context.tones.sub)),
            ),
            Expanded(child: Text(i, style: context.text.bodyLarge)),
          ],
        ),
    ], 8),
  );
}

class _Step extends StatelessWidget {
  const _Step(this.number, this.title, this.body);
  final int number;
  final String title, body;
  @override
  Widget build(BuildContext context) => Row(
    crossAxisAlignment: CrossAxisAlignment.start,
    children: [
      Container(
        width: 30,
        height: 30,
        margin: const EdgeInsets.only(right: 12),
        alignment: Alignment.center,
        decoration: BoxDecoration(color: context.tones.soft, shape: BoxShape.circle),
        child: Text('$number', textScaler: TextScaler.noScaling, style: context.text.labelLarge),
      ),
      Expanded(
        child: Padding(
          padding: const EdgeInsets.only(top: 3),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: _spaced([
              if (title.isNotEmpty) Text(title, style: context.text.titleMedium),
              if (body.isNotEmpty) Text(body, style: context.text.bodyLarge),
            ], 3),
          ),
        ),
      ),
    ],
  );
}

class _Labelled extends StatelessWidget {
  const _Labelled(this.label, this.body);
  final String label, body;
  @override
  Widget build(BuildContext context) => body.isEmpty && label.isEmpty
      ? const SizedBox.shrink()
      : Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: _spaced([
            if (label.isNotEmpty) Text(label, style: context.text.labelLarge!.copyWith(fontWeight: FontWeight.w600)),
            if (body.isNotEmpty) Text(body, style: context.text.bodyLarge),
          ], 2),
        );
}

class _Comparison extends StatelessWidget {
  const _Comparison(this.content);
  final Map<String, dynamic> content;

  @override
  Widget build(BuildContext context) {
    final rows = [
      for (final r in content['rows'] as List? ?? const [])
        if (r is List) r else if (r is Map) [r['label'] ?? '', ...r['values'] as List? ?? const []],
    ];
    final widest = rows.fold(0, (n, r) => r.length > n ? r.length : n);
    var headers = content['headers'] as List? ?? const [];
    // Some tables name the first column, and some leave it out.
    if (headers.length == widest - 1) headers = ['', ...headers];
    Widget cell(Object? v, {bool bold = false}) => switch (v) {
      true => Icon(Icons.check_rounded, size: 20, semanticLabel: 'Yes', color: context.tones.yes),
      false => Icon(Icons.remove_rounded, size: 20, semanticLabel: 'No', color: context.tones.sub),
      _ => Text('${v ?? ''}', style: context.text.bodyMedium!.copyWith(fontWeight: bold ? FontWeight.w600 : null)),
    };
    return Grid(
      rows: [
        if (headers.isNotEmpty) [for (final h in headers) cell(h, bold: true)],
        for (final r in rows) [for (final v in r) Align(alignment: Alignment.centerLeft, child: cell(v))],
      ],
    );
  }
}

class _Checklist extends StatefulWidget {
  const _Checklist({required this.title, required this.items});
  final String title;
  final List<String> items;
  @override
  State<_Checklist> createState() => _ChecklistState();
}

class _ChecklistState extends State<_Checklist> {
  final _on = <int>{};
  @override
  Widget build(BuildContext context) => _Titled(widget.title, [
    Material(
      color: context.tones.panel,
      borderRadius: BorderRadius.circular(16),
      clipBehavior: Clip.antiAlias,
      child: Column(
        children: [
          for (final (i, item) in widget.items.indexed)
            MergeSemantics(
              child: Semantics(
                checked: _on.contains(i),
                child: InkWell(
                  onTap: () => setState(() => _on.contains(i) ? _on.remove(i) : _on.add(i)),
                  child: Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
                    child: Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Icon(
                          _on.contains(i) ? Icons.check_circle_rounded : Icons.circle_outlined,
                          color: _on.contains(i) ? context.tones.yes : context.tones.sub,
                        ),
                        const SizedBox(width: 12),
                        Expanded(child: Text(item, style: context.text.bodyLarge)),
                      ],
                    ),
                  ),
                ),
              ),
            ),
        ],
      ),
    ),
  ]);
}

class _Prompt extends StatelessWidget {
  const _Prompt(this.c);
  final _Content c;
  @override
  Widget build(BuildContext context) => _Note(
    title: c.or('label', 'A prompt to try'),
    children: [
      Text(c.text('prompt'), style: context.text.bodyLarge),
      Row(
        children: [
          Expanded(child: _Quiet(c.has('tool') ? 'For ${c.text('tool')}' : '')),
          Btn.quiet(
            'Copy',
            icon: Icons.copy_rounded,
            onTap: () async {
              await Clipboard.setData(ClipboardData(text: c.text('prompt')));
              if (context.mounted) say(context, 'Copied.');
            },
          ),
        ],
      ),
    ],
  );
}

class _Open extends StatelessWidget {
  const _Open(this.label, this.url);
  final String label, url;
  @override
  Widget build(BuildContext context) => Align(
    alignment: Alignment.centerLeft,
    child: Btn.quiet(label, icon: Icons.open_in_new_rounded, onTap: () => openLink(context, url)),
  );
}

class _BeforeAfter extends StatefulWidget {
  const _BeforeAfter(this.c);
  final _Content c;
  @override
  State<_BeforeAfter> createState() => _BeforeAfterState();
}

class _BeforeAfterState extends State<_BeforeAfter> {
  bool _after = false;
  @override
  Widget build(BuildContext context) => Column(
    crossAxisAlignment: CrossAxisAlignment.start,
    children: [
      Segments(items: const {false: 'Before', true: 'After'}, value: _after, onChanged: (v) => setState(() => _after = v)),
      const SizedBox(height: 10),
      LessonImage(widget.c.text(_after ? 'after_url' : 'before_url'), alt: _after ? 'After' : 'Before', caption: widget.c.text('caption')),
    ],
  );
}
