import 'package:cs_api/cs_api.dart';
import 'package:cs_design/cs_design.dart';
import 'package:cs_frame/cs_frame.dart';
import 'package:cs_frame/testing.dart';
import 'package:cs_learn/src/router.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:integration_test/integration_test.dart';

/// A student talks to their teacher, with and without a connection.
void main() {
  IntegrationTestWidgetsFlutterBinding.ensureInitialized();
  testWidgets('messages', (t) async {
    final s = Stage(t)..size(390, 844);
    addTearDown(() => Device.choosing = null);
    final teacher = apiAs('user_teacher'), run = DateTime.now().millisecondsSinceEpoch % 100000;
    final room = await teacher.addRoom('org_kapiri', RoomDraft(name: 'Stall $run', about: 'How to set out your stall.'));
    for (var i = 1; i <= 60; i++) {
      await teacher.sendMessage(room.id, MessageDraft(text: i == 60 ? 'What sells best at your stall?' : 'Old message $i', uploads: const []));
    }

    await s.open(
      (session) => CsApp(session: session, name: 'CS Learn', welcome: '', router: studentRouter),
      store: 'talk_$run',
    );
    await s.signIn('chipo');
    await s.tap('Messages');
    await s.reach(find.text('Stall $run'));
    await s.see(find.text('60'));
    await s.shot('m1-rooms');
    await s.tap('Stall $run');
    await s.see(find.text('What sells best at your stall?'));
    await s.shot('m2-room');

    // Say something, and answer something.
    await s.type('message', 'Chitenge. Look: https://example.com/stall.');
    await s.tap(find.byTooltip('Send'));
    await s.see(find.textContaining('Chitenge. Look'));
    await s.gone(find.text('Not sent yet'));
    await s.tap('What sells best at your stall?');
    await s.shot('m3-options');
    await s.tap('Reply');
    await s.type('message', 'And scarves, before a holiday.');
    await s.shot('m4-replying');
    await s.tap(find.byTooltip('Send'));
    await s.see(find.text('And scarves, before a holiday.'));
    await s.gone(find.text('Not sent yet'));

    // A photo.
    Device.choosing = () async => [await s.photo('My stall on Friday', name: 'Stall.png')];
    await s.tap(find.byTooltip('Add a photo or file'));
    await s.see(find.text('Stall.png'));
    await s.tap(find.byTooltip('Send'));
    await s.see(find.byType(SentFile));

    // The teacher answers while the room is open.
    final page = await teacher.openRoom(room.id);
    expect(
      [for (final m in page.messages.reversed.take(3)) (m.text, m.replyTo?.text, m.files.length)],
      [('', null, 1), ('And scarves, before a holiday.', 'What sells best at your stall?', 0), ('Chitenge. Look: https://example.com/stall.', null, 0)],
    );
    await teacher.sendMessage(
      room.id,
      MessageDraft(text: 'Put the scarves at the front.', replyTo: page.messages[page.messages.length - 2].id, uploads: const []),
    );
    await s.see(find.text('Put the scarves at the front.'));
    await t.pump(const Duration(seconds: 1));
    await s.shot('m5-answered');

    // Older ones come as they are needed, and nothing jumps when something new is said.
    for (var i = 0; i < 40 && find.textContaining('How to set out').hitTestable().evaluate().isEmpty; i++) {
      await t.drag(find.byType(ListView).last, const Offset(0, 500), warnIfMissed: false);
      await t.pump(const Duration(milliseconds: 150));
    }
    await s.see(find.text('How to set out your stall.\nEveryone at Kapiri Business School can read this.'));
    await s.shot('m6-top');
    await teacher.sendMessage(room.id, const MessageDraft(text: 'See you at six.', uploads: []));
    await s.see(find.text('New messages'));
    expect(find.text('Old message 1'), findsOneWidget);
    await s.tap('New messages');
    await s.see(find.text('See you at six.'));

    // No connection: it waits, and goes by itself.
    s.wire.on = false;
    await s.type('message', 'I will be there.');
    await s.tap(find.byTooltip('Send'));
    await s.see(find.text('Not sent yet'));
    await s.shot('m7-offline');
    s.wire.on = true;
    s.session.library!.send().ignore();
    await s.gone(find.text('Not sent yet'));
    expect((await teacher.openRoom(room.id)).messages.last.text, 'I will be there.');

    // Remove it again.
    await s.tap('I will be there.');
    await s.tap('Remove');
    await s.tap(find.text('Remove'));
    await s.gone(find.text('I will be there.'));
    expect((await teacher.openRoom(room.id)).messages.last.text, 'See you at six.');

    // What was typed stays when leaving, and everything has been read.
    await s.type('message', 'Half a thought');
    await s.tap(find.byTooltip('Back'));
    await s.see(find.text('Stall $run'));
    await t.pump(const Duration(seconds: 1));
    expect(
      [
        for (final r in (await apiAs('user_chipo').getRooms()).rooms)
          if (r.id == room.id) r.unread,
      ],
      [0],
    );
    s.size(1200, 780, dark: true);
    await s.tap('Stall $run');
    await s.see(find.text('Half a thought'));
    await t.pump(const Duration(seconds: 1));
    await s.shot('m8-wide-dark');
    s.size(390, 844);
    t.platformDispatcher.textScaleFactorTestValue = 1.6;
    await t.pump(const Duration(seconds: 1));
    await s.shot('m9-large');
    t.platformDispatcher.clearTextScaleFactorTestValue();
    expect(t.takeException(), isNull);
  });
}
