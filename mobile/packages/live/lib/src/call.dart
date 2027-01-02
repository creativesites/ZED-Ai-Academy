import 'dart:async';

import 'package:cs_api/cs_api.dart';
import 'package:cs_design/cs_design.dart';
import 'package:livekit_client/livekit_client.dart' as lk;

enum CallState {
  /// Not in a call: not joined yet, or the academy has none set up.
  off,
  joining,
  on,

  /// Sound and slides carry on. Pictures may not.
  weak,

  /// Dropped out, and trying to get back.
  lost,
}

/// The sound and pictures of a class. The class carries on without them.
abstract class Call extends ChangeNotifier {
  CallState get state;

  /// Lost, but already on its way back. When false, it needs a new pass.
  bool get returning;

  /// The room this is in, or going to.
  String? get room;
  bool get mic;
  bool get camera;

  /// Everyone whose voice can be heard now.
  Set<String> get talking;

  /// Whether this person's microphone is open.
  bool micOf(String personId);

  /// Someone's camera, or null when it is off.
  Widget? picture(String personId, {bool fill = true});

  /// The class has changed: time to look at it again.
  Stream<void> get news;

  Future<void> enter(CallPass pass);
  Future<void> leave();

  /// Throws [CallProblem] when the device won't allow it.
  Future<void> setMic(bool on);
  Future<void> setCamera(bool on);

  /// Pictures off, to use less data.
  bool get light;
  set light(bool on);
}

class CallProblem implements Exception {
  const CallProblem(this.message);
  final String message;
  @override
  String toString() => message;
}

class LiveKitCall extends Call {
  lk.Room? _room;
  lk.EventsListener<lk.RoomEvent>? _events;
  final _news = StreamController<void>.broadcast();
  CallState _state = CallState.off;
  String? _name;
  bool _light = false, _gone = false;

  /// Only the newest request to enter or leave counts.
  int _turn = 0;

  @override
  CallState get state => _state;
  @override
  String? get room => _name;
  @override
  Stream<void> get news => _news.stream;
  @override
  bool get light => _light;
  @override
  set light(bool on) {
    _light = on;
    for (final p in _room?.remoteParticipants.values ?? const <lk.RemoteParticipant>[]) {
      p.videoTrackPublications.forEach(_choose);
    }
    _changed();
  }

  void _choose(lk.RemoteTrackPublication<lk.RemoteTrack> t) => unawaited((_light ? t.disable() : t.enable()).catchError((Object _) {}));

  void _changed() {
    if (!_gone) notifyListeners();
  }

  bool _returning = false;
  @override
  bool get returning => _returning;

  void _become(CallState s, {bool returning = false}) {
    _state = s;
    _returning = returning;
    _changed();
  }

  @override
  Future<void> enter(CallPass pass) async {
    final turn = ++_turn, url = pass.url, token = pass.token;
    await _close();
    if (turn != _turn) return;
    _name = pass.room;
    if (url == null || token == null) return _become(CallState.off);
    _become(CallState.joining);
    final room = lk.Room(
      roomOptions: const lk.RoomOptions(
        // Only the pictures on screen are fetched, at the size they are shown.
        adaptiveStream: true,
        dynacast: true,
        defaultCameraCaptureOptions: lk.CameraCaptureOptions(params: lk.VideoParametersPresets.h360_169),
        defaultAudioPublishOptions: lk.AudioPublishOptions(dtx: true),
      ),
    );
    final events = room.createListener()
      ..on<lk.DataReceivedEvent>((e) {
        if (e.topic == 'class') _news.add(null);
      })
      ..on<lk.RoomReconnectingEvent>((_) => _become(CallState.lost, returning: true))
      ..on<lk.RoomReconnectedEvent>((_) {
        _become(CallState.on);
        _news.add(null);
      })
      ..on<lk.RoomDisconnectedEvent>((_) {
        if (_room != room) return;
        _become(CallState.lost);
        _news.add(null);
      })
      ..on<lk.ParticipantConnectionQualityUpdatedEvent>((e) {
        if (e.participant is! lk.LocalParticipant || (_state != CallState.on && _state != CallState.weak)) return;
        final poor = e.connectionQuality == lk.ConnectionQuality.poor || e.connectionQuality == lk.ConnectionQuality.lost;
        _become(poor ? CallState.weak : CallState.on);
      })
      ..on<lk.TrackPublishedEvent>((e) {
        if (_light && e.publication.kind == lk.TrackType.VIDEO) _choose(e.publication);
      })
      ..listen((_) => _changed());
    try {
      await room.connect(url, token);
    } on Exception {
      await events.dispose();
      await room.dispose();
      if (turn == _turn) _become(CallState.lost);
      return;
    }
    if (turn != _turn) {
      await events.dispose();
      await room.disconnect();
      await room.dispose();
      return;
    }
    _room = room;
    _events = events;
    _become(CallState.on);
  }

  Future<void> _close() async {
    final room = _room, events = _events;
    _room = null;
    _events = null;
    await events?.dispose();
    if (room != null) {
      try {
        await room.disconnect();
      } on Exception {
        // It was already gone.
      }
      await room.dispose();
    }
  }

  @override
  Future<void> leave() async {
    _turn++;
    _name = null;
    await _close();
    _become(CallState.off);
  }

  Future<void> _device(String what, Future<void> Function(lk.LocalParticipant me) work) async {
    final me = _room?.localParticipant;
    if (me == null) throw const CallProblem('The sound isn’t connected yet.');
    try {
      await work(me);
    } on Object {
      // The plugin throws strings and platform errors, as well as exceptions.
      throw CallProblem('This device didn’t let us use the $what. Check its settings.');
    } finally {
      _changed();
    }
  }

  @override
  bool get mic => _room?.localParticipant?.isMicrophoneEnabled() ?? false;
  @override
  bool get camera => _room?.localParticipant?.isCameraEnabled() ?? false;
  @override
  Future<void> setMic(bool on) => _device('microphone', (me) => me.setMicrophoneEnabled(on));
  @override
  Future<void> setCamera(bool on) => _device('camera', (me) => me.setCameraEnabled(on));

  lk.Participant? _person(String id) => _room?.localParticipant?.identity == id ? _room!.localParticipant : _room?.remoteParticipants[id];

  @override
  Set<String> get talking => {for (final p in _room?.activeSpeakers ?? const <lk.Participant>[]) p.identity};
  @override
  bool micOf(String personId) => _person(personId)?.isMicrophoneEnabled() ?? false;

  @override
  Widget? picture(String personId, {bool fill = true}) {
    final p = _person(personId);
    if (p == null || !p.isCameraEnabled() || (_light && p is lk.RemoteParticipant)) return null;
    final track = p.videoTrackPublications.where((t) => t.source == lk.TrackSource.camera && !t.muted).firstOrNull?.track;
    return track is lk.VideoTrack
        ? lk.VideoTrackRenderer(track, key: ValueKey((personId, track.sid)), fit: fill ? lk.VideoViewFit.cover : lk.VideoViewFit.contain)
        : null;
  }

  @override
  void dispose() {
    _gone = true;
    _turn++;
    unawaited(_close());
    unawaited(_news.close());
    super.dispose();
  }
}
