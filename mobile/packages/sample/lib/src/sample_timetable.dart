import 'content.dart';
import 'sample_api.dart';
import 'sample_class.dart';

/// The timetable and past registers, in memory.
class SampleTimetable {
  SampleTimetable(this.api) {
    final start = api.now(), soon = start.add(const Duration(minutes: 10));
    _entries.addAll([
      _entry('workshop', 'Pricing workshop', 'Find your price', soon, null, null),
      for (var d = 1; d < 5; d++)
        _entry(
          'day$d',
          'Business 101',
          'Pricing and break-even',
          DateTime(start.year, start.month, start.day + d, 18),
          DateTime(start.year, start.month, start.day + d).weekday,
          'evening',
        ),
    ]);
    _classes['workshop'] = SampleClass(api, 'workshop', 'Pricing workshop', 'Find your price', soon, plan: plan);
    for (final (i, (title, group, days, marks)) in [
      ('Business 101', 'Evening group', 3, {'chipo': 'here', 'grace': 'late', 'kelvin': 'here', 'natasha': 'here', 'paul': 'away'}),
      ('Know your costs', null, 10, {'chipo': 'here', 'grace': 'here', 'kelvin': 'here', 'natasha': 'late', 'paul': 'here'}),
      ('Business 101', 'Evening group', 17, {'chipo': 'here', 'grace': 'here', 'kelvin': 'away', 'natasha': 'here', 'paul': 'away'}),
    ].indexed) {
      _registers.add({
        'id': 'r$i',
        'title': title,
        'group': group,
        'at': api.at(DateTime(start.year, start.month, start.day - days, 18)),
        'marks': {...marks},
      });
    }
  }

  final SampleApi api;
  final _entries = <Json>[], _registers = <Json>[];
  final _classes = <String, SampleClass>{};
  final _off = <String>{};
  var _count = 0;

  static String _clock(DateTime t) => '${t.hour.toString().padLeft(2, '0')}:${t.minute.toString().padLeft(2, '0')}';
  static String _date(DateTime t) => '${t.year}-${t.month.toString().padLeft(2, '0')}-${t.day.toString().padLeft(2, '0')}';

  Json _entry(String id, String title, String topic, DateTime at, int? weekday, String? group) => {
    'id': id,
    'title': title,
    'topic': topic,
    'groupId': group,
    'teacherId': 'joseph',
    'weekday': weekday,
    'date': weekday == null ? _date(at) : null,
    'start': _clock(at),
    'end': _clock(at.add(const Duration(hours: 1))),
  };

  /// Classes in the next [days] days. The same one is the same object each time, so a class goes on.
  List<SampleClass> coming(int days, {String? entry, bool off = false}) {
    final now = api.now().toLocal(), out = <SampleClass>[];
    for (final e in _entries) {
      if (entry != null && e['id'] != entry) continue;
      for (var d = -1; d <= days; d++) {
        final day = DateTime(now.year, now.month, now.day + d);
        if (e['weekday'] == null ? e['date'] != _date(day) : e['weekday'] != day.weekday) continue;
        DateTime time(Object? s) => DateTime(day.year, day.month, day.day, int.parse('$s'.substring(0, 2)), int.parse('$s'.substring(3)));
        final from = time(e['start']);
        var to = time(e['end']);
        if (!to.isAfter(from)) to = to.add(const Duration(days: 1));
        final key = e['weekday'] == null ? '${e['id']}' : '${e['id']}-${_date(day)}';
        if (!to.isAfter(now) || from.difference(now).inDays >= days || (_off.contains(key) && !off)) continue;
        final c = _classes.putIfAbsent(key, () => SampleClass(api, key, '', '', from))
          ..title = e['title'] as String
          ..topic = e['topic'] as String? ?? e['title'] as String
          ..group = e['groupId'] == null ? null : 'Evening group'
          ..startsAt = from
          ..endsAt = to;
        out.add(c);
      }
    }
    return out..sort((a, b) => a.startsAt.compareTo(b.startsAt));
  }

  /// On the timetable this week, or already taught.
  List<SampleClass> get classes => {...coming(7), ..._classes.values.where((c) => c.touched)}.toList();
  SampleClass? find(String key) => _off.contains(key) ? null : _classes[key];

  void held(SampleClass c, Map<String, Object?> marks) => _registers.insert(0, {
    'id': 'r${_registers.length}',
    'title': c.title,
    'group': c.group,
    'at': api.at(api.now()),
    'marks': {
      for (final id in people.keys)
        if (people[id]!.$2 == 'student') id: marks[id] ?? 'here',
    },
  });

  Json _shape(Json e) => {
    ...e,
    'group': e['groupId'] == null ? null : 'Evening group',
    'teacher': e['teacherId'] == null ? null : SampleApi.person(e['teacherId'] as String),
    'next': coming(28, entry: e['id'] as String).where((c) => !c.over).firstOrNull?.time,
  };
  Json _page(String id) => {
    'entry': _shape(_find(id)),
    'coming': [
      if (_find(id)['weekday'] != null)
        for (final c in coming(28, entry: id, off: true))
          if (!c.over) {'time': c.time, 'off': _off.contains(c.id)},
    ],
  };
  Json _find(String id) => _entries.where((e) => e['id'] == id).firstOrNull ?? refuse(404, 'not_found', 'That couldn’t be found.');
  Json _register(String id) => _registers.where((r) => r['id'] == id).firstOrNull ?? refuse(404, 'not_found', 'That couldn’t be found.');

  Json _row(Json r) {
    int n(String s) => (r['marks'] as Map).values.where((x) => x == s).length;
    return {'id': r['id'], 'title': r['title'], 'group': r['group'], 'at': r['at'], 'here': n('here'), 'late': n('late'), 'away': n('away'), 'finish': null};
  }

  Json _registerPage(String id) {
    final r = _register(id);
    return {
      'register': _row(r),
      'people': [
        for (final MapEntry(:key, :value) in (r['marks'] as Map).entries) {'person': SampleApi.person(key as String), 'status': value},
      ],
    };
  }

  Json attendance(String id) {
    final mine = [
      for (final r in _registers)
        if ((r['marks'] as Map)[id] case final s?) (r, s),
    ];
    int n(String s) => mine.where((m) => m.$2 == s).length;
    return {
      'here': n('here'),
      'late': n('late'),
      'away': n('away'),
      'latest': [
        for (final (r, s) in mine.take(8)) {'registerId': r['id'], 'title': r['title'], 'at': r['at'], 'status': s},
      ],
    };
  }

  Json? answer(String method, List<String> path, Json body) {
    switch ((method, path)) {
      case ('GET', ['academies', _, 'timetable']):
        final rows = [
          for (final e in _entries)
            if (e['weekday'] != null || _shape(e)['next'] != null) _shape(e),
        ];
        String order(Json e) => '${e['weekday'] ?? 8} ${e['date']} ${e['start']}';
        return {
          'entries': rows..sort((a, b) => order(a).compareTo(order(b))),
          'teachers': [SampleApi.person('joseph'), SampleApi.person('mercy')],
        };
      case ('POST', ['academies', _, 'timetable']):
        final id = 'new${_count++}';
        _entries.add({'id': id, ...body});
        return _page(id);
      case ('GET', ['entries', final id]):
        return _page(id);
      case ('PUT', ['entries', final id]):
        _find(id).addAll(body);
        return _page(id);
      case ('DELETE', ['entries', final id]):
        _entries.remove(_find(id));
        return {'ok': true};
      case ('POST', ['classes', final key, 'off']):
        final entry = _entries.firstWhere((e) => key == e['id'] || key.startsWith('${e['id']}-'))['id'] as String;
        body['off'] == true ? _off.add(key) : _off.remove(key);
        return _page(entry);
      case ('GET', ['academies', _, 'registers']):
        return {'registers': _registers.map(_row).toList(), 'more': false};
      case ('GET', ['registers', final id]):
        return _registerPage(id);
      case ('PUT', ['registers', final id]):
        for (final m in (body['marks'] as List).cast<Json>()) {
          (_register(id)['marks'] as Map)[m['personId']] = m['status'];
        }
        return _registerPage(id);
    }
    return null;
  }
}
