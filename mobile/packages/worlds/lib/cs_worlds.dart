/// The 3D places. A [WorldView] draws one place and says what was tapped in it;
/// every button and screen around it belongs to the app.
///
/// The places are drawn by the three.js scenes of the approved design, run from
/// the app's own files in a web view. Nothing is loaded from the internet.
/// Another engine only has to take [WorldState] and give back [WorldEvent].
library;

import 'dart:convert';

import 'package:flutter/foundation.dart';
import 'package:flutter/widgets.dart';
import 'package:webview_flutter/webview_flutter.dart';

/// What to draw. [data] is what gets written in the room.
@immutable
class WorldState {
  const WorldState({required this.place, required this.stop, required this.data, this.calm = false, this.inset = 0, this.held});

  final String place, stop;
  final Map<String, Object?> data;

  /// Move without animation, for people who asked for less motion.
  final bool calm;

  /// How much of the height, from the bottom, the app covers.
  final double inset;

  /// A book taken off its shelf: `{id, toc: [[chapter, [lesson, …]], …]}`.
  final Map<String, Object?>? held;

  String get json => jsonEncode({'place': place, 'stop': stop, 'data': data, 'calm': calm, 'inset': inset, 'held': held});
}

sealed class WorldEvent {
  const WorldEvent();

  /// Null for anything this version doesn't know.
  static WorldEvent? parse(String message) {
    try {
      final m = jsonDecode(message) as Map<String, dynamic>;
      return switch (m['type']) {
        'ready' => const WorldReady(),
        'shown' => const WorldShown(),
        'pick' => WorldPick(m['kind'] as String, m['id'] as String? ?? ''),
        'swipe' => WorldSwipe(m['dir'] as int),
        'error' => WorldFailed('${m['message']}'),
        _ => null,
      };
    } on Object {
      return null;
    }
  }
}

class WorldReady extends WorldEvent {
  const WorldReady();
}

class WorldShown extends WorldEvent {
  const WorldShown();
}

/// Something in the room was tapped, like a book or a screen.
class WorldPick extends WorldEvent {
  const WorldPick(this.kind, this.id);
  final String kind, id;
}

class WorldSwipe extends WorldEvent {
  const WorldSwipe(this.dir);
  final int dir;
}

class WorldFailed extends WorldEvent {
  const WorldFailed(this.message);
  final String message;
}

/// Tests run on a desktop, and say otherwise here.
@visibleForTesting
bool? debugWorldsSupported;

/// Whether this device can show the places at all. Windows and Linux can't yet.
bool get worldsSupported =>
    debugWorldsSupported ?? !kIsWeb && const {TargetPlatform.android, TargetPlatform.iOS, TargetPlatform.macOS}.contains(defaultTargetPlatform);

typedef WorldBuilder = Widget Function(WorldState state, bool active, ValueChanged<WorldEvent> onEvent);

class WorldView extends StatelessWidget {
  const WorldView({required this.state, required this.onEvent, this.active = true, super.key});

  final WorldState state;

  /// False while another screen is on top, so nothing is drawn for nobody.
  final bool active;
  final ValueChanged<WorldEvent> onEvent;

  /// Tests put a stand-in here; a web view can't run in them.
  static WorldBuilder builder = (state, active, onEvent) => _WebWorld(state: state, active: active, onEvent: onEvent);

  @override
  Widget build(BuildContext context) => builder(state, active, onEvent);
}

class _WebWorld extends StatefulWidget {
  const _WebWorld({required this.state, required this.active, required this.onEvent});
  final WorldState state;
  final bool active;
  final ValueChanged<WorldEvent> onEvent;

  @override
  State<_WebWorld> createState() => _WebWorldState();
}

class _WebWorldState extends State<_WebWorld> {
  late final WebViewController _web;
  late final AppLifecycleListener _life;
  bool _ready = false, _front = true;
  String? _sent;

  @override
  void initState() {
    super.initState();
    _web = WebViewController()
      ..setJavaScriptMode(JavaScriptMode.unrestricted)
      ..addJavaScriptChannel('Cs', onMessageReceived: (m) => _on(m.message))
      // Only the app's own page. Nothing in a room leads anywhere else.
      ..setNavigationDelegate(
        NavigationDelegate(
          onNavigationRequest: (r) => r.url.startsWith('file:') ? NavigationDecision.navigate : NavigationDecision.prevent,
          onWebResourceError: (e) {
            if (e.isForMainFrame ?? false) widget.onEvent(WorldFailed(e.description));
          },
        ),
      )
      ..loadFlutterAsset('packages/cs_worlds/assets/web/index.html');
    _life = AppLifecycleListener(
      onStateChange: (s) {
        _front = s == AppLifecycleState.resumed || s == AppLifecycleState.inactive;
        _pause();
      },
    );
  }

  void _on(String message) {
    if (!mounted) return;
    final event = WorldEvent.parse(message);
    if (event == null) return;
    if (event is WorldReady) {
      _ready = true;
      _show();
    }
    widget.onEvent(event);
  }

  void _show() {
    final json = widget.state.json;
    if (!_ready || json == _sent) return;
    _sent = json;
    _web.runJavaScript('cs.show($json)').ignore();
  }

  void _pause() {
    if (_ready) _web.runJavaScript('cs.pause(${!(_front && widget.active)})').ignore();
  }

  @override
  void didUpdateWidget(_WebWorld old) {
    super.didUpdateWidget(old);
    _show();
    if (old.active != widget.active) _pause();
  }

  @override
  void dispose() {
    _life.dispose();
    // The page would carry on drawing until the view is collected.
    if (_ready) _web.runJavaScript('cs.pause(true)').ignore();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => WebViewWidget(controller: _web);
}
