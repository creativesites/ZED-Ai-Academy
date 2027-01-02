import 'dart:async';
import 'dart:convert';
import 'dart:io';
import 'dart:math';

import 'package:clerk_auth/clerk_auth.dart' as clerk;
import 'package:flutter_secure_storage/flutter_secure_storage.dart';

import 'auth.dart';

/// Email codes only for now: nothing to remember, and the same on every platform.
class ClerkAuth implements Auth {
  ClerkAuth(String publishableKey, {clerk.Persistor? store})
    : _clerk = clerk.Auth(
        config: clerk.AuthConfig(
          publishableKey: publishableKey,
          persistor: store ?? _SecureStore(),
          sessionTokenPolling: false,
          telemetryPeriod: Duration.zero,
        ),
      );

  final clerk.Auth _clerk;
  final _changes = StreamController<String?>.broadcast();
  bool _signingUp = false;

  @override
  String? userId;

  @override
  Stream<String?> get changes => _changes.stream;

  void _update() {
    final now = _clerk.user?.id;
    if (now == userId) return;
    userId = now;
    _changes.add(now);
  }

  Future<T> _run<T>(Future<T> Function() work) async {
    try {
      return await work();
    } on clerk.ClerkError catch (e) {
      if (_isOffline(e)) throw const AuthOffline();
      throw AuthProblem(e.errors?.errorMessage ?? 'That didn\'t work. Try again.');
    } on SocketException {
      throw const AuthOffline();
    } on TimeoutException {
      throw const AuthOffline();
    }
  }

  static bool _isOffline(clerk.ClerkError e) =>
      e.code == clerk.ClerkErrorCode.externalError && RegExp('Socket|Timeout|Client(Exception)?|HandshakeException').hasMatch('${e.argument}');

  @override
  Future<void> start() async {
    await _clerk.initialize();
    _update();
  }

  @override
  Future<String?> token({bool fresh = false}) async {
    if (userId == null) return null;
    return _run(() async {
      if (fresh) await _clerk.refreshClient();
      _update();
      if (userId == null) return null;
      return (await _clerk.sessionToken()).jwt;
    });
  }

  @override
  Future<void> sendCode(String email) async {
    final address = email.trim().toLowerCase();
    await _run(() async {
      // Start clean, so a half-finished try with another address can't get in the way.
      if (_clerk.isSigningIn || _clerk.isSigningUp) await _clerk.resetClient();
      _signingUp = false;
      try {
        await _clerk.attemptSignIn(strategy: clerk.Strategy.emailCode, identifier: address);
      } on clerk.ClerkError catch (e) {
        // New here. The person never has to know whether they are signing in or up.
        if (!'${e.errors?.errors?.map((x) => x.code)}'.contains('form_identifier_not_found')) rethrow;
        _signingUp = true;
        await _clerk.attemptSignUp(strategy: clerk.Strategy.emailCode, emailAddress: address);
        // The website's accounts have passwords, so Clerk won't finish the account without one, even with
        // the right code. The apps sign in by code, so this one is never typed. "Forgot password" replaces it.
        if (_clerk.signUp?.missingFields.contains(clerk.Field.password) ?? false) {
          final password = _unguessable();
          await _clerk.attemptSignUp(strategy: clerk.Strategy.emailCode, password: password, passwordConfirmation: password);
        }
      }
      final waiting = _signingUp ? _clerk.signUp?.isVerifying(clerk.Strategy.emailCode) ?? false : _clerk.signIn != null;
      if (!waiting) throw const AuthProblem('A code couldn\'t be sent to that address. Try signing up on the website.');
    });
  }

  static String _unguessable() {
    final random = Random.secure();
    // One of each kind first, in case the settings ever ask for them.
    return 'aA1!${base64Url.encode([for (var i = 0; i < 24; i++) random.nextInt(256)])}';
  }

  @override
  Future<void> enterCode(String code) async {
    await _run(() async {
      if (_signingUp) {
        await _clerk.attemptSignUp(strategy: clerk.Strategy.emailCode, code: code);
      } else {
        await _clerk.attemptSignIn(strategy: clerk.Strategy.emailCode, code: code);
      }
    });
    _update();
    if (userId == null) throw const AuthProblem('That code didn\'t work. Check it, or send a new one.');
  }

  @override
  Future<void> signOut() async {
    await _run(_clerk.signOut);
    _update();
  }
}

/// Keeps the sign-in in the phone's or computer's own secure storage, never in a plain file.
class _SecureStore implements clerk.Persistor {
  static const _storage = FlutterSecureStorage();
  static const _prefix = 'cs.clerk.';

  @override
  Future<void> initialize() async {}
  @override
  void terminate() {}

  @override
  Future<T?> read<T>(String key) async {
    final saved = await _storage.read(key: '$_prefix$key');
    if (saved == null) return null;
    final value = jsonDecode(saved);
    return value is T ? value : null;
  }

  @override
  Future<void> write<T>(String key, T value) => _storage.write(key: '$_prefix$key', value: jsonEncode(value));
  @override
  Future<void> delete(String key) => _storage.delete(key: '$_prefix$key');
}
