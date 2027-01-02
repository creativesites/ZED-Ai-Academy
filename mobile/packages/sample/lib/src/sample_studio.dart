import 'content.dart';
import 'sample_api.dart';

/// Making courses, kept in memory. Lessons start as the sample courses have them.
class SampleStudio {
  final _courses = <String, Json>{};
  final _lessons = <String, Json>{};
  var _count = 0;

  String _new(String of) => 'sample-$of-${++_count}';

  static const _editable = {'text', 'video', 'key_takeaway', 'checklist', 'steps', 'callout', 'tutor_session'};

  /// The sample lessons only use headings, paragraphs, lists, bold and italic.
  static String _plain(String html) => html
      .replaceAll('<h2>', '# ')
      .replaceAll('<h3>', '## ')
      .replaceAll('<li>', '- ')
      .replaceAll('</li>', '\n')
      .replaceAll(RegExp('</?strong>'), '**')
      .replaceAll(RegExp('</?em>'), '*')
      .replaceAll(RegExp('</(h2|h3|p)>'), '\n\n')
      .replaceAll('</ul>', '\n')
      .replaceAll(RegExp('<[^>]+>'), '')
      .replaceAll(RegExp(r'\n{3,}'), '\n\n')
      .trim();

  Json _course(String id) => _courses.putIfAbsent(id, () {
    final c = courses.where((c) => c.id == id).firstOrNull ?? refuse(404, 'not_found', 'That couldn’t be found.');
    var n = 0;
    return {
      'id': c.id,
      'title': c.title,
      'description': c.description,
      'status': c.draft ? 'draft' : 'published',
      'price': c.price == null ? null : {'amount': c.price, 'currency': 'ZMW'},
      'priceLocked': false,
      'chapters': [
        for (final MapEntry(key: title, value: lessons) in c.chapters.entries)
          {
            'id': '${c.id}-${n++}',
            'title': title,
            'lessons': [
              for (final l in lessons) {'id': l.id, 'title': l.title, 'parts': l.blocks.length + (l.quiz.isEmpty ? 0 : 1)},
            ],
          },
      ],
      'practices': [
        if (id == 'pricing') {'id': 'sample-scenario', 'title': 'Say your price'},
      ],
    };
  });

  Json _lesson(String id) => _lessons.putIfAbsent(id, () {
    for (final c in courses) {
      for (final l in c.lessons.where((l) => l.id == id)) {
        return {
          'id': id,
          'courseId': c.id,
          'title': l.title,
          'preview': false,
          'blocks': [
            for (final (i, (type, content)) in l.blocks.indexed)
              {
                'id': '$id-b$i',
                'type': type,
                'editable': _editable.contains(type),
                'content': type == 'text' ? {'text': _plain(content['html'] as String)} : content,
              },
          ],
          'quiz': l.quiz.isEmpty
              ? null
              : {
                  'passMark': 70,
                  'questions': [
                    for (final (i, q) in l.quiz.indexed) {'id': '$id-q$i', 'text': q.text, 'options': q.options, 'right': q.right, 'why': q.why},
                  ],
                },
          'rev': '0',
        };
      }
    }
    // A lesson made here.
    for (final c in _courses.values) {
      for (final ch in c['chapters'] as List) {
        for (final l in (ch as Map)['lessons'] as List) {
          if ((l as Map)['id'] == id) {
            return {'id': id, 'courseId': c['id'], 'title': l['title'], 'preview': false, 'blocks': <Object?>[], 'quiz': null, 'rev': '0'};
          }
        }
      }
    }
    refuse(404, 'not_found', 'That couldn’t be found.');
  });

  /// The academy's list of courses, with what has been made or changed here.
  List<Json> listed(List<Json> seeded) {
    Json row(Json c, Json? was) => {
      'id': c['id'],
      'title': c['title'],
      'status': c['status'],
      'price': c['price'],
      'lessonCount': (c['chapters'] as List).fold<int>(0, (n, ch) => n + ((ch as Map)['lessons'] as List).length),
      'studentCount': was?['studentCount'] ?? 0,
      'waitingCount': was?['waitingCount'] ?? 0,
    };
    return [
      for (final s in seeded)
        if (_courses[s['id']] case final Json c) row(c, s) else s,
      for (final c in _courses.values)
        if (!seeded.any((s) => s['id'] == c['id'])) row(c, null),
    ];
  }

  /// Null when the path isn't the studio's.
  Json? answer(String method, List<String> path, Json body) {
    switch ((method, path)) {
      case ('POST', ['academies', _, 'courses']):
        final id = _new('course');
        return _courses[id] = {
          'id': id,
          'title': body['title'],
          'description': null,
          'status': 'draft',
          'price': null,
          'priceLocked': false,
          'chapters': [
            {'id': _new('chapter'), 'title': 'Chapter 1', 'lessons': <Object?>[]},
          ],
          'practices': <Object?>[],
        };
      case ('GET', ['studio', 'courses', final id]):
        return _course(id);
      case ('PUT', ['studio', 'courses', final id]):
        final amount = body['amount'] as num?;
        return _course(id)
          ..['title'] = body['title']
          ..['description'] = body['description']
          ..['price'] = amount == null || amount == 0 ? null : {'amount': amount, 'currency': 'ZMW'};
      case ('PUT', ['studio', 'courses', final id, 'outline']):
        final course = _course(id);
        final parts = {
          for (final ch in course['chapters'] as List)
            for (final l in (ch as Map)['lessons'] as List) (l as Map)['id']: l['parts'],
        };
        course['chapters'] = [
          for (final ch in body['chapters'] as List)
            {
              'id': (ch as Map)['id'] ?? _new('chapter'),
              'title': ch['title'],
              'lessons': [
                for (final l in ch['lessons'] as List) {'id': (l as Map)['id'] ?? _new('lesson'), 'title': l['title'], 'parts': parts[l['id']] ?? 0},
              ],
            },
        ];
        return course;
      case ('PUT', ['studio', 'courses', final id, 'status']):
        final course = _course(id);
        if (body['published'] == true) {
          final lessons = [for (final ch in course['chapters'] as List) ...(ch as Map)['lessons'] as List];
          if (lessons.isEmpty) refuse(400, 'bad_request', 'Add at least one lesson before publishing.');
          if (lessons.any((l) => (l as Map)['parts'] == 0)) refuse(400, 'bad_request', 'One of the lessons has nothing in it yet.');
        }
        return course..['status'] = body['published'] == true ? 'published' : 'draft';
      case ('POST', ['studio', 'courses', final id, 'practices']):
        final course = _course(id);
        course['practices'] = [
          ...course['practices'] as List,
          {'id': _new('session'), 'title': body['title']},
        ];
        return course;
      case ('GET', ['studio', 'lessons', final id]):
        return _lesson(id);
      case ('PUT', ['studio', 'lessons', final id]):
        final lesson = _lesson(id);
        if (lesson['rev'] != body['rev']) refuse(409, 'changed', 'This lesson was changed somewhere else. Go back, open it again and make your change.');
        final old = {for (final b in lesson['blocks'] as List) (b as Map)['id']: b};
        final blocks = [
          for (final b in body['blocks'] as List)
            {
              'id': (b as Map)['id'] ?? _new('part'),
              'type': b['type'],
              'editable': old[b['id']]?['editable'] ?? true,
              'content': b['content'] ?? old[b['id']]?['content'] ?? const <String, Object?>{},
            },
        ];
        final quiz = body['quiz'] as Map?;
        lesson
          ..['title'] = body['title']
          ..['preview'] = body['preview']
          ..['blocks'] = blocks
          ..['quiz'] = quiz == null
              ? null
              : {
                  'passMark': quiz['passMark'],
                  'questions': [
                    for (final q in quiz['questions'] as List) {...(q as Map).cast<String, Object?>(), 'id': q['id'] ?? _new('question')},
                  ],
                }
          ..['rev'] = _new('rev');
        for (final ch in _course(lesson['courseId'] as String)['chapters'] as List) {
          for (final l in (ch as Map)['lessons'] as List) {
            if ((l as Map)['id'] == id) {
              l['title'] = body['title'];
              l['parts'] = blocks.length + (quiz == null ? 0 : 1);
            }
          }
        }
        return lesson;
      default:
        return null;
    }
  }
}
