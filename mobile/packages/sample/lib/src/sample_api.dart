import 'dart:async';
import 'dart:convert';
import 'dart:io';

import 'package:cs_api/cs_api.dart';

import 'content.dart';
import 'sample_rooms.dart';
import 'sample_studio.dart';
import 'sample_timetable.dart';
import 'sample_tutor.dart';
import 'sample_work.dart';

typedef Json = Map<String, dynamic>;

Never refuse(int status, String code, String message) => throw ApiRefused(status, code, message);

/// Opens signed in. After signing out, any email and any code work.
class SampleAuth implements Auth {
  SampleAuth(this.userId) : _me = userId!;
  final String _me;
  final _changes = StreamController<String?>.broadcast();
  @override
  String? userId;
  @override
  Stream<String?> get changes => _changes.stream;
  @override
  Future<void> start() async {}
  @override
  Future<String?> token({bool fresh = false}) async => userId == null ? null : 'sample';
  @override
  Future<void> sendCode(String email) async {}
  @override
  Future<void> enterCode(String code) async => _changes.add(userId = _me);
  @override
  Future<void> signOut() async => _changes.add(userId = null);
}

/// Answers like the server does, from memory. It starts afresh each time the app does.
class SampleApi extends Api {
  SampleApi({required this.teaching, required super.auth, DateTime Function()? clock})
    : now = clock ?? DateTime.now,
      super(base: Uri.parse('http://sample.invalid')) {
    if (teaching) _payments.add(_payment('grace', 'whatsapp', 'mtn', '096 000 0000', 'SAMPLE-1431', now().subtract(const Duration(minutes: 20))));
  }

  /// The academy app. The student app sees the same academy as one of its students.
  final bool teaching;
  final DateTime Function() now;
  late final timetable = SampleTimetable(this);
  late final desk = SampleDesk(this);
  late final _talk = SampleRooms(this);
  late final _tutor = SampleTutor(now);
  final _studio = SampleStudio();

  final _has = <String, Set<String>>{
    'chipo': {'pricing'},
    'kelvin': {'pricing', 'whatsapp'},
    'natasha': {'pricing'},
  };
  final _done = <String>{}, _passed = <String, int>{}, _tries = <String, int>{};
  final _payments = <Json>[], notices = <Json>[];
  List<Object?> _accounts = accounts;

  String get me => teaching ? owner : student;
  static Json person(String id) => {'id': id, 'name': people[id]!.$1, 'email': '$id@example.com', 'avatarUrl': null};
  String at(DateTime t) => t.toUtc().toIso8601String();

  @override
  Future<Json> send(String method, String path, {Map<String, String>? query, Json? body, String? key}) async {
    // Long enough to feel like a phone, so waiting looks the way it will.
    await Future<void>.delayed(const Duration(milliseconds: 150));
    final answer = _answer(method, [for (final p in path.split('/').skip(1)) Uri.decodeComponent(p)], query ?? const {}, body ?? const {});
    return jsonDecode(jsonEncode(answer)) as Json;
  }

  @override
  Future<void> upload(Upload to, File from, {void Function(double)? onProgress}) => desk.keep(to, from, onProgress);
  @override
  Future<void> download(FileRef file, File to, {void Function(double)? onProgress}) => desk.give(file, to);

  Json _answer(String method, List<String> path, Map<String, String> query, Json body) {
    _confirmLate();
    const ok = {'ok': true};
    switch ((method, path)) {
      case ('GET', ['config']):
        return {'minVersion': '0.1.0', 'selling': true, 'gateway': false, 'liveClass': true};
      case ('GET', ['me']):
        return {
          ...person(me),
          'memberships': [
            {'academy': academy, 'role': people[me]!.$2},
          ],
        };
      case ('GET', ['notices']):
        return {'notices': notices.reversed.toList()};
      case ('POST', ['notices', 'read']):
        for (final n in notices) {
          n['read'] = true;
        }
        return ok;
      case ('GET', ['courses']):
        return {
          'courses': [
            for (final c in courses)
              if (_access(c) != 'none') _card(c),
          ],
        };
      case ('GET', ['catalogue']):
        final q = (query['q'] ?? '').toLowerCase();
        return {
          'courses': [
            for (final c in courses)
              if (!c.draft && _access(c) == 'none' && '${c.title} ${c.description}'.toLowerCase().contains(q)) _card(c),
          ],
        };
      case ('GET', ['courses', final id]):
        return _detail(_course(id));
      case ('GET', ['courses', final id, 'bundle']):
        final c = _course(id);
        return {
          'detail': _detail(c),
          'lessons': [
            for (final l in c.lessons)
              if (!_locked(c, l)) _lesson(c, l),
          ],
        };
      case ('POST', ['courses', final id, 'start']):
        _has[me]!.add(id);
        return _detail(_course(id));
      case ('GET', ['courses', final id, 'payment']):
        return {'price': _price(_course(id)), 'accounts': _accounts, 'payment': _paymentFor(id)};
      case ('POST', ['courses', final id, 'payment']):
        final p = _payment(me, id, body['method'] as String, body['phone'] as String?, body['reference'] as String?, now());
        _payments
          ..removeWhere((x) => x['by'] == me && x['courseId'] == id)
          ..add(p);
        return p;
      case ('POST', ['courses', _, 'certificate']):
        refuse(409, 'sample', 'Certificates open on the website, so this sample version can’t show one.');
      case ('GET', ['lessons', final id]):
        final (c, l) = _find(id);
        if (_locked(c, l)) refuse(403, 'locked', 'Get the course to open this lesson.');
        return _lesson(c, l);
      case ('POST', ['lessons', final id, 'done']):
        _done.add(id);
        return ok;
      case ('POST', ['quizzes', final id, 'attempts']):
        return _mark(_find(id).$2, body['answers'] as Json);
      case ('GET', ['timetable']):
        return {
          'classes': [
            for (final c in timetable.classes)
              if (!c.over) c.time,
          ],
          'recaps': [
            for (final c in timetable.classes)
              if (c.done) c.time,
          ],
        };

      case ('GET', ['academies', _, 'today']):
        final today = now();
        return {
          'payments': [
            for (final p in _payments)
              if (p['status'] == 'waiting') {'payment': p, 'person': person(p['by'] as String), 'courseTitle': _course(p['courseId'] as String).title},
          ],
          'classes': [
            for (final c in timetable.classes)
              if (!c.over && (c.touched || c.startsAt.day == today.toLocal().day || c.id == 'workshop')) c.time,
          ],
          'toFinish': [
            for (final c in timetable.classes)
              if (c.over && !c.done) c.time,
          ],
          'toMark': desk.toMark,
        };
      case ('POST', ['payments', final id, 'decision']):
        final p = _payments.firstWhere((p) => p['id'] == id);
        final by = _has.putIfAbsent(p['by'] as String, () => {}), course = p['courseId'] as String;
        p['status'] = const {'confirm': 'confirmed', 'notFound': 'notFound', 'reopen': 'waiting'}[body['decision']];
        p['note'] = body['note'];
        body['decision'] == 'confirm' ? by.add(course) : by.remove(course);
        return p;
      case ('GET', ['academies', _, 'courses']):
        return {
          'courses': _studio.listed([
            for (final c in courses)
              {
                'id': c.id,
                'title': c.title,
                'status': c.draft ? 'draft' : 'published',
                'price': _price(c),
                'lessonCount': c.lessons.length,
                'studentCount': _has.values.where((x) => x.contains(c.id)).length,
                'waitingCount': _payments.where((p) => p['courseId'] == c.id && p['status'] == 'waiting').length,
              },
          ]),
        };
      case ('GET', ['academies', _, 'people']):
        final q = (query['q'] ?? '').toLowerCase(), skip = int.tryParse(query['skip'] ?? '') ?? 0;
        final found = [
          for (final id in people.keys)
            if ('${people[id]!.$1} $id@example.com'.toLowerCase().contains(q)) _row(id),
        ];
        return {'people': found.skip(skip).take(50).toList(), 'total': found.length};
      case ('GET', ['academies', _, 'people', final id]):
        return _personDetail(id);
      case ('POST', ['academies', _, 'enrolments']):
        final id = body['personId'] as String;
        _has.putIfAbsent(id, () => {}).add(body['courseId'] as String);
        return _personDetail(id);
      case ('GET', ['academies', _, 'payment-accounts']):
        return {'accounts': _accounts};
      case ('PUT', ['academies', _, 'payment-accounts']):
        return {'accounts': _accounts = body['accounts'] as List<Object?>};

      case (_, ['classes', final key, final what]) when what != 'off':
        timetable.coming(28);
        final c = timetable.find(key) ?? refuse(404, 'not_found', 'That couldn’t be found.');
        return c.answer(what, body);
    }
    return desk.answer(method, path, body) ??
        _tutor.answer(method, path, body) ??
        _studio.answer(method, path, body) ??
        _talk.answer(method, path, body) ??
        timetable.answer(method, path, body) ??
        refuse(404, 'not_found', 'This isn’t in the sample version.');
  }

  // ---- courses ----

  SampleCourse _course(String id) => courses.where((c) => c.id == id).firstOrNull ?? refuse(404, 'not_found', 'That couldn’t be found.');
  (SampleCourse, SampleLesson) _find(String lessonId) {
    for (final c in courses) {
      for (final l in c.lessons) {
        if (l.id == lessonId) return (c, l);
      }
    }
    refuse(404, 'not_found', 'That couldn’t be found.');
  }

  Json? _price(SampleCourse c) => c.price == null ? null : {'amount': c.price, 'currency': 'ZMW'};
  Json? _paymentFor(String courseId) => _payments.where((p) => p['by'] == me && p['courseId'] == courseId).firstOrNull;
  String _access(SampleCourse c) => _has[me]?.contains(c.id) ?? false
      ? 'open'
      : _paymentFor(c.id)?['status'] == 'waiting'
      ? 'waiting'
      : 'none';
  bool _locked(SampleCourse c, SampleLesson l) => _access(c) != 'open' && l != c.lessons.first;

  Json _card(SampleCourse c) {
    final next = c.lessons.where((l) => !_done.contains(l.id)).firstOrNull;
    return {
      'id': c.id,
      'slug': c.id,
      'title': c.title,
      'description': c.description,
      'coverUrl': null,
      'level': c.level,
      'academy': academy,
      'price': _price(c),
      'access': _access(c),
      'lessonCount': c.lessons.length,
      'doneCount': c.lessons.where((l) => _done.contains(l.id)).length,
      'next': next == null ? null : {'id': next.id, 'title': next.title},
      'certificateId': null,
    };
  }

  Json _detail(SampleCourse c) => {
    'course': _card(c),
    'chapters': [
      for (final (i, chapter) in c.chapters.entries.indexed)
        {
          'id': '${c.id}-$i',
          'title': chapter.key,
          'lessons': [
            for (final l in chapter.value) {'id': l.id, 'title': l.title, 'done': _done.contains(l.id), 'locked': _locked(c, l)},
          ],
        },
    ],
    'payment': _paymentFor(c.id),
  };

  static const _mostTries = 3;
  Json _lesson(SampleCourse c, SampleLesson l) => {
    'id': l.id,
    'courseId': c.id,
    'title': l.title,
    'done': _done.contains(l.id),
    'needsTutor': false,
    'blocks': [
      for (final (i, b) in l.blocks.indexed) {'id': '${l.id}-$i', 'type': b.$1, 'content': b.$2},
    ],
    'quiz': l.quiz.isEmpty
        ? null
        : {
            'id': l.id,
            'title': 'Check yourself',
            'passMark': 70,
            'attemptsLeft': _mostTries - (_tries[l.id] ?? 0),
            'passed': (_passed[l.id] ?? 0) >= 70,
            'bestScore': _passed[l.id],
            'questions': [
              for (final (i, q) in l.quiz.indexed) {'id': '${l.id}-q$i', 'text': q.text, 'options': q.options, 'several': q.right.length > 1},
            ],
          },
  };

  Json _mark(SampleLesson l, Json answers) {
    if ((_tries[l.id] ?? 0) >= _mostTries) refuse(409, 'no_attempts', 'You’ve used all your tries.');
    bool right(int i) {
      final said = {...(answers['${l.id}-q$i'] as List? ?? const []).cast<int>()}, want = l.quiz[i].right;
      return said.length == want.length && said.containsAll(want);
    }

    final score = ([for (var i = 0; i < l.quiz.length; i++) right(i)].where((r) => r).length * 100 / l.quiz.length).round();
    _tries.update(l.id, (n) => n + 1, ifAbsent: () => 1);
    _passed.update(l.id, (best) => best > score ? best : score, ifAbsent: () => score);
    if (score >= 70) _done.add(l.id);
    return {
      'score': score,
      'passed': score >= 70,
      'attemptsLeft': _mostTries - _tries[l.id]!,
      'lessonDone': _done.contains(l.id),
      'answers': [
        for (final (i, q) in l.quiz.indexed) {'questionId': '${l.id}-q$i', 'right': q.right, 'why': q.why},
      ],
    };
  }

  // ---- money and people ----

  Json _payment(String by, String course, String method, String? phone, String? reference, DateTime sent) => {
    'id': '$by-$course',
    'by': by,
    'courseId': course,
    'amount': _course(course).price,
    'currency': 'ZMW',
    'method': method,
    'phone': phone,
    'reference': reference,
    'status': 'waiting',
    'note': null,
    'sentAt': at(sent),
  };

  /// In the student app, nobody is there to confirm a payment. So it is confirmed after a short wait.
  void _confirmLate() {
    if (teaching) return;
    for (final p in _payments) {
      if (p['status'] != 'waiting' || now().difference(DateTime.parse(p['sentAt'] as String)).inSeconds < 20) continue;
      p['status'] = 'confirmed';
      final course = _course(p['courseId'] as String);
      _has[me]!.add(course.id);
      notify('payment_confirmed', 'Payment confirmed', '${course.title} is open.', courseId: course.id);
    }
  }

  void notify(String type, String title, String body, {String? courseId, String? classKey, String? homeworkId}) => notices.add({
    'id': 'n${notices.length}',
    'type': type,
    'title': title,
    'body': body,
    'courseId': courseId,
    'read': false,
    'at': at(now()),
    'classKey': classKey,
    'homeworkId': homeworkId,
    'roomId': null,
  });

  Json _row(String id) => {'person': person(id), 'role': people[id]!.$2, 'courseCount': _has[id]?.length ?? 0};
  Json _personDetail(String id) => {
    'row': _row(id),
    'courses': [
      for (final c in courses)
        if (_has[id]?.contains(c.id) ?? false)
          {'id': c.id, 'title': c.title, 'access': 'open', 'lessonCount': c.lessons.length, 'doneCount': id == 'kelvin' ? 1 : 0},
    ],
    'attendance': timetable.attendance(id),
  };
}
