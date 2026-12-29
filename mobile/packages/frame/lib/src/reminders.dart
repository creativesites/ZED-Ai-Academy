import 'dart:async';

import 'package:cs_api/cs_api.dart';
import 'package:cs_data/cs_data.dart';
import 'package:cs_design/cs_design.dart';

import 'page.dart';
import 'phone.dart';
import 'session.dart';
import 'words.dart';

/// Phones keep at most 64 of these for an app.
const _most = 40;
const _before = Duration(minutes: 30);

/// What to say about classes and homework, soonest first.
List<Reminder> remindersFor({List<ClassTime> classes = const [], List<Homework> homework = const [], bool teaching = false, required DateTime now}) {
  final all = [
    for (final c in classes)
      if (c.state == ClassTimeState.planned)
        Reminder(
          at: c.startsAt.subtract(_before),
          title: '${c.title} starts at ${clock(c.startsAt)}',
          body: teaching ? 'You can get ready to teach.' : c.topic ?? 'You can go in now and wait.',
          path: teaching ? '/today' : '/timetable',
        ),
    for (final h in homework)
      if (h.state == HomeworkState.todo || h.state == HomeworkState.again)
        if (_homeworkTime(h.dueAt, now) case final at?)
          Reminder(
            at: at,
            title: 'Homework due ${dayIn(h.dueAt, now: at)}, ${clock(h.dueAt)}',
            body: h.title,
            path: '/homework/${h.id}',
          ),
  ]..sort((a, b) => a.at.compareTo(b.at));
  return all.where((r) => r.at.isAfter(now)).take(_most).toList();
}

/// The next of each class this person teaches. With nobody named, it is theirs when nobody else teaches there.
List<ClassTime> taughtBy(String me, TimetableEntries t) {
  final alone = t.teachers.length == 1 && t.teachers.single.id == me;
  return [
    for (final e in t.entries)
      if (e.teacher?.id == me || (alone && e.teacher == null)) ?e.next,
  ];
}

/// Six the evening before. When that has passed, three hours before.
DateTime? _homeworkTime(DateTime due, DateTime now) {
  final d = due.toLocal(), evening = DateTime(d.year, d.month, d.day - 1, 18), late = d.subtract(const Duration(hours: 3));
  return evening.isAfter(now)
      ? evening
      : late.isAfter(now)
      ? late
      : null;
}

/// Keeps the phone's reminders the same as what is saved in the app.
class Reminders extends ChangeNotifier {
  Reminders(this.session, {required this.teaching}) {
    session.addListener(_follow);
    session.woke.addListener(_look);
    _follow();
  }
  final Session session;
  final bool teaching;

  static final _choice = Doc<bool>('reminders', (j) => j['on'] == true, (_) => throw UnsupportedError('Only kept here'));

  bool? _on;
  bool _known = false;

  /// Null until the person has chosen.
  bool? get on => _on;
  bool get possible => session.phone.canRemind;

  /// Worth asking about.
  bool get ask => possible && _known && _on == null;

  Library? _library;
  final _watching = <StreamSubscription<void>>[];
  Timer? _soon;
  bool _gone = false;

  Future<void> _follow() async {
    final library = session.library;
    if (!possible || library == _library) return;
    _library = library;
    _on = null;
    _known = false;
    _stop();
    if (library == null) return session.phone.plan(const []);
    _on = await library.read(_choice);
    if (library != _library || _gone) return;
    _known = true;
    notifyListeners();
    _on ?? false ? await _begin() : await session.phone.plan(const []);
  }

  void _stop() {
    for (final w in _watching) {
      w.cancel();
    }
    _watching.clear();
    _soon?.cancel();
  }

  /// The academies this person works at.
  Future<List<String>> _academies(Library l) async => [
    for (final m in (await l.read(Docs.me))?.memberships ?? const <Membership>[])
      if (m.role.isStaff) m.academy.id,
  ];

  Future<void> _begin() async {
    final l = _library!;
    final docs = <Doc<Object?>>[
      if (!teaching) ...[Docs.timetable, Docs.homework] else for (final a in await _academies(l)) Docs.entries(a),
    ];
    if (l != _library || _gone) return;
    _stop();
    for (final d in docs) {
      _watching.add(l.watch(d).listen((_) => _planSoon()));
    }
    _look();
  }

  /// Lists nobody has opened today still need to be right.
  void _look() {
    final l = _library;
    if (l == null || !(_on ?? false)) return;
    Future<void> all() async {
      if (teaching) {
        for (final a in await _academies(l)) {
          await l.refresh(Docs.entries(a));
        }
      } else {
        await l.refresh(Docs.timetable);
        await l.refresh(Docs.homework);
      }
    }

    all().ignore();
  }

  void _planSoon() {
    _soon?.cancel();
    _soon = Timer(const Duration(milliseconds: 400), () => _plan().ignore());
  }

  Future<void> _plan() async {
    final l = _library;
    if (l == null || !(_on ?? false)) return;
    final list = teaching
        ? remindersFor(
            teaching: true,
            now: DateTime.now(),
            classes: [
              for (final a in await _academies(l))
                if (await l.read(Docs.entries(a)) case final t?) ...taughtBy(l.userId, t),
            ],
          )
        : remindersFor(
            now: DateTime.now(),
            classes: (await l.read(Docs.timetable))?.classes ?? const [],
            homework: (await l.read(Docs.homework))?.homework ?? const [],
          );
    // Turned off, or signed out, while this was looking.
    if (l == _library && (_on ?? false)) await session.phone.plan(list);
  }

  /// False when the phone won't allow it.
  Future<bool> choose({required bool on}) async {
    final l = _library!;
    if (on && !await session.phone.allow()) return false;
    _on = on;
    await l.save(_choice, {'on': on});
    if (!_gone) notifyListeners();
    if (on) {
      await _begin();
    } else {
      _stop();
      await session.phone.plan(const []);
    }
    return true;
  }

  @override
  void dispose() {
    _gone = true;
    _stop();
    session.removeListener(_follow);
    session.woke.removeListener(_look);
    super.dispose();
  }
}

Future<void> _choose(BuildContext context, {required bool on}) async {
  final done = await context.session.reminders.choose(on: on);
  if (!done && context.mounted) say(context, 'Your phone is blocking notifications from this app. Allow them in the phone’s settings, then try again.');
}

/// Asks once, where classes are listed.
class RemindMe extends StatelessWidget {
  const RemindMe({super.key});
  @override
  Widget build(BuildContext context) {
    final r = context.session.reminders;
    return ListenableBuilder(
      listenable: r,
      builder: (context, _) => !r.ask
          ? const SizedBox.shrink()
          : Padding(
              padding: const EdgeInsets.only(bottom: 20),
              child: Panel(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Text('Shall we remind you?', style: context.text.titleMedium),
                    const SizedBox(height: 2),
                    Text(_what(r), style: context.quiet),
                    const SizedBox(height: 14),
                    Wrap(
                      spacing: 10,
                      runSpacing: 10,
                      children: [
                        Btn('Remind me', onTap: () => _choose(context, on: true)),
                        Btn.quiet('No, thank you', onTap: () => _choose(context, on: false)),
                      ],
                    ),
                  ],
                ),
              ),
            ),
    );
  }
}

String _what(Reminders r) =>
    r.teaching ? 'Half an hour before each class you teach.' : 'Half an hour before each class, and the evening before homework is due.';

/// The same choice, for changing it later.
class RemindSwitch extends StatelessWidget {
  const RemindSwitch({super.key});
  @override
  Widget build(BuildContext context) {
    final r = context.session.reminders;
    return !r.possible
        ? const SizedBox.shrink()
        : ListenableBuilder(
            listenable: r,
            builder: (context, _) => Padding(
              padding: const EdgeInsets.only(bottom: 14),
              child: Panel(
                padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 8),
                child: SwitchRow(
                  'Reminders',
                  _what(r),
                  value: r.on ?? false,
                  onChanged: (on) => _choose(context, on: on),
                ),
              ),
            ),
          );
  }
}
