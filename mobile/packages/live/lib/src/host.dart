import 'dart:async';

import 'package:cs_api/cs_api.dart';
import 'package:cs_data/cs_data.dart';
import 'package:cs_design/cs_design.dart';
import 'package:cs_frame/cs_frame.dart';

import 'call.dart';
import 'classroom.dart';

/// Keeps a class going while its person looks at something else in the app.
class LiveHost extends ChangeNotifier {
  LiveHost({this.newCall});

  /// Tests give their own.
  final Call Function()? newCall;

  Classroom? _current;
  Classroom? get current => _current;

  /// Where to go back to.
  String _path = '';
  int _showing = 0;

  /// The class with this key, carrying on if it is the one already open.
  Classroom enter(
    BuildContext context, {
    required String classKey,
    required bool teaching,
    required String title,
    required String academyId,
    required String path,
  }) {
    final now = _current;
    if (now != null && now.classKey == classKey) return now;
    _letGo?.call();
    unawaited(now?.close());
    _path = path;
    final room = _current = Classroom(
      api: context.session.api,
      meId: context.library.userId,
      classKey: classKey,
      teaching: teaching,
      title: title,
      academyId: academyId,
      call: newCall?.call(),
    );
    _keepListsRight(room, context.library);
    _keepGoing(room, context.session.phone);
    scheduleMicrotask(_tell);
    return room;
  }

  /// The lists that lead here say whether a class is on. They should change when it does.
  void _keepListsRight(Classroom room, Library library) {
    ClassTimeState? before;
    room.addListener(() {
      final now = room.live?.time.state;
      if (now == before) return;
      final first = before == null;
      before = now;
      if (first) return;
      final Future<Object?> look = room.teaching ? library.refresh(Docs.today(room.academyId)) : library.refresh(Docs.timetable);
      unawaited(look.then((_) {}, onError: (Object _) {}));
    });
  }

  /// While the class is on, its sound carries on with the phone locked or another app open.
  void _keepGoing(Classroom room, Phone phone) {
    // 0 is not kept, 1 is kept to listen, 2 is kept to speak too.
    var kept = 0;
    void look() {
      final want = room != _current || !room.on || room.call.state == CallState.off
          ? 0
          : room.call.mic
          ? 2
          : 1;
      // A microphone turned off again needs no change, and the phone may be locked, when changes aren't allowed.
      if (want == kept || (want == 1 && kept == 2)) return;
      // Android closes an app that asks for this from the background. Coming back looks again.
      final app = WidgetsBinding.instance.lifecycleState;
      if (want != 0 && (app == AppLifecycleState.paused || app == AppLifecycleState.hidden)) return;
      kept = want;
      final Future<void> done = want == 0
          ? phone.letGo()
          : phone.keep(
              title: room.title,
              body: room.teaching
                  ? 'You’re teaching. The sound carries on when the phone is locked.'
                  : 'You’re in class. The sound carries on when the phone is locked.',
              path: _path,
              mic: want == 2,
            );
      unawaited(done.catchError((Object e) => debugPrint('Could not keep the class going: $e')));
    }

    room.addListener(look);
    _letGo = () {
      if (kept != 0) unawaited(phone.letGo().catchError((Object _) {}));
      kept = 0;
    };
  }

  VoidCallback? _letGo;

  Future<void> leave() async {
    final room = _current;
    _letGo?.call();
    _current = null;
    _tell();
    await room?.close();
  }

  void _shown(int by) {
    _showing += by;
    scheduleMicrotask(_tell);
  }

  /// Pages come and go while the app is closing.
  bool _gone = false;
  void _tell() {
    if (!_gone) notifyListeners();
  }

  @override
  void dispose() {
    _gone = true;
    super.dispose();
  }

  static LiveHost of(BuildContext context) => context.getInheritedWidgetOfExactType<_Scope>()!.notifier!;
}

class _Scope extends InheritedNotifier<LiveHost> {
  const _Scope({required LiveHost host, required super.child}) : super(notifier: host);
}

/// Goes around the whole app, under its theme and above its pages.
class LiveScope extends StatefulWidget {
  const LiveScope({required this.go, required this.child, this.newCall, super.key});
  final void Function(String path) go;
  final Widget child;
  final Call Function()? newCall;
  @override
  State<LiveScope> createState() => _LiveScopeState();
}

class _LiveScopeState extends State<LiveScope> {
  late final _host = LiveHost(newCall: widget.newCall);
  Session? _session;
  String? _user;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    // Signing out leaves the class.
    final session = context.session, user = session.library?.userId;
    if (_session == session && user != _user && _host.current != null) unawaited(_host.leave());
    if (_session != session) {
      _session?.woke.removeListener(_woke);
      session.woke.addListener(_woke);
    }
    _session = session;
    _user = user;
  }

  void _woke() => unawaited(_host.current?.refresh());

  @override
  void dispose() {
    _session?.woke.removeListener(_woke);
    _host._letGo?.call();
    unawaited(_host._current?.close());
    _host.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => _Scope(
    host: _host,
    child: Stack(
      children: [
        widget.child,
        ListenableBuilder(
          listenable: _host,
          builder: (context, _) {
            final room = _host._current;
            if (room == null || _host._showing > 0) return const SizedBox.shrink();
            return ListenableBuilder(listenable: room, builder: (context, _) => room.on ? _pill(context, room) : const SizedBox.shrink());
          },
        ),
      ],
    ),
  );

  /// Sits above the menu at the bottom on a phone.
  Widget _pill(BuildContext context, Classroom room) {
    final t = context.tones, wide = context.isWide;
    return Positioned(
      left: wide ? null : 12,
      right: wide ? 24 : 12,
      bottom: MediaQuery.paddingOf(context).bottom + (wide ? 24 : 78),
      child: Semantics(
        container: true,
        child: Material(
          color: t.fill,
          borderRadius: BorderRadius.circular(18),
          elevation: 3,
          clipBehavior: Clip.antiAlias,
          child: InkWell(
            onTap: () => widget.go(_host._path),
            child: ConstrainedBox(
              constraints: BoxConstraints(minHeight: 56, maxWidth: wide ? 380 : double.infinity),
              child: Padding(
                padding: const EdgeInsets.fromLTRB(16, 8, 8, 8),
                child: Row(
                  children: [
                    Expanded(
                      child: Column(
                        mainAxisSize: MainAxisSize.min,
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            room.title,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: context.text.labelLarge!.copyWith(color: t.onFill),
                          ),
                          Text(
                            room.teaching ? 'You’re still teaching' : 'You’re still in class',
                            style: context.text.bodySmall!.copyWith(color: t.onFill.withValues(alpha: .8)),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(width: 10),
                    Padding(
                      padding: const EdgeInsets.all(10),
                      child: Text(
                        'Go back',
                        style: context.text.labelLarge!.copyWith(color: t.onFill, decoration: TextDecoration.underline, decorationColor: t.onFill),
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

/// A page about one class. Opens it, or carries on with it, and hides the "still in class" note meanwhile.
class ClassPage extends StatefulWidget {
  const ClassPage({
    required this.classKey,
    required this.teaching,
    required this.title,
    required this.academyId,
    required this.path,
    required this.builder,
    super.key,
  });
  final String classKey, title, academyId, path;
  final bool teaching;
  final Widget Function(BuildContext context, Classroom room) builder;
  @override
  State<ClassPage> createState() => _ClassPageState();
}

class _ClassPageState extends State<ClassPage> {
  late final LiveHost _host = LiveHost.of(context);
  Classroom? _room;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_room != null) return;
    _room = _host.enter(context, classKey: widget.classKey, teaching: widget.teaching, title: widget.title, academyId: widget.academyId, path: widget.path);
    _host._shown(1);
  }

  @override
  void dispose() {
    _host._shown(-1);
    // A class that isn't on has nothing to keep going.
    if (_host._current == _room && !(_room?.on ?? false)) scheduleMicrotask(_host.leave);
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => ListenableBuilder(listenable: _room!, builder: (context, _) => widget.builder(context, _room!));
}

/// The first look at a class failed, so there is nothing to show yet.
Widget classProblem(BuildContext context, Classroom room) => switch (room.problem) {
  null => Center(child: CircularProgressIndicator(strokeWidth: 2.5, color: context.tones.sub)),
  ApiOffline() => Empty(
    'You’re offline',
    body: 'A live class needs a connection. We’ll keep trying.',
    action: Btn.quiet('Try again', onTap: room.refresh),
  ),
  final p => Empty(
    'This class didn’t open',
    body: '$p',
    action: Btn.quiet('Try again', onTap: room.refresh),
  ),
};
