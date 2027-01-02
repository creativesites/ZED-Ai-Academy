import 'dart:io';

import 'package:cs_api/cs_api.dart';
import 'package:cs_data/cs_data.dart';
import 'package:flutter_test/flutter_test.dart';

class _Api extends ApiMethods implements Api {
  int fetched = 0;
  bool online = true;
  @override
  Future<void> download(FileRef file, File to, {void Function(double)? onProgress}) async {
    fetched++;
    await Future<void>.delayed(const Duration(milliseconds: 20));
    if (!online) throw const ApiOffline();
    await to.parent.create(recursive: true);
    await to.writeAsString('hello');
  }

  @override
  dynamic noSuchMethod(Invocation i) => super.noSuchMethod(i);
}

void main() {
  late Directory root;
  late _Api api;
  setUp(() async {
    root = await Directory.systemTemp.createTemp('kept');
    Files.root = () async => root;
    api = _Api();
  });
  tearDown(() => root.delete(recursive: true));
  const ref = FileRef(key: 'abc', name: '../My/notes 1.pdf', size: 5, url: 'x');

  test('a file is fetched once, then opens with no connection', () async {
    final files = Files(api, 'u');
    api.online = false;
    await expectLater(files.get(ref), throwsA(isA<ApiOffline>()));
    api.online = true;
    final both = await Future.wait([files.get(ref), files.get(ref)]).timeout(const Duration(seconds: 2));
    expect((api.fetched, both.first.path == both.last.path), (2, true));
    api.online = false;
    expect(await (await files.get(ref)).readAsString(), 'hello');
    expect(both.first.path, '${root.path}/people/u/kept/abc/__My_notes 1.pdf');
    expect(await files.size(), 5);
    await files.clear();
    expect(await files.kept(ref), isNull);
  });

  test('a file waiting to be sent is copied, found again, and let go', () async {
    final files = Files(api, 'u'), photo = await File('${root.path}/cache.jpg').writeAsString('photo');
    final held = await files.hold(photo, 'Photo.jpg', of: 'h1');
    await photo.delete();
    final short = Files.shortOf(held);
    expect(await (await files.held(short))!.readAsString(), 'photo');
    await files.letGo(of: 'h1');
    expect(await files.held(short), isNull);
    await files.hold(await File('${root.path}/b.jpg').writeAsString('b'), 'b.jpg', of: 'h2');
    await files.forget();
    expect(await Directory('${root.path}/people/u').exists(), false);
  });
}
