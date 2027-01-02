import 'dart:convert';
import 'dart:io';

import 'package:cs_learn/src/world.dart';
import 'package:cs_sample/cs_sample.dart';
import 'package:cs_worlds/cs_worlds.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('the rooms are written from the student’s own courses, files, classes and messages', () async {
    final api = SampleApi(teaching: false, auth: SampleAuth('chipo'));
    final data = worldData(
      mine: (await api.getMyCourses()).courses,
      catalogue: (await api.browseCourses()).courses,
      files: (await api.getFiles()).files,
      classes: (await api.getTimetable()).classes,
      rooms: (await api.getRooms()).rooms,
      selling: true,
      now: DateTime.now(),
    );
    expect(data['shelf'], isNotEmpty);
    expect((data['shelf']! as List).first, containsPair('colour', matches(r'^#[0-9a-f]{6}$')));
    expect(data['classes'], isNotEmpty);
    expect(data['next'], isNotNull);
    expect(data['rooms'], isNotEmpty);
    final state = WorldState(place: 'library', stop: 'shelf', data: data);
    expect(jsonDecode(state.json), containsPair('place', 'library'));
    // For drawing the rooms in a desktop browser with the same data.
    final out = Platform.environment['WORLD_JSON'];
    if (out != null) File(out).writeAsStringSync(jsonEncode(data));
  });

  test('a store version puts no prices on the shelves', () async {
    final api = SampleApi(teaching: false, auth: SampleAuth('chipo'));
    final data = worldData(
      mine: const [],
      catalogue: (await api.browseCourses()).courses,
      files: const [],
      classes: const [],
      rooms: const [],
      selling: false,
      now: DateTime.now(),
    );
    expect((data['browse']! as List).map((b) => (b as Map)['band']), everyElement('Free'));
    expect(data['next'], isNull);
  });

  test('anything a room says that the app doesn’t know is ignored', () {
    expect(WorldEvent.parse('{"type":"pick","kind":"course","id":"a"}'), isA<WorldPick>());
    expect(WorldEvent.parse('{"type":"dance"}'), isNull);
    expect(WorldEvent.parse('not json'), isNull);
  });
}
