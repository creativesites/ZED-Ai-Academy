import 'package:cs_academy/src/router.dart';
import 'package:cs_api/cs_api.dart';
import 'package:cs_frame/cs_frame.dart';
import 'package:cs_frame/testing.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:integration_test/integration_test.dart';

/// A teacher makes a room for a group, writes in it, and removes a message.
void main() {
  IntegrationTestWidgetsFlutterBinding.ensureInitialized();
  testWidgets('messages', (t) async {
    final s = Stage(t)..size(390, 844);
    final chipo = apiAs('user_chipo'), paul = apiAs('user_paul'), name = 'Market ${DateTime.now().millisecondsSinceEpoch % 100000}';
    await s.open(
      (session) => CsApp(session: session, name: 'CS Learn Academy', welcome: '', router: academyRouter),
      store: 'talk_$name',
    );
    await s.signIn('teacher');
    await s.tap('Messages');
    await s.see(find.text('Evening group'));
    await s.shot('n1-rooms');
    await s.tap(find.byTooltip('Make a room'));
    await s.type('room-name', name);
    await s.type('room-about', 'Who is going where');
    await s.tap(find.text('Everyone'));
    await s.tap(find.textContaining('Evening group,'));
    await s.shot('n2-make');
    await s.tap('Save');
    await s.see(find.text('Nobody has written here yet. You can be first.'));
    await s.shot('n3-empty');
    await s.type('message', 'Who can bring a table on Saturday?');
    await s.tap(find.byTooltip('Send'));
    await s.see(find.text('Who can bring a table on Saturday?'));
    await s.gone(find.text('Not sent yet'));

    final room = (await chipo.getRooms()).rooms.firstWhere((r) => r.name == name);
    expect((room.group, room.unread), ('Evening group', 1));
    expect((await paul.getRooms()).rooms.where((r) => r.name == name), isEmpty);
    await chipo.sendMessage(room.id, const MessageDraft(text: 'I can.', uploads: []));
    await chipo.sendMessage(room.id, const MessageDraft(text: 'Buy my cousin’s phone, very cheap!!', uploads: []));
    await s.see(find.textContaining('very cheap'));
    await s.shot('n4-talk');
    await s.tap(find.textContaining('very cheap'));
    await s.tap('Remove');
    await s.tap(find.text('Remove'));
    await s.gone(find.textContaining('very cheap'));
    expect((await chipo.openRoom(room.id)).messages.last.text, 'I can.');

    await s.tap(find.byTooltip('Change this room'));
    await s.type('room-name', '$name again');
    await s.tap('Save');
    await s.tap(find.byTooltip('Back'));
    await s.see(find.text('$name again'));
    s.size(1200, 780, dark: true);
    await t.pump(const Duration(seconds: 1));
    await s.shot('n5-wide-dark');
    expect(t.takeException(), isNull);
  });
}
