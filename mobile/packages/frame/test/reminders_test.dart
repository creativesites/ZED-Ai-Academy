import 'package:cs_api/cs_api.dart';
import 'package:cs_frame/cs_frame.dart';
import 'package:flutter_test/flutter_test.dart';

final now = DateTime(2027, 1, 4, 12);
ClassTime at(DateTime t, {ClassTimeState state = ClassTimeState.planned}) => ClassTime(
  id: 'c',
  title: 'Business 101',
  academyId: 'a',
  topic: 'Break-even',
  startsAt: t,
  endsAt: t.add(const Duration(hours: 1)),
  key: 'k',
  state: state,
);
Homework due(DateTime t, {HomeworkState state = HomeworkState.todo}) => Homework.fromJson({
  'id': 'h',
  'title': 'Price three things',
  'academyId': 'a',
  'academy': 'Kapiri',
  'group': null,
  'dueAt': t.toUtc().toIso8601String(),
  'points': 10,
  'state': state.name,
  'mark': null,
});

void main() {
  test('half an hour before a class, and not for one that is on or close', () {
    final r = remindersFor(
      now: now,
      classes: [
        at(DateTime(2027, 1, 5, 18)),
        at(DateTime(2027, 1, 4, 18)),
        at(DateTime(2027, 1, 4, 12, 20)),
        at(DateTime(2027, 1, 4, 13), state: ClassTimeState.on),
      ],
    );
    expect(r.map((x) => x.at), [DateTime(2027, 1, 4, 17, 30), DateTime(2027, 1, 5, 17, 30)]);
    expect((r.first.title, r.first.body, r.first.path), ('Business 101 starts at 18:00', 'Break-even', '/timetable'));
    expect(remindersFor(now: now, teaching: true, classes: [at(DateTime(2027, 1, 4, 18))]).single.path, '/today');
  });

  test('the evening before homework is due, or later that day, and never once it is sent', () {
    Reminder? one(DateTime t, [HomeworkState s = HomeworkState.todo]) => remindersFor(
      now: now,
      homework: [due(t, state: s)],
    ).firstOrNull;
    final far = one(DateTime(2027, 1, 7, 16))!;
    expect((far.at, far.title, far.body, far.path), (DateTime(2027, 1, 6, 18), 'Homework due tomorrow, 16:00', 'Price three things', '/homework/h'));
    final near = one(DateTime(2027, 1, 4, 20))!;
    expect((near.at, near.title), (DateTime(2027, 1, 4, 17), 'Homework due today, 20:00'));
    expect(one(DateTime(2027, 1, 4, 14)), isNull);
    expect(one(DateTime(2027, 1, 7), HomeworkState.sent), isNull);
    expect(one(DateTime(2027, 1, 7), HomeworkState.again), isNotNull);
  });

  test('a class with nobody named belongs to the only teacher', () {
    PersonRef p(String id) => PersonRef(id: id, name: id, avatarUrl: null);
    TimetableEntry e(PersonRef? teacher) =>
        TimetableEntry(id: 'e', title: 'Business 101', teacher: teacher, start: '18:00', end: '19:00', next: at(DateTime(2027, 1, 4, 18)));
    final rows = [e(p('mercy')), e(p('paul')), e(null)];
    expect(taughtBy('mercy', TimetableEntries(entries: rows, teachers: [p('mercy'), p('paul')])), hasLength(1));
    expect(taughtBy('mercy', TimetableEntries(entries: rows, teachers: [p('mercy')])), hasLength(2));
  });

  test('no more than a phone will hold', () {
    expect(
      remindersFor(
        now: now,
        classes: [for (var i = 1; i < 90; i++) at(now.add(Duration(hours: i)))],
      ),
      hasLength(40),
    );
  });
}
