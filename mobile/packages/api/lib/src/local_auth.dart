import 'dart:async';
import 'dart:convert';

import 'package:flutter/foundation.dart';
import 'package:http/http.dart' as http;

import 'auth.dart';

/// Signs in to the local stand-in (`npm run dev:local`), for building and testing with no keys.
/// The name before the @ is the person: chipo@ signs in as user_chipo. Any code works. Never part of a release.
class LocalAuth implements Auth {
  LocalAuth(this.stack, {this.userId}) : assert(!kReleaseMode, 'LocalAuth is for development');

  final Uri stack;
  final _changes = StreamController<String?>.broadcast();
  String? _pending;
  String? _token;

  @override
  String? userId;
  @override
  Stream<String?> get changes => _changes.stream;
  @override
  Future<void> start() async {}

  @override
  Future<String?> token({bool fresh = false}) async {
    if (userId == null) return null;
    if (_token != null && !fresh) return _token;
    try {
      final res = await http.get(stack.replace(path: '/dev/token', queryParameters: {'user': userId})).timeout(const Duration(seconds: 5));
      return _token = (jsonDecode(res.body) as Map)['token'] as String;
    } on Exception {
      throw const AuthOffline();
    }
  }

  @override
  Future<void> sendCode(String email) async => _pending = 'user_${email.split('@').first.trim().toLowerCase()}';

  @override
  Future<void> enterCode(String code) async {
    userId = _pending;
    _token = null;
    _changes.add(userId);
  }

  @override
  Future<void> signOut() async {
    userId = _token = null;
    _changes.add(null);
  }
}
