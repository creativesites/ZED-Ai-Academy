import 'dart:async';

import 'package:cs_api/cs_api.dart';
import 'package:cs_data/cs_data.dart';
import 'package:cs_design/cs_design.dart';

import 'app.dart';
import 'session.dart';

/// Shows the saved copy of something at once, then gets the latest. Every screen with server data uses it,
/// so loading, no connection and refusals look the same everywhere.
class DocView<T> extends StatefulWidget {
  const DocView({required this.doc, required this.builder, this.pull = true, super.key});
  final Doc<T> doc;
  final Widget Function(BuildContext context, T value, Future<void> Function() refresh) builder;

  /// Pull down to refresh. The builder must give something that scrolls.
  final bool pull;

  @override
  State<DocView<T>> createState() => _DocViewState<T>();
}

class _DocViewState<T> extends State<DocView<T>> {
  StreamSubscription<T?>? _watching;
  Session? _session;
  T? _value;
  bool _read = false, _loading = false;
  Object? _problem;
  Timer? _again;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    final session = context.session;
    if (_session == session) return;
    _session?.woke.removeListener(_refresh);
    _session = session..woke.addListener(_refresh);
    _start();
  }

  @override
  void didUpdateWidget(DocView<T> old) {
    super.didUpdateWidget(old);
    if (old.doc != widget.doc) _start();
  }

  void _start() {
    _watching?.cancel();
    _value = null;
    _read = false;
    _problem = null;
    final library = _session?.library;
    if (library == null) return;
    _watching = library.watch(widget.doc).listen((v) {
      if (mounted) {
        setState(() {
          _value = v;
          _read = true;
        });
      }
    });
    _refresh();
  }

  Future<void> _refresh() async {
    final library = _session?.library, doc = widget.doc;
    if (library == null) return;
    if (mounted) setState(() => _loading = true);
    Object? problem;
    try {
      await library.refresh(doc);
    } on Exception catch (e) {
      problem = e;
    }
    if (!mounted || widget.doc != doc) return;
    setState(() {
      _loading = false;
      _problem = problem;
    });
    // Nobody should have to notice that the connection is back.
    _again?.cancel();
    if (problem is ApiOffline) _again = Timer(const Duration(seconds: 12), () => mounted && TickerMode.valuesOf(context).enabled ? _refresh() : null);
  }

  @override
  void dispose() {
    _again?.cancel();
    _watching?.cancel();
    _session?.woke.removeListener(_refresh);
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final value = _value, problem = _problem;
    final refused = problem is ApiRefused && (problem.status == 403 || problem.status == 404);
    if (value == null || refused) {
      if (problem == null || !_read) return _loading || !_read ? const _Waiting() : const SizedBox.shrink();
      return Empty(
        switch (problem) {
          ApiOffline() => 'You’re offline',
          SignedOut() => 'Sign in again',
          _ => refused ? 'You can’t open this' : 'This didn’t load',
        },
        body: switch (problem) {
          ApiOffline() => 'This hasn’t been saved on this device yet. Connect to the internet to see it.',
          SignedOut() => 'You’ve been signed out. Sign in to carry on.',
          _ => '$problem',
        },
        action: problem is SignedOut
            ? Btn('Sign in', onTap: () => signOut(context))
            : refused
            ? null
            : Btn.quiet('Try again', busy: _loading, onTap: _refresh),
      );
    }
    final note = switch (problem) {
      null => null,
      ApiOffline() => 'Offline. This is what was saved.',
      SignedOut() => 'Sign out and in again to get the latest.',
      _ => 'Couldn’t get the latest.',
    };
    final body = widget.builder(context, value, _refresh);
    return Column(
      children: [
        AnimatedSize(
          duration: context.move,
          child: note == null
              ? const SizedBox(width: double.infinity)
              : Container(
                  width: double.infinity,
                  color: context.tones.soft,
                  padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 9),
                  child: Text(
                    note,
                    style: context.text.bodySmall!.copyWith(color: context.tones.sub),
                    textAlign: TextAlign.center,
                  ),
                ),
        ),
        Expanded(
          child: widget.pull ? RefreshIndicator(onRefresh: _refresh, color: context.tones.ink, backgroundColor: context.tones.panel, child: body) : body,
        ),
      ],
    );
  }
}

/// Nothing for a moment, then a quiet spinner, so quick loads don't flash.
class _Waiting extends StatelessWidget {
  const _Waiting();
  @override
  Widget build(BuildContext context) => Center(
    child: TweenAnimationBuilder<double>(
      tween: Tween(begin: 0, end: 1),
      duration: const Duration(milliseconds: 700),
      builder: (_, v, child) => Opacity(opacity: v < .5 ? 0 : (v - .5) * 2, child: child),
      child: Semantics(
        label: 'Loading',
        child: SizedBox.square(dimension: 26, child: CircularProgressIndicator(strokeWidth: 2.5, color: context.tones.sub)),
      ),
    ),
  );
}

/// Runs something that needs the server, and says so in plain words when it fails. True when it worked.
Future<bool> attempt(BuildContext context, Future<void> Function() work) async {
  try {
    await work();
    return true;
  } on Exception catch (e) {
    if (context.mounted) say(context, e is ApiRefused || e is ApiOffline || e is SignedOut || e is AuthProblem ? '$e' : 'Something went wrong. Try again.');
    return false;
  }
}

/// Asks before something that can't be undone.
Future<bool> askFirst(BuildContext context, String title, String body, {required String yes}) async =>
    await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        backgroundColor: context.tones.panel,
        title: Text(title, style: context.text.titleLarge),
        content: Text(body, style: context.text.bodyMedium),
        actions: [
          Btn.quiet(yes, onTap: () => Navigator.pop(context, true)),
          Btn('Keep it', onTap: () => Navigator.pop(context, false)),
        ],
      ),
    ) ??
    false;
