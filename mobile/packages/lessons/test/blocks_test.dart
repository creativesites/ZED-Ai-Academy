import 'package:cs_api/cs_api.dart';
import 'package:cs_design/cs_design.dart';
import 'package:cs_lessons/cs_lessons.dart';
import 'package:flutter_test/flutter_test.dart';

/// One of each kind, as the website's editor saves them.
const samples = <String, Map<String, dynamic>>{
  'text': {
    'html': '<h2>Start here</h2><p>Write down <strong>every cost</strong>, and see <a href="https://x.test">this list</a>.</p><ul><li>Rent</li><li>Cloth<ol start="3"><li>Blue</li></ol></li></ul><script>bad()</script><table><tr><th>A</th></tr><tr><td>1</td><td>2</td></tr></table>',
  },
  'video': {'youtube_id': 'dQw4w9WgXcQ', 'title': 'Costing one dress'},
  'image': {'url': '', 'alt': 'A stall'},
  'before_after': {'before_url': '', 'after_url': '', 'caption': 'The shelf'},
  'callout': {'variant': 'warning', 'title': 'Careful', 'body': 'Count the box too.'},
  'key_takeaway': {
    'title': '',
    'points': ['Know the floor'],
  },
  'learning_objectives': {
    'objectives': ['Tell fixed from changing'],
  },
  'expert_note': {'title': 'A note', 'note': 'I still write it down.', 'author': 'Mercy Phiri'},
  'steps': {
    'title': 'Do this',
    'steps': [
      {'title': 'List', 'body': 'Everything you buy'},
    ],
  },
  'checklist': {
    'items': ['Rent', 'Cloth'],
  },
  'comparison_table': {
    'headers': ['Cost', 'Fixed'],
    'rows': [
      {
        'label': 'Rent',
        'values': [true],
      },
      ['Cloth', 'No'],
    ],
  },
  'case_study': {'title': 'Grace', 'context': 'A small shop', 'action': 'Raised one price', 'outcome': 'Sold the same'},
  'glossary': {
    'terms': [
      {'term': 'Margin', 'definition': 'What is left'},
    ],
  },
  'ai_prompt': {'tool': 'ChatGPT', 'label': 'Ask for ideas', 'prompt': 'Give me ten names'},
  'tool_spotlight': {'name': 'Canva', 'url': 'https://canva.com', 'description': 'For posters'},
  'resource': {'file_name': 'Price list.xlsx', 'file_url': 'https://x.test/f'},
  'practice_exercise': {
    'title': 'Cost a dress',
    'brief': 'Use your own',
    'instructions': ['Pick one'],
    'deliverables': [
      {'label': 'A photo', 'required': false},
    ],
    'estimated_minutes': 15,
  },
  'discussion_prompt': {
    'prompt': 'What surprised you?',
    'guidance': ['Be kind'],
  },
  'assignment': {
    'title': 'Your price list',
    'summary': 'Ten items',
    'deliverables': ['One page'],
    'assessment': 'Out of 10',
  },
  'risk_assessment': {
    'rows': [
      {'hazard': 'Hot iron', 'risk': 'High', 'control': 'Stand it up'},
    ],
  },
  'meeting': {'title': 'Class 3', 'meeting_id': ''},
  'tutor_session': {'title': 'Say your price', 'scenarioId': 'x'},
};

void main() {
  Widget page(Widget child, {double width = 360, Brightness b = Brightness.light, double scale = 1}) => MaterialApp(
    theme: csTheme(b),
    home: MediaQuery(
      data: MediaQueryData(size: Size(width, 700), textScaler: TextScaler.linear(scale)),
      child: Scaffold(
        body: SingleChildScrollView(
          child: SizedBox(
            width: width,
            child: Padding(padding: const EdgeInsets.all(20), child: child),
          ),
        ),
      ),
    ),
  );
  LessonBlock block(String type, Map<String, dynamic> content) => LessonBlock(
    Block(id: type, type: type, content: content),
    webUrl: 'https://x.test',
  );

  for (final MapEntry(:key, :value) in samples.entries) {
    testWidgets('$key fits a small phone with large text', (t) async {
      await t.binding.setSurfaceSize(const Size(360, 700));
      await t.pumpWidget(page(block(key, value), scale: 1.6));
      await t.pump();
      expect(t.takeException(), isNull);
      expect(find.text('This part opens on the website'), findsNothing);
    });
    testWidgets('$key left empty doesn\'t break the lesson', (t) async {
      await t.pumpWidget(page(block(key, const {})));
      expect(t.takeException(), isNull);
    });
  }

  testWidgets('rich text keeps its order, numbers and emphasis, and drops scripts', (t) async {
    await t.pumpWidget(page(block('text', samples['text']!)));
    final words = t.widgetList<RichText>(find.byType(RichText)).map((r) => r.text.toPlainText()).toList();
    expect(words, containsAllInOrder(['Start here', 'Write down every cost, and see this list.', '•', 'Rent', '•', 'Cloth', '3.', 'Blue', 'A', '1', '2']));
    expect(words.join(), isNot(contains('bad')));
  });

  testWidgets('a new or damaged kind of block points to the website', (t) async {
    await t.pumpWidget(
      page(
        Column(
          children: [
            block('hologram', const {}),
            block('steps', const {'steps': 'oops'}),
          ],
        ),
      ),
    );
    expect(find.text('This part opens on the website'), findsNWidgets(2));
  });

  testWidgets('a checklist can be ticked', (t) async {
    await t.pumpWidget(page(block('checklist', samples['checklist']!)));
    await t.tap(find.text('Cloth'));
    await t.pump();
    expect(find.byIcon(Icons.check_circle_rounded), findsOneWidget);
  });

  test('YouTube addresses of every kind', () {
    for (final s in [
      'dQw4w9WgXcQ',
      'https://youtu.be/dQw4w9WgXcQ?t=3',
      'https://www.youtube.com/watch?list=x&v=dQw4w9WgXcQ',
      'https://youtube.com/shorts/dQw4w9WgXcQ',
    ]) {
      expect(youtubeId(s), 'dQw4w9WgXcQ', reason: s);
    }
    expect(youtubeId('https://vimeo.com/1'), isNull);
    expect(youtubeId(null), isNull);
  });
}
