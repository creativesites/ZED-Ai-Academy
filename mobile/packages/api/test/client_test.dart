import 'dart:async';
import 'dart:convert';

import 'package:cs_api/cs_api.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';

class FakeAuth implements Auth {
  FakeAuth({this.userId = 'u'});
  int made = 0;
  bool offline = false;
  @override
  String? userId;
  @override
  Stream<String?> get changes => const Stream.empty();
  @override
  Future<void> start() async {}
  @override
  Future<String?> token({bool fresh = false}) async {
    if (offline) throw const AuthOffline();
    if (fresh || made == 0) made++;
    return userId == null ? null : 't$made';
  }

  @override
  Future<void> sendCode(String email) async {}
  @override
  Future<void> enterCode(String code) async {}
  @override
  Future<void> signOut() async => userId = null;
}

void main() {
  late List<http.Request> seen;
  Api api(FutureOr<http.Response> Function(http.Request) answer, {Auth? auth}) {
    seen = [];
    return Api(
      base: Uri.parse('https://x.test/api/v1'),
      auth: auth ?? FakeAuth(),
      timeout: const Duration(milliseconds: 60),
      client: MockClient((r) async {
        seen.add(r);
        return answer(r);
      }),
    );
  }

  http.Response json(Object body, [int status = 200]) => http.Response(jsonEncode(body), status, headers: {'content-type': 'application/json; charset=utf-8'});

  test('a dropped connection is tried once more, with the same write key', () async {
    var n = 0;
    final a = api((r) => n++ == 0 ? throw http.ClientException('Connection closed before full header was received') : json({'ok': true}));
    await a.finishLesson('l1');
    expect((seen.length, seen.map((r) => r.headers['Idempotency-Key']).toSet().length), (2, 1));
    seen.clear();
    await expectLater(api((r) => throw http.ClientException('off')).finishLesson('l1'), throwsA(isA<ApiOffline>()));
    expect(seen.length, 2);
  });

  test('an expired token is replaced once, with the same write key', () async {
    final a = api((r) => r.headers['Authorization'] == 'Bearer t1' ? json({'code': 'signed_out', 'message': ''}, 401) : json({'ok': true}));
    await a.finishLesson('l1');
    expect(seen.map((r) => r.headers['Authorization']), ['Bearer t1', 'Bearer t2']);
    expect(seen.map((r) => r.headers['Idempotency-Key']).toSet(), hasLength(1));
  });

  test('still refused after a new token means signed out', () async {
    final a = api((r) => json({'code': 'signed_out', 'message': ''}, 401));
    await expectLater(a.getMe(), throwsA(isA<SignedOut>()));
    expect(seen, hasLength(2));
  });

  test('the server\'s words come through', () async {
    final a = api((r) => json({'code': 'not_found', 'message': 'That course isn’t here.'}, 404));
    await expectLater(
      a.getCourse('c'),
      throwsA(isA<ApiRefused>().having((e) => e.message, 'message', 'That course isn’t here.').having((e) => e.temporary, 'temporary', false)),
    );
  });

  test('no answer, a slow answer and a Wi-Fi sign-in page all read as no connection', () async {
    await expectLater(api((r) => throw http.ClientException('gone')).getMe(), throwsA(isA<ApiOffline>()));
    await expectLater(api((r) => Future.delayed(const Duration(seconds: 1), () => json({}))).getMe(), throwsA(isA<ApiOffline>()));
    await expectLater(api((r) => http.Response('<html>Welcome to the Wi-Fi</html>', 200)).getMe(), throwsA(isA<ApiOffline>()));
    await expectLater(api((r) => json({}), auth: FakeAuth()..offline = true).getMe(), throwsA(isA<ApiOffline>()));
  });

  test('the version check needs no sign-in, and nothing else goes out without one', () async {
    final a = api((r) => json({'minVersion': '0.1.0', 'selling': true, 'gateway': false, 'liveClass': false}), auth: FakeAuth(userId: null));
    expect((await a.getConfig(channel: 'direct')).selling, true);
    expect(seen.single.url.toString(), 'https://x.test/api/v1/config?channel=direct');
    await expectLater(a.getMe(), throwsA(isA<SignedOut>()));
    expect(seen, hasLength(1));
  });

  test('values this app has never heard of don\'t break it', () {
    expect(PaymentStatus.parse('refunded'), PaymentStatus.unknown);
    final p = PaymentMethod.parse('newWallet');
    expect(p, PaymentMethod.unknown);
  });
}
