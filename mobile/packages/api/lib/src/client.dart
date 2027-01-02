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
    var fresh = false, dropped = false;
    while (true) {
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
        // Servers close connections nobody has used for a while, and that only shows when the next request is sent.
        // The write key makes a second try safe.
        if (dropped) throw const ApiOffline();
        dropped = true;
        continue;
      } on FormatException {
        // Not our server: a Wi-Fi sign-in page, or a gateway error.
        throw const ApiOffline();
      }

      if (response.statusCode == 200 && json is Map<String, dynamic>) return json;
      if (response.statusCode == 401) {
        // The token may have just run out. Get a new one, once.
        if (fresh) throw const SignedOut();
        fresh = true;
        continue;
      }
      final said = json is Map<String, dynamic> ? json : const <String, dynamic>{};
      throw ApiRefused(response.statusCode, '${said['code'] ?? 'unknown'}', '${said['message'] ?? 'Something went wrong. Try again in a moment.'}');
    }
  }

  // ---- Files ----

  /// Sends a file to the place [startUpload] gave. [onProgress] goes from 0 to 1.
  Future<void> upload(Upload to, File from, {void Function(double)? onProgress}) => _moving((alive, abort) async {
    final size = await from.length();
    final request = http.AbortableStreamedRequest('PUT', Uri.parse(to.url), abortTrigger: abort)
      ..headers['Content-Type'] = to.type
      ..contentLength = size;
    var sent = 0;
    unawaited(
      request.sink
          .addStream(
            from.openRead().map((part) {
              alive();
              sent += part.length;
              onProgress?.call(size == 0 ? 1 : sent / size);
              return part;
            }),
          )
          .then((_) => request.sink.close(), onError: (Object _) => request.sink.close()),
    );
    final response = await _http.send(request);
    await response.stream.drain<void>();
    _checkFile(response.statusCode);
  });

  /// Gets a file. [to] only exists once all of it has arrived.
  Future<void> download(FileRef file, File to, {void Function(double)? onProgress}) => _moving((alive, abort) async {
    final response = await _http.send(http.AbortableRequest('GET', Uri.parse(file.url), abortTrigger: abort));
    _checkFile(response.statusCode);
    final size = response.contentLength ?? file.size;
    await to.parent.create(recursive: true);
    final part = File('${to.path}.part'), out = part.openWrite();
    var got = 0;
    try {
      await out.addStream(
        response.stream.map((bytes) {
          alive();
          got += bytes.length;
          if (size > 0) onProgress?.call((got / size).clamp(0, 1));
          return bytes;
        }),
      );
      await out.close();
    } on Object {
      await out.close().catchError((_) {});
      await part.delete().catchError((_) => part);
      rethrow;
    }
    await part.rename(to.path);
  });

  static void _checkFile(int status) {
    if (status == 200) return;
    throw ApiRefused(status, 'file', status == 413 ? 'This file is too big. The most is 50 MB.' : 'The file didn’t go through. Go back, then try again.');
  }

  /// A slow connection may take as long as it needs, but one that has stopped is given up on.
  Future<void> _moving(Future<void> Function(void Function() alive, Future<void> abort) work) async {
    final stopped = Completer<void>();
    Timer? wait;
    void alive() {
      wait?.cancel();
      if (!stopped.isCompleted) wait = Timer(const Duration(seconds: 40), stopped.complete);
    }

    alive();
    try {
      await work(alive, stopped.future);
    } on SocketException {
      throw const ApiOffline();
    } on http.ClientException {
      throw const ApiOffline();
    } finally {
      wait?.cancel();
    }
  }
}
