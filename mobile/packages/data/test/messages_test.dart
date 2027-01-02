import 'package:cs_api/cs_api.dart';
import 'package:cs_data/cs_data.dart';
import 'package:drift/native.dart';
import 'package:flutter_test/flutter_test.dart';

final _start = DateTime.utc(2026, 12, 1);
Message _m(int i) => Message(
  id: '$i',
  by: const Author(id: 'a', name: 'A', staff: false),
  mine: false,
  canRemove: false,
  blocked: false,
  text: 'm$i',
  files: const [],
  at: _start.add(Duration(minutes: i)),
);
MessagePage _page(int from, int to, {int unread = 0}) => MessagePage(
  room: Room(id: 'r', academyId: 'a', academy: 'A', name: 'R', unread: unread),
  messages: [for (var i = from; i <= to; i++) _m(i)],
  more: from > 1,
  stamp: '$to',
);

class _Api extends ApiMethods implements Api {
  bool online = true;
  Exception? refuse;
  final said = <String, String>{}, read = <String>[];
  @override
  Future<Message> sendMessage(String roomId, MessageDraft body, {String? key}) async {
    if (!online) throw const ApiOffline();
    if (refuse != null) throw refuse!;
    said[key!] = body.text;
    return _m(100 + said.length);
  }

  @override
  Future<Ok> readRoom(String roomId, ReadUpTo body, {String? key}) async {
    read.add(body.messageId);
    return const Ok(ok: true);
  }

  @override
  dynamic noSuchMethod(Invocation i) => super.noSuchMethod(i);
}

void main() {
  late _Api api;
  late Store store;
  late Library library;
  setUp(() async {
    api = _Api();
    store = Store(NativeDatabase.memory());
    library = Library(api: api, store: store, userId: 'u');
    await library.save(Docs.room('r'), _page(1, 3, unread: 2).toJson());
    await library.save(Docs.rooms, RoomList(rooms: [_page(1, 3, unread: 2).room]).toJson());
  });
  tearDown(() => store.close());

  test('words written with no connection wait, in order, and are said once', () async {
    api.online = false;
    await library.say('r', 'one');
    await library.say('r', 'two');
    expect([for (final u in await library.watchUnsent('r').first) u.text], ['one', 'two']);
    expect(await library.watchUnsent('other').first, isEmpty);
    api.online = true;
    await library.send();
    await library.send();
    expect(api.said.values, ['one', 'two']);
    expect(await library.watchUnsent('r').first, isEmpty);
    expect((await library.read(Docs.room('r')))!.messages.length, 5);
  });

  test('words the server won’t take come back to the person', () async {
    api.refuse = const ApiRefused(404, 'not_found', 'That room couldn’t be found.');
    await library.say('r', 'hello');
    expect(await library.watchUnsent('r').first, isEmpty);
    expect(await library.watchReturned('r').first, (text: 'hello', why: 'That room couldn’t be found.'));
    await library.takeReturned('r');
    expect(await library.watchReturned('r').first, isNull);
  });

  test('what was seen stops counting', () async {
    await library.seen((await library.read(Docs.room('r')))!);
    expect(api.read, ['3']);
    expect((await library.read(Docs.rooms))!.rooms.single.unread, 0);
    await library.seen((await library.read(Docs.room('r')))!);
    expect(api.read, ['3']);
  });

  group('pages', () {
    List<String> ids(Thread t) => [for (final m in t.messages) m.id];
    test('fit together with no gaps and nothing twice', () {
      final t = Thread(_page(61, 100))..earlier(_page(21, 60));
      t.newest(_page(64, 103));
      expect(ids(t), [for (var i = 21; i <= 103; i++) '$i']);
      t.earlier(_page(1, 20));
      expect((ids(t).length, t.more), (103, false));
    });
    test('start again when too much was said to join up', () {
      final t = Thread(_page(61, 100))..newest(_page(141, 180));
      expect((ids(t).first, t.more), ('141', true));
    });
    test('drop what was removed', () {
      final t = Thread(_page(1, 5));
      final p = _page(1, 5);
      t.newest(MessagePage(room: p.room, messages: [...p.messages]..removeAt(2), more: false, stamp: 'x'));
      expect(ids(t), ['1', '2', '4', '5']);
    });
  });
}
