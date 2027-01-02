import 'dart:convert';

import 'package:cs_api/cs_api.dart';
import 'package:cs_data/cs_data.dart';
import 'package:drift/native.dart';
import 'package:flutter_test/flutter_test.dart';

/// Behaves like the server: remembers write keys, and can lose the answer on the way back.
class FakeApi extends ApiMethods implements Api {
  bool online = true, loseAnswers = false;
  int? failWith;
  final done = <String>{};
  final keys = <String, Map<String, dynamic>>{};
  final log = <String>[];
  int attempts = 0;

  static const academy = {'id': 'a', 'slug': 'a', 'name': 'A', 'logoUrl': null, 'tint': null};
  Map<String, dynamic> card() => {
    'id': 'c', 'slug': 'c', 'title': 'C', 'description': null, 'coverUrl': null, 'level': null, 'academy': academy, 'price': null, 'access': 'open', //
    'lessonCount': 3, 'doneCount': done.length,
    'next': [
      for (final l in ['l1', 'l2', 'l3'])
        if (!done.contains(l)) {'id': l, 'title': l},
    ].firstOrNull,
    'certificateId': null,
  };
  Map<String, dynamic> detail() => {
    'course': card(), 'payment': null, //
    'chapters': [
      {
        'id': 'ch',
        'title': 'One',
        'lessons': [
          for (final l in ['l1', 'l2', 'l3']) {'id': l, 'title': l, 'done': done.contains(l), 'locked': false},
        ],
      },
    ],
  };
  Map<String, dynamic> lesson(String id) => {
    'id': id, 'courseId': 'c', 'title': id, 'done': done.contains(id), 'needsTutor': false, 'blocks': <Object>[], //
    'quiz': id == 'l3'
        ? {
            'id': 'q',
            'title': 'Q',
            'passMark': 70,
            'attemptsLeft': 3,
            'passed': false,
            'bestScore': null,
            'questions': [
              {
                'id': 'q1',
                'text': '?',
                'options': ['a', 'b'],
                'several': false,
              },
            ],
          }
        : null,
  };

  @override
  Future<Map<String, dynamic>> send(String method, String path, {Map<String, String>? query, Map<String, dynamic>? body, String? key}) async {
    if (!online) throw const ApiOffline();
    if (failWith case final s?) throw ApiRefused(s, 'x', 'x');
    log.add('$method $path');
    if (method == 'POST') {
      final answer = keys[key!] ??= () {
        if (path.startsWith('/lessons/')) {
          done.add(path.split('/')[2]);
          return {'ok': true};
        }
        attempts++;
        done.add('l3');
        return {'score': 100, 'passed': true, 'attemptsLeft': null, 'lessonDone': true, 'answers': <Object>[]};
      }();
      if (loseAnswers) throw const ApiOffline();
      return answer;
    }
    final json = switch (path) {
      '/courses' => {
        'courses': [card()],
      },
      '/courses/c' => detail(),
      '/courses/c/bundle' => {
        'detail': detail(),
        'lessons': [
          for (final l in ['l1', 'l2', 'l3']) lesson(l),
        ],
      },
      _ => lesson(path.split('/').last),
    };
    return jsonDecode(jsonEncode(json)) as Map<String, dynamic>;
  }

  @override
  dynamic noSuchMethod(Invocation i) => super.noSuchMethod(i);
}

void main() {
  late Store store;
  late FakeApi api;
  late Library lib;
  setUp(() async {
    store = Store(NativeDatabase.memory());
    api = FakeApi();
    lib = Library(api: api, store: store, userId: 'u');
    await lib.refresh(Docs.myCourses);
    await lib.download('c');
  });
  tearDown(() => store.close());
  Future<int> doneOnShelf() async => (await lib.read(Docs.myCourses))!.courses.single.doneCount;

  test('a lesson finished with no connection counts at once, survives a refresh, and is sent later', () async {
    api.online = false;
    await lib.finishLesson(courseId: 'c', lessonId: 'l1');
    await lib.send();
    expect(await doneOnShelf(), 1);
    expect((await lib.read(Docs.course('c')))!.course.next!.id, 'l2');
    expect((await lib.read(Docs.lesson('l1')))!.done, true);

    // The connection is back, but nothing has been sent yet.
    api.online = true;
    for (final doc in [Docs.course('c'), Docs.myCourses, Docs.lesson('l1')]) {
      await lib.refresh(doc);
    }
    expect(await doneOnShelf(), 1);
    expect((await lib.read(Docs.course('c')))!.chapters.single.lessons.first.done, true);
    expect((await lib.read(Docs.lesson('l1')))!.done, true);

    await lib.send();
    expect(api.done, {'l1'});
    expect(await store.waiting('u'), isEmpty);
    expect(await doneOnShelf(), 1);
  });

  test('a lost answer is sent again and counted once', () async {
    api.loseAnswers = true;
    final lesson = (await lib.read(Docs.lesson('l3')))!;
    expect(
      await lib.answerQuiz(lesson, {
        'q1': [0],
      }),
      isNull,
    );
    expect(await lib.watchQuizWaiting('q').first, true);
    api.loseAnswers = false;
    await lib.send();
    expect(api.attempts, 1);
    expect((await lib.watchResult('q').first)!.score, 100);
    expect((await lib.read(Docs.lesson('l3')))!.quiz!.passed, true);
    expect(await doneOnShelf(), 1);
  });

  test('things go in the order they were done', () async {
    api.online = false;
    await lib.finishLesson(courseId: 'c', lessonId: 'l1');
    await lib.finishLesson(courseId: 'c', lessonId: 'l2');
    expect(
      await lib.answerQuiz((await lib.read(Docs.lesson('l3')))!, {
        'q1': [0],
      }),
      isNull,
    );
    await lib.send();
    api.online = true;
    api.log.clear();
    await lib.send();
    expect(api.log.where((l) => l.startsWith('POST')), ['POST /lessons/l1/done', 'POST /lessons/l2/done', 'POST /quizzes/q/attempts']);
    expect(await doneOnShelf(), 3);
  });

  test('a server in trouble keeps the work; a clear no lets it go and shows what is true', () async {
    api.failWith = 503;
    await lib.finishLesson(courseId: 'c', lessonId: 'l1');
    await lib.send();
    expect(await store.waiting('u'), hasLength(1));
    api.failWith = 403;
    await lib.send();
    expect(await store.waiting('u'), isEmpty);
    api.failWith = null;
    await lib.refresh(Docs.course('c'));
    expect((await lib.read(Docs.course('c')))!.course.doneCount, 0);
  });

  test('removing a download frees its lessons; signing out leaves nothing', () async {
    expect(await lib.downloads.first, {'c'});
    await lib.removeDownload('c');
    expect(await lib.downloads.first, isEmpty);
    expect(await lib.read(Docs.lesson('l1')), isNull);
    expect(await lib.read(Docs.course('c')), isNotNull);

    final other = Library(api: api, store: store, userId: 'other');
    expect(await other.read(Docs.myCourses), isNull);
    await other.refresh(Docs.myCourses);
    await store.forget('u');
    expect(await lib.read(Docs.myCourses), isNull);
    expect(await other.read(Docs.myCourses), isNotNull);
  });
}
