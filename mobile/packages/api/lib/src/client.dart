import 'dart:async';
import 'dart:convert';
import 'dart:io';

import 'package:http/http.dart' as http;
import 'package:uuid/uuid.dart';

import 'api.g.dart';
import 'auth.dart';

/// The request reached the server, and it said no. [message] can be shown as it is.
class ApiRefused implements Exception {
  const ApiRefused(this.status, this.code, this.message);
  final int status;
  final String code, message;

  /// Worth sending again later, unchanged.
  bool get temporary => status >= 500 || status == 429 || code == 'still_working';
  @override
  String toString() => message;
}

/// It never got an answer. It may or may not have arrived, so a retry must use the same key.
class ApiOffline implements Exception {
  const ApiOffline();
  @override
  String toString() => 'No connection. Check your internet and try again.';
}

class SignedOut implements Exception {
  const SignedOut();
  @override
  String toString() => 'Sign in to carry on.';
}

class Api extends ApiMethods {
  Api({required this.base, required this.auth, http.Client? client, this.timeout = const Duration(seconds: 25)}) : _http = client ?? http.Client();

  /// Ends with `/api/v1`.
  final Uri base;
  final Auth auth;
  final Duration timeout;
  final http.Client _http;
  static const _uuid = Uuid();

  @override
  Future<Map<String, dynamic>> send(String method, String path, {Map<String, String>? query, Map<String, dynamic>? body, String? key}) async {
    // One key for all tries of this write.
    final writeKey = method == 'GET' ? null : key ?? _uuid.v4();
    final isPublic = path == '/config';
    for (var fresh = false; ; fresh = true) {
      final String? token;
      try {
        token = isPublic ? null : await auth.token(fresh: fresh);
      } on AuthOffline {
        throw const ApiOffline();
      } on AuthProblem {
        throw const SignedOut();
      }
      if (token == null && !isPublic) throw const SignedOut();
      final request = http.Request(method, base.replace(path: '${base.path}$path', queryParameters: query == null || query.isEmpty ? null : query))
        ..headers['Accept'] = 'application/json';
      if (token != null) request.headers['Authorization'] = 'Bearer $token';
      if (writeKey != null) request.headers['Idempotency-Key'] = writeKey;
      if (body != null) {
        request.headers['Content-Type'] = 'application/json';
        request.body = jsonEncode(body);
      }

      final http.Response response;
      final Object? json;
      try {
        response = await http.Response.fromStream(await _http.send(request).timeout(timeout)).timeout(timeout);
        json = jsonDecode(utf8.decode(response.bodyBytes));
      } on TimeoutException {
        throw const ApiOffline();
      } on SocketException {
        throw const ApiOffline();
      } on http.ClientException {
        throw const ApiOffline();
      } on FormatException {
        // Not our server: a Wi-Fi sign-in page, or a gateway error.
        throw const ApiOffline();
      }

      if (response.statusCode == 200 && json is Map<String, dynamic>) return json;
      if (response.statusCode == 401) {
        // The token may have just run out. Get a new one, once.
        if (!fresh) continue;
        throw const SignedOut();
      }
      final said = json is Map<String, dynamic> ? json : const <String, dynamic>{};
      throw ApiRefused(response.statusCode, '${said['code'] ?? 'unknown'}', '${said['message'] ?? 'Something went wrong. Try again in a moment.'}');
    }
  }
}
