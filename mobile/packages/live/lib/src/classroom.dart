import 'dart:async';
import 'dart:math';

import 'package:cs_api/cs_api.dart';
import 'package:cs_design/cs_design.dart';
import 'package:wakelock_plus/wakelock_plus.dart';

import 'call.dart';

/// One live class on this device: the latest news of it, what this person does in it, and its call.
///
/// The class lives on the server. This asks how it is every few seconds, and at once when the call says something changed.
class Classroom extends ChangeNotifier {
  Classroom({required this.api, required this.meId, required this.classKey, required this.teaching, required this.title, required this.academyId, Call? call})
    : call = call ?? LiveKitCall() {
    this.call.addListener(_callChanged);
    _heard = this.call.news.listen((_) => _soon());
    unawaited(refresh());
  }

  final Api api;
  final String meId, classKey, title, academyId;
  final bool teaching;
  final Call call;

  LiveClass? _live;
  LiveRoom? _room;

  /// Null until the first answer.
  LiveClass? get live => _live;

  /// Only for the person teaching.
  LiveRoom? get room => _room;

  /// Why the last look failed, when it did.
  Object? problem;

  /// How far this device's clock is from the server's.
  Duration _ahead = Duration.zero;
  DateTime get now => DateTime.now().add(-_ahead);

  bool get on => _live?.time.state == ClassTimeState.on;
  LiveStep? get step => _live?.step;

  // ---- looking ----

  StreamSubscription<void>? _heard;
  Timer? _next;
  int _asked = 0, _shown = 0;
  bool _busy = false, _again = false, _closed = false;
  static final _dice = Random();

  /// A little apart, so a class of phones doesn't ask in the same instant.
  void _soon() {
    if (_closed) return;
    _next?.cancel();
    _next = Timer(Duration(milliseconds: _dice.nextInt(200)), refresh);
  }

  Future<void> refresh() async {
    if (_closed) return;
    if (_busy) {
      _again = true;
      return;
    }
    _busy = true;
    _next?.cancel();
    try {
      await _ask();
      problem = null;
    } on Exception catch (e) {
      problem = e;
    }
    _busy = false;
    if (_closed) return;
    notifyListeners();
    if (_again) {
      _again = false;
      _soon();
      return;
    }
    final wait = switch (_live?.time.state) {
      // The call tells us when something changes, so this only says "still here".
      ClassTimeState.on => call.state == CallState.on && problem == null ? 20 : 4,
      ClassTimeState.planned || null => 5,
      _ => 60,
    };
    _next = Timer(Duration(seconds: wait), refresh);
  }

  Future<void> _ask() async {
    final n = ++_asked;
    if (teaching) {
      final r = await api.getRoom(classKey);
      _take(n, r.live, r);
    } else {
      _take(n, await api.attendClass(classKey, const Here(here: true)));
    }
  }

  void _take(int n, LiveClass live, [LiveRoom? room]) {
    // An older answer that arrived late.
    if (n < _shown || _closed) return;
    _shown = n;
    final before = _live;
    _ahead = DateTime.now().difference(live.now);
    _live = live;
    _room = room ?? _room;
    if (before?.step?.id != live.step?.id) _picked = null;
    _follow(before);
    notifyListeners();
  }

  // ---- the call follows the class ----

  String? _place;
  int? _visiting;
  bool _wasOn = false, _entering = false;

  /// The small group a teacher is sitting with.
  int? get visiting => _visiting;

  void _follow(LiveClass? before) {
    if (on != _wasOn) {
      _wasOn = on;
      unawaited(WakelockPlus.toggle(enable: on).catchError((Object _) {}));
    }
    if (step?.kind != PlanStepKind.groups) _visiting = null;
    if (!on) {
      _place = null;
      if (call.room != null) unawaited(call.leave());
      return;
    }
    // Speaking is allowed and taken away by the server. The buttons should agree.
    if (!_live!.me.mayTalk) {
      _wantMic = _wantCamera = false;
      if (call.mic) unawaited(call.setMic(false).catchError((Object _) {}));
      if (call.camera) unawaited(call.setCamera(false).catchError((Object _) {}));
    }
    if (_live!.me.speaking && before != null && !before.me.speaking && !call.mic) unawaited(setMic(true));
    unawaited(_enter());
  }

  void _callChanged() {
    // It gave up. The next look at the class, seconds from now, asks for a new pass.
    if (call.state == CallState.lost && !call.returning) _place = null;
    if (!_closed) notifyListeners();
  }

  /// What this person last chose, so it can be put back after the call drops.
  bool _wantMic = false, _wantCamera = false, _joined = false;

  Future<void> _enter() async {
    if (_closed || !on || _entering) return;
    final table = teaching ? _visiting : _live!.me.table, place = '$table';
    if (place == _place) return;
    _entering = true;
    // Someone who was talking to the class doesn't start by talking to a small group, or the other way round.
    if (!teaching && _place != null) _wantMic = false;
    _place = place;
    try {
      final pass = await api.callClass(classKey, CallRequest(table: table));
      if (_closed || !on) return;
      await call.enter(pass);
      if (call.state == CallState.on) {
        if (teaching && !_joined) {
          _wantMic = startMic;
          _wantCamera = startCamera;
        }
        _joined = true;
        if (_live!.me.mayTalk) {
          if (_wantMic) await call.setMic(true);
          if (_wantCamera) await call.setCamera(true);
        }
      } else if (call.state == CallState.lost) {
        _place = null;
      }
    } on CallProblem {
      // In the call, but without a microphone or camera. The buttons say so.
    } on Exception {
      _place = null;
    } finally {
      _entering = false;
    }
    // The class moved while we were connecting.
    if (!_closed && on && _place != null && '${teaching ? _visiting : _live!.me.table}' != place) unawaited(_enter());
  }

  /// Set in the waiting room.
  bool startMic = true, startCamera = false;

  Future<void> visit(int? table) async {
    _visiting = table;
    notifyListeners();
    await _enter();
  }

  /// Null when it worked, or why it didn't.
  Future<String?> setMic(bool on) {
    _wantMic = on;
    return _set(call.setMic(on));
  }

  Future<String?> setCamera(bool on) {
    _wantCamera = on;
    return _set(call.setCamera(on));
  }

  Future<String?> _set(Future<void> work) async {
    try {
      await work;
      return null;
    } on CallProblem catch (e) {
      return e.message;
    }
  }

  // ---- what people do. Each throws when it didn't reach the class. ----

  int? _picked;

  /// What this student chose, shown at once.
  int? get answer => _picked ?? _live?.me.answer;

  Future<void> choose(int value) async {
    final s = step;
    if (s == null) return;
    final before = _picked;
    _picked = value;
    notifyListeners();
    try {
      await act(LiveAct(what: LiveActWhat.answer, stepId: s.id, value: value));
    } on Exception {
      if (_picked == value) _picked = before;
      notifyListeners();
      rethrow;
    }
  }

  Future<void> act(LiveAct a) async {
    final n = ++_asked;
    _take(n, await api.actInClass(classKey, a));
  }

  Future<void> lead(LiveLead a) async {
    final n = ++_asked, r = await api.leadClass(classKey, a);
    _take(n, r.live, r);
  }

  Future<void> setPlan(List<PlanStep> steps) async {
    final n = ++_asked, r = await api.setPlan(classKey, ClassPlan(steps: steps));
    _take(n, r.live, r);
  }

  /// Leaves for good. The teacher's class carries on until they end it.
  Future<void> close() async {
    if (_closed) return;
    _closed = true;
    _next?.cancel();
    await _heard?.cancel();
    call.removeListener(_callChanged);
    if (_wasOn) unawaited(WakelockPlus.disable().catchError((Object _) {}));
    if (!teaching && on) unawaited(api.attendClass(classKey, const Here(here: false)).then((_) {}, onError: (Object _) {}));
    await call.leave();
    call.dispose();
    dispose();
  }
}
