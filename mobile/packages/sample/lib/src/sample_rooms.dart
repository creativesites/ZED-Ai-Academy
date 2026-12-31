import 'dart:async';

import 'content.dart';
import 'sample_api.dart';

/// Rooms and messages, in memory.
class SampleRooms {
  SampleRooms(this.api) {
    final start = api.now();
    for (final r in rooms) {
      _said[r.id] = [];
      for (final m in r.messages) {
        _add(r.id, m.by, m.text, start.subtract(Duration(minutes: m.minutesAgo)), replyTo: m.answers == null ? null : _said[r.id]![m.answers!]);
      }
      if (api.teaching || r.messages.length > 2) _read[r.id] = r.messages.length - 1;
    }
  }

  final SampleApi api;
  final _said = <String, List<Json>>{}, _read = <String, int>{}, _made = <SampleRoom>[], _changed = <String, Json>{}, _answered = <String>{};
  var _count = 0;
  final _blocked = <String>{};
  final _reports = <String, List<String?>>{};

  Json _add(String room, String by, String text, DateTime at, {Json? replyTo, List<Object?> files = const []}) {
    final m = {
      'id': 'm${_count++}',
      'by': {'id': by, 'name': people[by]!.$1, 'avatarUrl': null, 'staff': people[by]!.$2 != 'student'},
      'mine': by == api.me,
      'canRemove': api.teaching || by == api.me,
      'blocked': false,
      'text': text,
      'files': files,
      'replyTo': replyTo == null ? null : {'id': replyTo['id'], 'by': (replyTo['by'] as Json)['name'], 'text': replyTo['text']},
      'at': api.at(at),
    };
    _said[room]!.add(m);
    return m;
  }

  Iterable<SampleRoom> get _all => rooms.followedBy(_made);
  SampleRoom _find(String id) => _all.where((r) => r.id == id).firstOrNull ?? refuse(404, 'not_found', 'That couldn’t be found.');
  String _stamp(String id) => '${_said[id]!.length}.${_said[id]!.lastOrNull?['id']}';

  Json _room(SampleRoom r) {
    final said = _said[r.id]!, last = said.lastOrNull, group = (_changed[r.id] ?? {'groupId': r.group == null ? null : 'evening'})['groupId'];
    return {
      'id': r.id,
      'academyId': academy['id'],
      'academy': academy['name'],
      'name': _changed[r.id]?['name'] ?? r.name,
      'about': _changed[r.id] == null ? r.about : _changed[r.id]!['about'],
      'group': group == null ? null : 'Evening group',
      'groupId': group,
      'unread': said.skip(_read[r.id] ?? 0).where((m) => m['mine'] != true).length,
      'last': last == null
          ? null
          : {
              'by': (last['by'] as Json)['name'],
              'mine': last['mine'],
              'text': last['text'] == '' ? ((last['files'] as List).first as Json)['name'] : last['text'],
              'at': last['at'],
            },
    };
  }

  Json? answer(String method, List<String> path, Json body) {
    switch ((method, path)) {
      case ('GET', ['rooms']):
        return {'rooms': _all.map(_room).toList()};
      case ('GET', ['rooms', final id, 'messages']):
        return {
          'room': _room(_find(id)),
          'messages': [
            for (final m in _said[id]!)
              if (_blocked.contains((m['by'] as Json)['id']))
                {...m, 'blocked': true, 'text': '', 'files': <Object?>[], 'replyTo': null}
              else if (_said[id]!.any((q) => q['id'] == (m['replyTo'] as Json?)?['id'] && _blocked.contains((q['by'] as Json)['id'])))
                {...m, 'replyTo': null}
              else
                m,
          ],
          'more': false,
          'stamp': _stamp(id),
        };
      case ('GET', ['rooms', final id, 'stamp']):
        return {'stamp': _stamp(_find(id).id)};
      case ('POST', ['rooms', final id, 'read']):
        _read[id] = _said[id]!.indexWhere((m) => m['id'] == body['messageId']) + 1;
        return {'ok': true};
      case ('POST', ['rooms', final id, 'messages']):
        final to = _said[id]!.where((m) => m['id'] == body['replyTo']).firstOrNull;
        final m = _add(
          id,
          api.me,
          body['text'] as String,
          api.now(),
          replyTo: to,
          files: [for (final u in body['uploads'] as List) api.desk.sentFile(u as Json)],
        );
        // Somebody answers once in each room, so there is something to see.
        if (_answered.add(id)) {
          unawaited(
            Future.delayed(const Duration(seconds: 6), () {
              _add(
                id,
                api.teaching ? 'kelvin' : 'joseph',
                api.teaching ? 'Thank you. That helps.' : 'Good point. Let’s look at it in class.',
                api.now(),
                replyTo: m,
              );
            }),
          );
        }
        return m;
      case ('DELETE', ['messages', final id]):
        for (final said in _said.values) {
          said.removeWhere((m) => m['id'] == id);
          for (final m in said) {
            if ((m['replyTo'] as Json?)?['id'] == id) m['replyTo'] = null;
          }
        }
        return {'ok': true};
      case ('POST', ['messages', final id, 'report']):
        _reports.putIfAbsent(id, () => []).add(body['reason'] as String?);
        return {'ok': true};
      case ('POST', ['messages', final id, 'report', 'dismiss']):
        _reports.remove(id);
        return {'ok': true};
      case ('GET', ['academies', _, 'reports']):
        return {
          'messages': [
            for (final MapEntry(key: id, value: reasons) in _reports.entries)
              for (final MapEntry(key: room, value: said) in _said.entries)
                for (final m in said.where((m) => m['id'] == id))
                  {
                    'messageId': id,
                    'roomId': room,
                    'room': _changed[room]?['name'] ?? _find(room).name,
                    'text': m['text'],
                    'by': (m['by'] as Json)['name'],
                    'reporters': [for (final _ in reasons) people[api.me]!.$1],
                    'reasons': [for (final r in reasons) ?r],
                    'at': m['at'],
                  },
          ],
        };
      case ('POST', ['people', final id, 'block']):
        _blocked.add(id);
        return {'ok': true};
      case ('DELETE', ['people', final id, 'block']):
        _blocked.remove(id);
        return {'ok': true};
      case ('POST', ['account', 'deletion']):
        return {'ok': true};
      case ('POST', ['academies', _, 'rooms']):
        final r = (id: 'r${_count++}', name: body['name'] as String, about: body['about'] as String?, group: null, messages: const <SampleMessage>[]);
        _made.add(r);
        _said[r.id] = [];
        _changed[r.id] = body;
        return _room(r);
      case ('PUT', ['rooms', final id]):
        _changed[id] = body;
        return _room(_find(id));
    }
    return null;
  }
}
