import 'dart:async';
import 'dart:io';

import 'package:cs_api/cs_api.dart';
import 'package:flutter_test/flutter_test.dart';

/// Files go to and from storage over real HTTP.
void main() {
  late HttpServer server;
  late Directory folder;
  late Api api;
  late Future<void> Function(HttpRequest) answer;
  setUp(() async {
    HttpOverrides.global = null;
    server = await HttpServer.bind('127.0.0.1', 0);
    server.listen((r) => unawaited(answer(r).catchError((_) {})));
    folder = await Directory.systemTemp.createTemp('files');
    api = Api(base: Uri.parse('http://127.0.0.1:${server.port}/api/v1'), auth: LocalAuth(Uri.parse('http://127.0.0.1:1')));
  });
  tearDown(() async {
    await server.close(force: true);
    await folder.delete(recursive: true);
  });
  FileRef ref(int size) => FileRef(key: 'k', name: 'a.pdf', size: size, url: 'http://127.0.0.1:${server.port}/file');

  test('a file goes up whole, with its type and no sign-in', () async {
    final bytes = List.generate(300000, (i) => i % 251), got = <int>[], seen = <double>[];
    HttpHeaders? headers;
    answer = (r) async {
      headers = r.headers;
      await r.forEach(got.addAll);
      await r.response.close();
    };
    final file = await File('${folder.path}/a.pdf').writeAsBytes(bytes);
    await api.upload(
      Upload(path: 'p', url: ref(0).url, type: 'application/pdf'),
      file,
      onProgress: seen.add,
    );
    expect(got, bytes);
    expect((headers!.value('content-type'), headers!.contentLength, headers!.value('authorization')), ('application/pdf', 300000, null));
    expect(seen.last, 1);
  });

  test('a file comes down whole, and is only there when all of it is', () async {
    final bytes = List.generate(300000, (i) => i % 251), to = File('${folder.path}/kept/a.pdf');
    answer = (r) async {
      r.response
        ..contentLength = bytes.length
        ..add(bytes);
      await r.response.close();
    };
    await api.download(ref(bytes.length), to).timeout(const Duration(seconds: 5));
    expect(await to.readAsBytes(), bytes);

    await to.delete();
    answer = (r) async {
      final socket = await r.response.detachSocket(writeHeaders: false);
      socket.add('HTTP/1.1 200 OK\r\ncontent-length: 300000\r\n\r\nonly this'.codeUnits);
      await socket.flush();
      socket.destroy();
    };
    await expectLater(api.download(ref(bytes.length), to).timeout(const Duration(seconds: 5)), throwsA(isA<ApiOffline>()));
    expect(await to.parent.list().isEmpty, true);

    answer = (r) async {
      r.response.statusCode = 400;
      await r.response.close();
    };
    await expectLater(api.download(ref(1), to), throwsA(isA<ApiRefused>()));
  });
}
