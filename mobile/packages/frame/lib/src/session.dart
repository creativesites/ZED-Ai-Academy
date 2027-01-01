import 'dart:async';

import 'package:cs_api/cs_api.dart';
import 'package:cs_data/cs_data.dart';
import 'package:flutter/widgets.dart';

import 'phone.dart';
import 'reminders.dart';

/// Where the app talks to. Set with `--dart-define`; see docs/APPS.md.
abstract final class Env {
  static const api = String.fromEnvironment('CS_API', defaultValue: 'https://learn.creativesites.site/api/v1');
  static const clerkKey = String.fromEnvironment('CS_CLERK_KEY');

  /// The address of the local stand-in, for building with no keys. Never set in a release.
  static const localStack = String.fromEnvironment('CS_LOCAL');

  /// `direct` when the app is not from Google's or Apple's store.
  static const channel = String.fromEnvironment('CS_CHANNEL', defaultValue: 'store');

  /// A made-up academy inside the app, for trying it with no server and no account. Never set for a store.
  static const sample = bool.fromEnvironment('CS_SAMPLE');

  static Auth auth() => localStack.isNotEmpty
      ? LocalAuth(Uri.parse(localStack))
      : clerkKey.isNotEmpty
      ? ClerkAuth(clerkKey)
      : throw StateError('Set CS_CLERK_KEY, or CS_LOCAL for the local stand-in. See docs/APPS.md.');
}

/// Who is using the app, and what they have.
class Session extends ChangeNotifier with WidgetsBindingObserver {
  Session({required this.auth, required this.store, required this.api, required this.version, this.phone = const Phone(), this.teaching = false});
  final Auth auth;
  final Store store;
  final Api api;
  final String version;
  final Phone phone;

  /// The academy app.
  final bool teaching;
  late final Reminders reminders = Reminders(this, teaching: teaching);

  Library? _library;
  AppConfig? config;

  /// Null when signed out.
  Library? get library => _library;

  /// Reads who was here last. Quick, and needs no connection.
  Future<void> open() async {
    WidgetsBinding.instance.addObserver(this);
    final saved = await store.readDoc('', 'config');
    if (saved != null) config = AppConfig.fromJson(saved);
    final last = await store.lastUser();
    if (last != null) _enter(last);
    if (phone.canRemind) reminders;
    auth.changes.listen(_changed);
    unawaited(_settle());
    _timer = Timer.periodic(const Duration(seconds: 30), (_) => _library?.send());
  }

  Timer? _timer;

  Future<void> _settle() async {
    unawaited(_loadConfig());
    try {
      await auth.start();
      await _changed(auth.userId);
    } on Exception {
      // No connection yet. What is saved stays open, and requests ask again.
    }
  }

  Future<void> _loadConfig() async {
    try {
      config = await api.getConfig(channel: Env.channel);
      await store.writeDoc('', 'config', config!.toJson());
      notifyListeners();
    } on Exception {
      // The last known answer is good enough.
    }
  }

  Future<void> _changed(String? id) async {
    if (id == _library?.userId) return;
    await store.setLastUser(id);
    if (id == null) {
      // A sign-in that ran out lands here too. What they had stays, unsent work included,
      // for when they sign in again. Only leave() removes it.
      _library = null;
    } else {
      _enter(id);
    }
    notifyListeners();
  }

  /// Signs out, and removes what this person had on the device.
  Future<void> leave() async {
    final who = _library?.userId;
    if (auth.userId != null) await auth.signOut();
    await _changed(null);
    if (who == null) return;
    await store.forget(who);
    await Files(api, who).forget();
  }

  void _enter(String id) {
    _library = Library(api: api, store: store, userId: id);
    unawaited(_library!.send());
  }

  bool get mustUpdate => config != null && _older(version, config!.minVersion);
  static bool _older(String a, String b) {
    List<int> parts(String s) => [for (final p in s.split('.')) int.tryParse(p) ?? 0, 0, 0, 0];
    final x = parts(a), y = parts(b);
    for (var i = 0; i < 3; i++) {
      if (x[i] != y[i]) return x[i] < y[i];
    }
    return false;
  }

  /// Counts up when the app comes back to the front, so open screens can look for news.
  final woke = ValueNotifier(0);

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state != AppLifecycleState.resumed) return;
    woke.value++;
    unawaited(_library?.send());
    unawaited(_loadConfig());
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _timer?.cancel();
    if (phone.canRemind) reminders.dispose();
    woke.dispose();
    super.dispose();
  }

  static Session of(BuildContext context) => context.dependOnInheritedWidgetOfExactType<SessionScope>()!.notifier!;
}

class SessionScope extends InheritedNotifier<Session> {
  const SessionScope({required Session session, required super.child, super.key}) : super(notifier: session);
}

extension Mine on BuildContext {
  Session get session => Session.of(this);
  Library get library => session.library!;
}
