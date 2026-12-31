import 'dart:async';
import 'dart:convert';
import 'dart:io';

import 'package:audioplayers/audioplayers.dart';
import 'package:record/record.dart';

/// The microphone and the speaker, behind one door so tests can stand in for them.
abstract class TutorSound {
  static TutorSound Function() make = _Device.new;

  /// False when the person says no to the microphone.
  Future<bool> listen();

  /// Stops listening and gives the recording as a WAV file in base64, or null when there's nothing.
  Future<String?> heard();

  /// Plays one line, and returns when it has been said or [hush] is called.
  Future<void> play({String? url, String? base64});
  Future<void> hush();
  Future<void> close();
}

class _Device implements TutorSound {
  AudioRecorder? _recorder;
  AudioPlayer? _player;
  Completer<void>? _said;
  StreamSubscription<void>? _ends;
  var _n = 0;

  /// Recordings and lines are kept only long enough to be sent or played.
  late final Directory _temp = Directory.systemTemp.createTempSync('cs_tutor');

  @override
  Future<bool> listen() async {
    await hush();
    final recorder = _recorder ??= AudioRecorder();
    if (!await recorder.hasPermission()) return false;
    await recorder.start(const RecordConfig(encoder: AudioEncoder.wav, sampleRate: 16000, numChannels: 1), path: '${_temp.path}/said.wav');
    return true;
  }

  @override
  Future<String?> heard() async {
    final path = await _recorder?.stop();
    if (path == null) return null;
    final file = File(path);
    if (!await file.exists()) return null;
    final bytes = await file.readAsBytes();
    await file.delete();
    // A header and less than a quarter of a second is a slip of the thumb.
    return bytes.length < 8000 ? null : base64Encode(bytes);
  }

  @override
  Future<void> play({String? url, String? base64}) async {
    if (url == null && base64 == null) return;
    await hush();
    final player = _player ??= AudioPlayer();
    final Source source;
    if (base64 != null) {
      final file = File('${_temp.path}/line${_n++}.wav');
      await file.writeAsBytes(base64Decode(base64));
      source = DeviceFileSource(file.path, mimeType: 'audio/wav');
    } else {
      source = UrlSource(url!);
    }
    final said = _said = Completer<void>();
    _ends ??= player.onPlayerComplete.listen((_) => _finish());
    try {
      await player.play(source);
      // A voice that never ends mustn't hold up the lesson.
      await said.future.timeout(const Duration(seconds: 90), onTimeout: () {});
    } on Exception {
      // No sound is fine. The words are on the screen.
      _finish();
    }
  }

  void _finish() {
    if (_said?.isCompleted == false) _said!.complete();
  }

  @override
  Future<void> hush() async {
    _finish();
    await _player?.stop().catchError((_) {});
  }

  @override
  Future<void> close() async {
    await hush();
    await _ends?.cancel();
    await _recorder?.dispose();
    await _player?.dispose();
    await _temp.delete(recursive: true).then((_) {}, onError: (_) {});
  }
}
