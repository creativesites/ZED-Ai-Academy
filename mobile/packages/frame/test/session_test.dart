import 'dart:io';

import 'package:cs_data/cs_data.dart';
import 'package:cs_frame/cs_frame.dart';
import 'package:cs_sample/cs_sample.dart';
import 'package:drift/native.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  test('a sign-in that runs out keeps what is on the device, and signing out removes it', () async {
    final folder = Directory.systemTemp.createTempSync();
    addTearDown(() => folder.deleteSync(recursive: true));
    TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger.setMockMethodCallHandler(
      const MethodChannel('plugins.flutter.io/path_provider'),
      (_) async => folder.path,
    );
    final store = Store(NativeDatabase.memory()), auth = SampleAuth('chipo');
    final session = Session(
      auth: auth,
      store: store,
      api: SampleApi(teaching: false, auth: auth),
      version: '0.1.0',
    );
    Future<void> settle() => Future<void>.delayed(const Duration(milliseconds: 50));
    await session.open();
    await settle();
    await store.writeDoc('chipo', 'kept', {'a': 1});

    await auth.signOut(); // as Clerk reports a session that has ended
    await settle();
    expect(session.library, isNull);
    expect(await store.readDoc('chipo', 'kept'), isNotNull);

    await auth.enterCode('');
    await settle();
    await session.leave();
    expect(await store.readDoc('chipo', 'kept'), isNull);
    session.dispose();
    await store.close();
  });
}
