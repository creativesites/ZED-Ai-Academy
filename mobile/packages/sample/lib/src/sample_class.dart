import 'content.dart';
import 'sample_api.dart';

class _Asked {
  _Asked(this.id, this.by, this.text, this.quiet, [this.votes = const {}]);
  final String id, by, text;
  final bool quiet;
  Set<String> votes;
  bool answered = false;
  String? answer;
}

/// One class. In the academy app the students are played for you. In the student app the teacher is too.
///
/// What the others do depends only on how long a part has been on, so nothing runs in the background.
class SampleClass {
  SampleClass(this.api, this.id, this.title, this.topic, this.startsAt, {List<Json>? plan}) : _own = plan, endsAt = startsAt.add(const Duration(hours: 1));
  final SampleApi api;
  final String id;
  String title, topic;
  String? group;
  DateTime startsAt, endsAt;

  /// Until someone changes it, the plan follows the topic.
  List<Json>? _own;
  List<Json> get _plan => _own ?? _starting(topic);
  set _plan(List<Json> p) => _own = p;

  static List<Json> _starting(String topic) => [
    for (final (kind, title, minutes) in [('talk', 'Welcome', 5), ('slides', topic, 35), ('questions', 'Questions', 15), ('close', 'Before you go', 5)])
      {
        'id': kind,
        'kind': kind,
        'title': title,
        'minutes': minutes,
        'slides': [
          if (kind == 'slides') {'title': title, 'lines': <String>[]},
        ],
        'question': '',
        'options': <String>[],
        'mix': false,
        'note': '',
      },
  ];

  bool get _teaching => api.teaching;
  static const _others = ['grace', 'kelvin', 'natasha', 'paul'];
  static const _everyone = ['chipo', ..._others];

  DateTime? _waited, _started, _ended, _stepAt, _againAt;
  int _step = 0, _slide = 0, _tables = 0;
  bool _shown = false, _openMics = false, done = false, _meHere = false, _hand = false, _lost = false;
  String? _speaker, _asking;
  String _notes = '';
  final _board = <String>[], _log = <Json>[], _spoke = <String>{}, _lowered = <String>{}, _hard = <String>{};
  final _table = <String, int>{};
  final _answers = <String, Map<String, int>>{};
  final _asked = <_Asked>[];
  Json _marks = {};

  bool get touched => _started != null;
  bool get over => _ended != null;
  bool get _on => _started != null && !over;
  Json get _now => _plan[_step];
  String get _kind => _now['kind'] as String;
  int _since(DateTime? t) => t == null ? 0 : api.now().difference(t).inSeconds;

  Json get time => {
    'id': id,
    'title': title,
    'academyId': academy['id'],
    'group': group,
    'topic': topic,
    'startsAt': api.at(startsAt),
    'endsAt': api.at(endsAt),
    'key': id,
    'state': over
        ? 'ended'
        : _on
        ? 'on'
        : 'planned',
  };

  // ---- what the others do ----

  void _play() {
    if (!_on) return;
    if (!_teaching) _playTeacher();
    if (!_on) return;
    final t = _since(_stepAt), values = _answers.putIfAbsent(_now['id'] as String, () => {});
    void answer(String who, int after, int value) {
      if (t >= after && _here(who)) values.putIfAbsent(who, () => value);
    }

    final some = _teaching ? _everyone : _others;
    for (final (i, who) in some.indexed) {
      switch (_kind) {
        case 'poll':
          answer(who, 3 + i * 3, const [1, 1, 0, 2, 1][i] % (_now['options'] as List).length);
        case 'task':
          answer(who, 6 + i * 5, i == 2 ? 1 : 0);
        case 'close':
          answer(who, 3 + i * 3, const [0, 0, 1, 0, 2][i]);
      }
    }
    final total = _since(_started);
    void ask(String id, int after, String by, String text, bool quiet, Set<String> votes) {
      if (total >= after && !_asked.any((q) => q.id == id)) _asked.add(_Asked(id, by, text, quiet, votes));
    }

    ask('q1', 30, 'grace', 'What if the shop next door is cheaper?', false, {'kelvin'});
    ask('q2', 55, 'paul', 'Do I count my own time as a cost?', true, {'natasha', 'kelvin'});
  }

  /// Students who press "I'm lost" while slides are up.
  bool _lostNow(String who) {
    if (who == 'chipo' && !_teaching) return _lost;
    if (_kind != 'slides' || !_here(who)) return false;
    return _since(_stepAt) > (who == 'natasha' ? 12 : 20) && _againAt == null && (who == 'natasha' || who == 'paul');
  }

  bool _here(String who) {
    if (!_on) return false;
    if (who == 'chipo' && !_teaching) return _meHere;
    return _since(_started) >= const {'chipo': 1, 'grace': 2, 'kelvin': 4, 'natasha': 7, 'paul': 11}[who]!;
  }

  bool _handOf(String who) {
    if (who == 'chipo' && !_teaching) return _hand;
    return who == 'kelvin' && _here(who) && _since(_started) > 18 && !_lowered.contains(who);
  }

  static const _seconds = {'talk': 15, 'slides': 45, 'poll': 35, 'task': 35, 'groups': 30, 'questions': 35, 'close': 30};
  void _playTeacher() {
    final t = _since(_stepAt);
    if (_kind == 'slides') _slide = (t ~/ 15).clamp(0, (_now['slides'] as List).length - 1);
    if (_kind == 'poll' && t >= 22) _shown = true;
    if (_kind == 'slides' && t >= 20 && _board.isEmpty) _board.add('Price = costs + your time + what you keep');
    if (_kind == 'questions') {
      for (final q in _asked.where((q) => q.by != student)) {
        if (!q.answered && t >= 10) _asking = q.id;
        if (t >= 22) q.answered = true;
      }
      if (t >= 22) _asking = null;
    }
    if (t < _seconds[_kind]!) return;
    if (_step + 1 < _plan.length) {
      _go(_step + 1);
    } else {
      _end();
      _finish({});
    }
  }

  // ---- moving the class on ----

  void _start() {
    _started = api.now();
    _go(0);
  }

  void _go(int i) {
    if (_plan[_step]['id'] case final String s when _everyone.where(_lostNow).length > 1) _hard.add(s);
    _step = i;
    _stepAt = api.now();
    _slide = 0;
    _shown = false;
    _againAt = _speaker = _asking = null;
    _lost = false;
    final s = _now;
    if (!_log.any((l) => l['id'] == s['id'])) {
      _log.add({
        'id': s['id'],
        'title': s['title'],
        'kind': s['kind'],
        'at': api.at(_stepAt!),
        'slides': _kind == 'slides' ? s['slides'] : <Object>[],
        'question': s['question'],
        'options': s['options'],
      });
    }
    if (_kind == 'groups') _deal(s['mix'] as bool);
  }

  void _deal(bool mix) {
    final here = _everyone.where(_here).toList();
    if (mix) {
      final poll = _plan.take(_step).where((s) => s['kind'] == 'poll').lastOrNull, votes = _answers[poll?['id']] ?? const {};
      here.sort((a, b) => (votes[a] ?? 9).compareTo(votes[b] ?? 9));
    }
    _tables = here.length > 3 ? 2 : 1;
    _table
      ..clear()
      ..addAll({for (final (i, who) in here.indexed) who: i % _tables});
  }

  void _end() {
    if (_plan[_step]['id'] case final String s when _everyone.where(_lostNow).length > 1) _hard.add(s);
    _ended = api.now();
  }

  void _finish(Json body) {
    if (done) return;
    done = true;
    _marks = {for (final r in body['register'] as List? ?? const []) (r as Map)['personId'] as String: r['status']};
    for (final a in (body['answers'] as List? ?? const []).cast<Map<String, dynamic>>()) {
      for (final q in _asked.where((q) => q.id == a['questionId'])) {
        q
          ..answer = a['text'] as String
          ..answered = true;
      }
    }
    api.timetable.held(this, _marks);
    if (!_teaching) api.notify('class_recap', 'Recap: $topic', 'What the class did, and your notes.', classKey: id);
  }

  // ---- what the app asks ----

  Json answer(String what, Json body) {
    _play();
    switch (what) {
      case 'here':
        final here = body['here'] as bool;
        if (_started == null && here) {
          // The sample teacher starts soon after someone comes to wait.
          _waited ??= api.now();
          if (_since(_waited) >= 6) _start();
        }
        _meHere = here;
        if (here && _on && _kind == 'groups') _table.putIfAbsent(student, () => 0);
        return _live;
      case 'act':
        return _act(body);
      case 'room':
        return _room;
      case 'plan':
        if (over) refuse(409, 'class_over', 'This class is over.');
        _plan = (body['steps'] as List).cast<Json>();
        return _room;
      case 'lead':
        return _lead(body);
      case 'call':
        return {'url': null, 'token': null, 'room': '$id-${body['table'] ?? _table[api.me]}'};
      case 'wrap':
        return {
          'time': time,
          'startedAt': api.at(_started!),
          'endedAt': api.at(_ended!),
          'board': _board,
          'log': _logRows,
          'questions': _questions,
          'register': [
            for (final who in _everyone) {'person': _seat(who, came: true), 'status': 'here', 'sure': _sure(who), 'spoke': _spoke.contains(who)},
          ],
        };
      case 'finish':
        _finish(body);
        return {'ok': true};
      case 'recap':
        if (!done) refuse(409, 'no_recap', 'The recap isn’t ready yet.');
        return {
          'time': time,
          'teacher': people['joseph']!.$1,
          'startedAt': api.at(_started!),
          'endedAt': api.at(_ended!),
          'status': _marks[student] ?? 'here',
          'board': _board,
          'log': _logRows,
          'mine': [for (final l in _log) _answers[l['id']]?[student]],
          'questions': [
            for (final q in _questions)
              if (q['mine'] == true || q['answered'] == true) q,
          ],
          'notes': _notes,
        };
    }
    refuse(404, 'not_found', 'This isn’t in the sample version.');
  }

  Json _act(Json a) {
    final what = a['what'], on = a['on'] == true;
    if (what == 'notes') {
      _notes = a['text'] as String? ?? '';
      return _live;
    }
    if (!_on) refuse(409, 'class_not_on', over ? 'This class is over.' : 'This class hasn’t started.');
    switch (what) {
      case 'answer' when a['stepId'] == _now['id'] && a['value'] != null:
        _answers.putIfAbsent(_now['id'] as String, () => {})[student] = a['value'] as int;
      case 'hand':
        _hand = on;
      case 'lost':
        _lost = on;
      case 'ask':
        _asked.add(_Asked('mine${_asked.length}', student, a['text'] as String, on));
      case 'vote':
        for (final q in _asked.where((q) => q.id == a['questionId'] && q.by != student)) {
          q.votes = on ? {...q.votes, student} : ({...q.votes}..remove(student));
        }
    }
    return _live;
  }

  Json _lead(Json a) {
    final what = a['what'], index = a['index'] as int?, who = a['personId'] as String?;
    if (what == 'start') {
      if (over) refuse(409, 'class_over', 'This class is over.');
      if (!_canStart) refuse(409, 'not_time', 'You can start this class from half an hour before.');
      if (_started == null) _start();
      return _room;
    }
    if (!_on) refuse(409, 'class_not_on', over ? 'This class is over.' : 'This class hasn’t started.');
    switch (what) {
      case 'step' when index! < _plan.length && index != _step:
        _go(index);
      case 'slide' when _kind == 'slides' && index! < (_now['slides'] as List).length:
        _slide = index;
      case 'show':
        _shown = true;
      case 'again':
        _againAt = api.now();
        _hard.add(_now['id'] as String);
      case 'speaker':
        if (who != null) {
          _spoke.add(who);
          _lowered.add(who);
        }
        _speaker = who;
      case 'lowerHand':
        _lowered.add(who!);
      case 'talk':
        _openMics = a['on'] == true;
      case 'mix' when _kind == 'groups':
        _deal(a['on'] == true);
      case 'table' when _kind == 'groups':
        _table[who!] = index!.clamp(0, _tables - 1);
      case 'board':
        _board.add(a['text'] as String);
      case 'unboard' when index! < _board.length:
        _board.removeAt(index);
      case 'answering':
        _asking = a['questionId'] as String?;
      case 'answered':
        for (final q in _asked.where((q) => q.id == a['questionId'])) {
          q.answered = true;
        }
        _asking = null;
      case 'end':
        _end();
    }
    _play();
    return _room;
  }

  // ---- what the app sees ----

  bool get _canStart => _started == null && api.now().isAfter(startsAt.subtract(const Duration(minutes: 30))) && api.now().isBefore(endsAt);
  int? _sure(String who) {
    final close = _log.where((l) => l['kind'] == 'close').lastOrNull;
    return _answers[close?['id']]?[who];
  }

  Json _seat(String who, {bool came = false}) => {
    'id': who,
    'name': people[who]!.$1,
    'avatarUrl': null,
    'here': came || _here(who),
    'hand': _handOf(who),
    'table': _on && _kind == 'groups' ? _table[who] : null,
  };

  List<int> _tally(Object? stepId, List<Object?> options) => [
    for (var i = 0; i < options.length; i++) (_answers[stepId]?.values ?? const <int>[]).where((v) => v == i).length,
  ];
  List<Json> get _logRows => [
    for (final l in _log) {...l, 'hard': _hard.contains(l['id']), 'tally': l['kind'] == 'poll' ? _tally(l['id'], l['options'] as List) : <int>[]},
  ];
  List<Json> get _questions => [
    for (final q in [..._asked]..sort((a, b) => b.votes.length - a.votes.length))
      {
        'id': q.id,
        'text': q.text,
        'by': q.quiet ? null : people[q.by]!.$1,
        'mine': q.by == api.me,
        'votes': q.votes.length + 1,
        'voted': q.votes.contains(api.me),
        'answered': q.answered,
        'answer': q.answer,
      },
  ];

  Json get _live {
    final s = _now, groups = _on && _kind == 'groups';
    return {
      'time': time,
      'now': api.at(api.now()),
      'startedAt': _started == null ? null : api.at(_started!),
      'teacher': _started == null ? null : {..._teacher, 'here': _on, 'hand': false, 'table': null},
      'speakerId': _speaker,
      'steps': _plan.length,
      'step': !_on
          ? null
          : {
              'id': s['id'],
              'index': _step,
              'kind': s['kind'],
              'title': s['title'],
              'minutes': s['minutes'],
              'startedAt': api.at(_stepAt!),
              'slide': _kind == 'slides' ? (s['slides'] as List)[_slide] : null,
              'question': s['question'],
              'options': s['options'],
              'tally': _kind == 'poll' && _shown ? _tally(s['id'], s['options'] as List) : null,
            },
      'asking': _asking,
      'seats': [for (final who in _everyone) _seat(who)],
      'questions': _questions,
      'board': _board,
      'me': {
        'teaching': _teaching,
        'answer': _teaching ? null : _answers[s['id']]?[student],
        'hand': !_teaching && _hand,
        'lost': !_teaching && _lost,
        'table': groups && !_teaching ? _table[student] : null,
        'speaking': false,
        'mayTalk': _teaching || groups,
        'notes': _notes,
      },
    };
  }

  Json get _teacher {
    final who = _teaching ? owner : 'joseph';
    return {'id': who, 'name': people[who]!.$1, 'avatarUrl': null};
  }

  Json get _room => {
    'live': _live,
    'plan': _plan,
    'marks': [
      for (final who in _everyone)
        {'id': who, 'answer': _on ? (_answers[_now['id']] ?? const {})[who] : null, 'lost': _on && _lostNow(who), 'spoke': _spoke.contains(who), 'late': false},
    ],
    'slide': _slide,
    'openMics': _openMics,
    'tables': _tables,
    'canStart': _canStart,
  };
}
