import 'dart:convert';
import 'dart:io';
import 'dart:typed_data';

import 'package:cs_api/cs_api.dart';

import 'content.dart';
import 'sample_api.dart';

/// Homework and files, in memory.
class SampleDesk {
  SampleDesk(this.api) {
    final start = api.now(), today = DateTime(start.year, start.month, start.day, 18);
    for (final w in work) {
      _homework.add({
        'id': w.id,
        'title': w.title,
        'text': w.text,
        'groupId': w.group == null ? null : _group,
        'dueAt': api.at(today.add(Duration(days: w.dueInDays))),
        'points': w.points,
        'accepts': 'both',
        'shared': true,
        'criteria': w.criteria,
        'files': [for (final f in w.files) _made(f)],
      });
    }
    for (final a in answers) {
      final sent = start.subtract(Duration(hours: a.hoursAgo));
      _answers.add({
        'id': '${a.homework}-${a.by}',
        'by': a.by,
        'homework': a.homework,
        'text': a.text,
        'link': a.link,
        'file': null,
        'sentAt': api.at(sent),
        'late': a.hoursAgo < 24,
        'state': a.grade == null ? 'sent' : 'marked',
        'grade': a.grade,
        'feedback': a.feedback,
        'markedAt': a.grade == null ? null : api.at(start),
      });
    }
    for (final f in files) {
      _files.add({
        'id': f.id,
        'academyId': academy['id'],
        'title': f.title,
        'note': f.note,
        'folder': f.folder,
        'groupId': f.group == null ? null : _group,
        'pinned': f.pinned,
        'shared': true,
        'at': api.at(start.subtract(Duration(days: f.daysAgo))),
        'file': f.file == null ? null : _made(f.file!),
        'link': f.link,
        'mustConfirm': f.confirm,
        'confirmed': false,
      });
    }
  }

  final SampleApi api;
  static const _group = 'evening', _groupName = 'Evening group', _inGroup = ['chipo', 'kelvin', 'natasha'];
  static String? _named(Object? groupId) => groupId == null ? null : _groupName;
  final _homework = <Json>[], _answers = <Json>[], _files = <Json>[];
  final _bytes = <String, Uint8List>{};
  var _count = 0;

  // ---- the files themselves ----

  Json _made(String name) => _put('made/$name', name, utf8.encode(samplePdf(name.split('.').first)));
  Json _put(String path, String name, Uint8List bytes) {
    _bytes[path] = bytes;
    return {'key': path.replaceAll(RegExp(r'\W+'), '-'), 'name': name, 'size': bytes.length, 'url': path};
  }

  Future<void> keep(Upload to, File from, void Function(double)? onProgress) async {
    for (var i = 1; i < 5; i++) {
      await Future<void>.delayed(const Duration(milliseconds: 120));
      onProgress?.call(i / 5);
    }
    _bytes[to.path] = await from.readAsBytes();
    onProgress?.call(1);
  }

  Future<void> give(FileRef file, File to) async {
    await Future<void>.delayed(const Duration(milliseconds: 300));
    final bytes = _bytes[file.url] ?? refuse(404, 'not_found', 'That file isn’t here any more.');
    await to.parent.create(recursive: true);
    await to.writeAsBytes(bytes);
  }

  Json? _uploaded(Object? u) => u == null ? null : _put((u as Map)['path'] as String, u['name'] as String, _bytes[u['path']]!);

  // ---- shapes ----

  Json _find(String id) => _homework.where((h) => h['id'] == id).firstOrNull ?? refuse(404, 'not_found', 'That homework couldn’t be found.');
  Json? _by(String person, Object? homework) => _answers.where((a) => a['by'] == person && a['homework'] == homework).firstOrNull;
  Iterable<Json> _sent(Json h) => _answers.where((a) => a['homework'] == h['id']);
  int get toMark => _answers.where((a) => a['state'] == 'sent').length;

  Json _card(Json h) {
    final a = _by(student, h['id']);
    return {
      'id': h['id'],
      'title': h['title'],
      'academyId': academy['id'],
      'group': _named(h['groupId']),
      'dueAt': h['dueAt'],
      'points': h['points'],
      'state': a?['state'] ?? 'todo',
      'grade': a?['grade'],
    };
  }

  Json _page(Json h) => {
    'homework': _card(h),
    for (final k in ['text', 'files', 'criteria', 'accepts']) k: h[k],
    'answer': _by(student, h['id']),
  };

  List<String> _students(Object? groupId) => [
    for (final MapEntry(:key, :value) in people.entries)
      if (value.$2 == 'student' && (groupId == null || _inGroup.contains(key))) key,
  ];
  Json _row(Json h) => {
    for (final k in ['id', 'title', 'groupId', 'dueAt', 'points', 'shared']) k: h[k],
    'group': _named(h['groupId']),
    'studentCount': _students(h['groupId']).length,
    'sentCount': _sent(h).length,
    'toMarkCount': _sent(h).where((a) => a['state'] == 'sent').length,
  };
  Json _marking(Json h) => {
    'row': _row(h),
    for (final k in ['text', 'files', 'criteria', 'accepts']) k: h[k],
    'answers': [
      for (final id in _students(h['groupId'])) {'person': SampleApi.person(id), 'answer': _by(id, h['id'])},
    ],
  };

  Json _file(Json f) {
    final name = (f['file'] as Json?)?['name'] as String?;
    return {
      ...f,
      'group': _named(f['groupId']),
      'kind': f['link'] != null
          ? 'link'
          : RegExp(r'\.(jpe?g|png|webp|gif)$', caseSensitive: false).hasMatch(name ?? '')
          ? 'picture'
          : 'document',
    };
  }

  Json _fileList(Iterable<Json> list) {
    final all = [...list]
      ..sort((a, b) {
        final first = (b['pinned'] == true ? 1 : 0) - (a['pinned'] == true ? 1 : 0);
        return first != 0 ? first : (b['at'] as String).compareTo(a['at'] as String);
      });
    return {'files': all.map(_file).toList()};
  }

  // ---- requests ----

  Json? answer(String method, List<String> path, Json body) {
    const ok = {'ok': true};
    switch ((method, path)) {
      case ('POST', ['uploads']):
        final name = body['name'] as String;
        return {'path': 'sent/${_count++}/$name', 'url': 'sample', 'type': 'application/octet-stream'};

      case ('GET', ['homework']):
        return {
          'homework': (_homework.where((h) => h['shared'] == true).toList()..sort((a, b) => (a['dueAt'] as String).compareTo(b['dueAt'] as String)))
              .map(_card)
              .toList(),
        };
      case ('GET', ['homework', final id]):
        return _page(_find(id));
      case ('POST', ['homework', final id, 'answer']):
        final h = _find(id), before = _by(student, id);
        if (before?['state'] == 'marked') refuse(409, 'already_marked', 'This has been marked. Ask your teacher if you want to send it again.');
        _answers
          ..remove(before)
          ..add({
            'id': '$id-$student',
            'by': student,
            'homework': id,
            'text': body['text'],
            'link': body['link'],
            'file': _uploaded(body['upload']) ?? (body['keepFile'] == true ? (before ?? const {})['file'] : null),
            'sentAt': api.at(api.now()),
            'late': before?['state'] != 'again' && api.now().isAfter(DateTime.parse(h['dueAt'] as String)),
            'state': 'sent',
            'grade': null,
            'feedback': before?['feedback'],
            'markedAt': null,
          });
        return _page(h);

      case ('GET', ['academies', _, 'groups']):
        return {
          'groups': [
            {'id': _group, 'name': _groupName, 'count': _inGroup.length},
          ],
        };
      case ('GET', ['academies', _, 'homework']):
        return {
          'homework': ([..._homework]..sort((a, b) => (b['dueAt'] as String).compareTo(a['dueAt'] as String))).map(_row).toList(),
        };
      case ('POST', ['academies', _, 'homework']):
        final h = <String, dynamic>{'id': 'h${10 + _count++}', 'files': <Json>[]};
        _homework.add(_draft(h, body));
        return _marking(h);
      case ('GET', ['homework', final id, 'answers']):
        return _marking(_find(id));
      case ('PUT', ['homework', final id]):
        return _marking(_draft(_find(id), body));
      case ('DELETE', ['homework', final id]):
        _homework.remove(_find(id));
        _answers.removeWhere((a) => a['homework'] == id);
        return ok;
      case ('POST', ['answers', final id, 'mark']):
        final a = _answers.firstWhere((a) => a['id'] == id), again = body['again'] == true;
        a.addAll({'grade': again ? null : body['grade'], 'feedback': body['feedback'], 'state': again ? 'again' : 'marked', 'markedAt': api.at(api.now())});
        return a;

      case ('GET', ['files']):
        return _fileList(_files.where((f) => f['shared'] == true));
      case ('POST', ['files', final id, 'confirm']):
        _files.firstWhere((f) => f['id'] == id)['confirmed'] = true;
        return ok;
      case ('GET', ['academies', _, 'files']):
        return _fileList(_files);
      case ('POST', ['academies', _, 'files']):
        final f = <String, dynamic>{
          'id': 'f${10 + _count++}',
          'academyId': academy['id'],
          'at': api.at(api.now()),
          'file': null,
          'link': null,
          'mustConfirm': false,
          'confirmed': false,
        };
        _files.add(f);
        return _file(_fileDraft(f, body));
      case ('PUT', ['files', final id]):
        return _file(_fileDraft(_files.firstWhere((f) => f['id'] == id), body));
      case ('DELETE', ['files', final id]):
        _files.removeWhere((f) => f['id'] == id);
        return ok;
    }
    return null;
  }

  Json _draft(Json h, Json body) => h
    ..addAll({
      for (final k in ['title', 'text', 'groupId', 'dueAt', 'points', 'accepts', 'criteria', 'shared']) k: body[k],
      'files': [
        for (final f in h['files'] as List)
          if ((body['keep'] as List).contains((f as Map)['key'])) f,
        for (final u in body['uploads'] as List) _uploaded(u),
      ],
    });

  Json _fileDraft(Json f, Json body) => f
    ..addAll({
      for (final k in ['title', 'note', 'folder', 'groupId', 'pinned', 'shared']) k: body[k],
      if (body['upload'] != null) ...{'file': _uploaded(body['upload']), 'link': null},
      if (body['link'] != null) ...{'link': body['link'], 'file': null},
    });
}
