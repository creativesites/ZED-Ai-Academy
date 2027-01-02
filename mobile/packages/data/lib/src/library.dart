import 'dart:async';
import 'dart:convert';

import 'package:cs_api/cs_api.dart';
import 'package:drift/drift.dart' show Value;
import 'package:uuid/uuid.dart';

import 'docs.dart';
import 'files.dart';
import 'messages.dart';
import 'store.dart';

/// Everything one signed-in person sees and does. Screens read saved copies; [refresh] updates them.
/// Finished lessons and quiz answers are saved first and sent when there is a connection.
class Library {
  Library({required this.api, required this.store, required this.userId});
  final Api api;
  final Store store;
  final String userId;

  /// Files on this device.
  late final files = Files(api, userId);
  static const _uuid = Uuid();
  static const _download = 'download:', _result = 'result:';

  Stream<T?> watch<T>(Doc<T> doc) => store.watchDoc(userId, doc.key).map((j) => j == null ? null : doc.parse(j));
  Future<T?> read<T>(Doc<T> doc) async {
    final j = await store.readDoc(userId, doc.key);
    return j == null ? null : doc.parse(j);
  }

  Future<T> refresh<T>(Doc<T> doc) async {
    final json = await _withWaiting(doc.key, await doc.fetch(api));
    await store.writeDoc(userId, doc.key, json);
    return doc.parse(json);
  }

  Future<void> save<T>(Doc<T> doc, Map<String, dynamic> json) => store.writeDoc(userId, doc.key, json);

  // ---- Finishing lessons ----

  /// Lessons finished here that the server hasn't heard about yet.
  Stream<int> get waiting => store.watchWaiting(userId).map((w) => w.length);

  /// Shows at once and works with no connection.
  Future<void> finishLesson({required String courseId, required String lessonId}) async {
    final already = (await read(Docs.lesson(lessonId)))?.done ?? false;
    if (already) return;
    await store.transaction(() async {
      await store.queue(OutboxCompanion.insert(userId: userId, kind: 'lesson', target: lessonId, courseId: courseId, key: _uuid.v4()));
      await _markDone(courseId, lessonId);
    });
    unawaited(send());
  }

  Future<void> _markDone(String courseId, String lessonId) async {
    final lesson = await store.readDoc(userId, 'lesson:$lessonId');
    if (lesson != null) await store.writeDoc(userId, 'lesson:$lessonId', {...lesson, 'done': true});
    final course = await store.readDoc(userId, 'course:$courseId');
    if (course != null) {
      final marked = _courseWith(course, {lessonId});
      await store.writeDoc(userId, 'course:$courseId', marked);
      final list = await store.readDoc(userId, 'courses');
      if (list != null) {
        await store.writeDoc(userId, 'courses', {
          'courses': [for (final c in list['courses'] as List) (c as Map)['id'] == courseId ? marked['course'] : c],
        });
      }
    }
  }

  static Map<String, dynamic> _courseWith(Map<String, dynamic> json, Set<String> done) {
    if (done.isEmpty) return json;
    final d = CourseDetail.fromJson(json);
    final chapters = [
      for (final ch in d.chapters)
        Chapter(
          id: ch.id,
          title: ch.title,
          lessons: [for (final l in ch.lessons) LessonRow(id: l.id, title: l.title, locked: l.locked, done: l.done || done.contains(l.id))],
        ),
    ];
    final all = [for (final ch in chapters) ...ch.lessons];
    final next = all.where((l) => !l.done && !l.locked).firstOrNull;
    return {
      ...json,
      'chapters': [for (final ch in chapters) ch.toJson()],
      'course': {
        ...json['course'] as Map<String, dynamic>,
        'doneCount': all.where((l) => l.done).length,
        'next': next == null ? null : LessonRef(id: next.id, title: next.title).toJson(),
      },
    };
  }

  /// Puts what is still waiting on top of a fresh answer, so a refresh never undoes someone's work.
  Future<Map<String, dynamic>> _withWaiting(String key, Map<String, dynamic> json) async {
    final rows = (await store.waiting(userId)).where((w) => w.kind == 'lesson').toList();
    if (rows.isEmpty) return json;
    if (key.startsWith('course:')) {
      return _courseWith(json, {
        for (final w in rows)
          if (key == 'course:${w.courseId}') w.target,
      });
    }
    if (key.startsWith('lesson:') && rows.any((w) => key == 'lesson:${w.target}')) return {...json, 'done': true};
    if (key == 'courses') {
      final courses = <Object?>[];
      for (final c in json['courses'] as List) {
        final id = (c as Map)['id'];
        final detail = rows.any((w) => w.courseId == id) ? await store.readDoc(userId, 'course:$id') : null;
        courses.add(detail?['course'] ?? c);
      }
      return {'courses': courses};
    }
    return json;
  }

  // ---- Quizzes ----

  /// Null when there was no connection: the answers are saved, and marked once they are sent.
  Future<QuizResult?> answerQuiz(Lesson lesson, Map<String, List<int>> answers) async {
    final key = _uuid.v4();
    final quiz = lesson.quiz!;
    final body = QuizAttempt(answers: answers);
    try {
      // Anything finished earlier goes first.
      await send();
      final result = await api.answerQuiz(quiz.id, body, key: key);
      await _marked(lesson.courseId, lesson.id, quiz.id, result);
      return result;
    } on Exception catch (e) {
      if (!_later(e)) rethrow;
      await store.queue(
        OutboxCompanion.insert(
          userId: userId,
          kind: 'quiz',
          target: quiz.id,
          courseId: lesson.courseId,
          key: key,
        ).copyWith(body: Value(jsonEncode({...body.toJson(), 'lessonId': lesson.id}))),
      );
      return null;
    }
  }

  Stream<bool> watchQuizWaiting(String quizId) => store.watchWaiting(userId).map((w) => w.any((r) => r.kind == 'quiz' && r.target == quizId));

  /// The last marked attempt, kept until the next one.
  Stream<QuizResult?> watchResult(String quizId) => store.watchDoc(userId, '$_result$quizId').map((j) => j == null ? null : QuizResult.fromJson(j));

  Future<void> _marked(String courseId, String lessonId, String quizId, QuizResult r) => store.transaction(() async {
    await store.writeDoc(userId, '$_result$quizId', r.toJson());
    final lesson = await store.readDoc(userId, 'lesson:$lessonId');
    if (lesson != null) {
      final quiz = lesson['quiz'] as Map<String, dynamic>;
      final best = quiz['bestScore'] as int? ?? 0;
      await store.writeDoc(userId, 'lesson:$lessonId', {
        ...lesson,
        'quiz': {...quiz, 'attemptsLeft': r.attemptsLeft, 'passed': r.passed || quiz['passed'] == true, 'bestScore': r.score > best ? r.score : best},
      });
    }
    if (r.lessonDone) await _markDone(courseId, lessonId);
  });

  // ---- Sending ----

  static bool _later(Object e) => e is ApiOffline || e is SignedOut || (e is ApiRefused && e.temporary);
  Future<void>? _sending;

  /// Sends what is waiting, oldest first. Stops at the first one that can't be sent now.
  Future<void> send() => _sending ??= _send().whenComplete(() => _sending = null);

  Future<void> _send() async {
    final courses = <String>{};
    // Read again each time: something may be added while this runs.
    while (true) {
      final next = (await store.waiting(userId)).firstOrNull;
      if (next == null) break;
      try {
        if (next.kind == 'quiz') {
          final body = jsonDecode(next.body) as Map<String, dynamic>;
          final result = await api.answerQuiz(next.target, QuizAttempt.fromJson(body), key: next.key);
          await _marked(next.courseId, body['lessonId'] as String, next.target, result);
        } else if (next.kind == 'message') {
          final said = await api.sendMessage(next.target, MessageDraft.fromJson(jsonDecode(next.body) as Map<String, dynamic>), key: next.key);
          await store.transaction(() async {
            await _said(next.target, said);
            await store.sent(next.id);
          });
          continue;
        } else {
          await api.finishLesson(next.target, key: next.key);
        }
      } on Exception catch (e) {
        if (_later(e)) break;
        // The server won't ever take it: the course closed, or no attempts are left. The refresh below shows what is true.
        if (next.kind == 'message') {
          // Someone's words are never thrown away. They go back where they were typed.
          await store.writeDoc(userId, '$_returned${next.target}', {'text': (jsonDecode(next.body) as Map)['text'], 'why': '$e'});
          await store.sent(next.id);
          continue;
        }
      }
      courses.add(next.courseId);
      await store.sent(next.id);
    }
    if (courses.isEmpty) return;
    try {
      for (final id in courses) {
        await refresh(Docs.course(id));
      }
      await refresh(Docs.myCourses);
    } on Exception catch (_) {
      // The saved copies are already right. The next refresh will do.
    }
  }

  // ---- Messages ----

  static const _returned = 'returned:';

  /// Shows at once. Sent now, or when there is a connection again.
  Future<void> say(String room, String text, {Message? replyTo}) async {
    final row = OutboxCompanion.insert(userId: userId, kind: 'message', target: room, courseId: '', key: _uuid.v4()).copyWith(
      body: Value(jsonEncode(MessageDraft(text: text, replyTo: replyTo?.id, uploads: const []).toJson())),
    );
    await store.queue(row);
    await send();
    // It may have been written just as an earlier round of sending was ending.
    if ((await store.waiting(userId)).any((w) => w.key == row.key.value)) await send();
  }

  /// Files need a connection, so these are sent while the person waits.
  Future<void> sayWithFiles(String room, String text, List<Uploaded> files, {Message? replyTo, required String key}) async => _said(
    room,
    await api.sendMessage(
      room,
      MessageDraft(text: text, replyTo: replyTo?.id, uploads: files),
      key: key,
    ),
  );

  Future<void> _said(String room, Message m) async {
    final page = await read(Docs.room(room));
    if (page == null || page.messages.any((x) => x.id == m.id)) return;
    await store.writeDoc(userId, 'room:$room', {
      ...page.toJson(),
      'messages': [for (final x in page.messages) x.toJson(), m.toJson()],
    });
  }

  /// Written here, and not sent yet.
  Stream<List<Unsent>> watchUnsent(String room) => store
      .watchWaiting(userId)
      .map(
        (all) => [
          for (final w in all)
            if (w.kind == 'message' && w.target == room) Unsent(w.key, (jsonDecode(w.body) as Map)['text'] as String),
        ],
      );

  /// Words the server wouldn't take, with the reason. They are handed over once.
  Stream<({String text, String why})?> watchReturned(String room) =>
      store.watchDoc(userId, '$_returned$room').map((j) => j == null ? null : (text: j['text'] as String, why: j['why'] as String));
  Future<void> takeReturned(String room) => store.removeDocs(userId, ['$_returned$room']);

  /// Everything shown in a room has been seen.
  Future<void> seen(MessagePage page) async {
    final id = page.room.id, last = page.messages.lastOrNull;
    if (last == null || page.room.unread == 0) return;
    await api.readRoom(id, ReadUpTo(messageId: last.id));
    await store.transaction(() async {
      final now = await store.readDoc(userId, 'room:$id'), rooms = await store.readDoc(userId, 'rooms');
      if (now != null) {
        await store.writeDoc(userId, 'room:$id', {
          ...now,
          'room': {...now['room'] as Map, 'unread': 0},
        });
      }
      if (rooms != null) {
        await store.writeDoc(userId, 'rooms', {
          'rooms': [
            for (final r in rooms['rooms'] as List) (r as Map)['id'] == id ? {...r, 'unread': 0} : r,
          ],
        });
      }
    });
  }

  // ---- Keeping a course on this device ----

  Stream<Set<String>> get downloads => store.watchKeys(userId, _download);

  Future<void> download(String courseId) async {
    final bundle = await api.downloadCourse(courseId);
    final course = await _withWaiting('course:$courseId', bundle.detail.toJson());
    final lessons = {for (final l in bundle.lessons) 'lesson:${l.id}': await _withWaiting('lesson:${l.id}', l.toJson())};
    await store.transaction(() async {
      await store.writeDoc(userId, 'course:$courseId', course);
      for (final MapEntry(:key, :value) in lessons.entries) {
        await store.writeDoc(userId, key, value);
      }
      await store.writeDoc(userId, '$_download$courseId', {
        'lessons': [for (final l in bundle.lessons) l.id],
      });
    });
  }

  Future<void> removeDownload(String courseId) async {
    final at = await store.readDoc(userId, '$_download$courseId');
    await store.removeDocs(userId, ['$_download$courseId', for (final l in at?['lessons'] as List? ?? const []) 'lesson:$l']);
  }
}
