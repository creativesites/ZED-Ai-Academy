/// Drives a real app against the local stand-in (`npm run dev:local`). Only for integration tests.
library;

import 'dart:io';
import 'dart:ui' as ui;

import 'package:cs_api/cs_api.dart';
import 'package:cs_data/cs_data.dart';
import 'package:cs_design/cs_design.dart';
import 'package:cs_sample/cs_sample.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';
import 'package:http/http.dart' as http;

import 'cs_frame.dart';

const _stack = String.fromEnvironment('CS_LOCAL', defaultValue: 'http://127.0.0.1:5500');
const _api = String.fromEnvironment('CS_API', defaultValue: 'http://localhost:3100/api/v1');
const _shots = String.fromEnvironment('CS_SHOTS');

/// The internet, with a switch.
class Wire extends http.BaseClient {
  final _real = http.Client();
  bool on = true;
  @override
  Future<http.StreamedResponse> send(http.BaseRequest request) => on ? _real.send(request) : Future.error(http.ClientException('off'));
}

/// Talks to the server as someone else, to play the other side.
Api apiAs(String user) => Api(
  base: Uri.parse(_api),
  auth: LocalAuth(Uri.parse(_stack), userId: user),
);

/// A phone that remembers what it was asked to do.
class TestPhone extends Phone {
  bool can = false, allows = true;
  List<Reminder> planned = const [];

  /// What the "you're in class" note says, while there is one.
  ({String title, bool mic})? kept;
  @override
  bool get canRemind => can;
  @override
  final ValueNotifier<String?> opened = ValueNotifier(null);
  @override
  Future<bool> allow() async => allows;
  @override
  Future<void> plan(List<Reminder> reminders) async => planned = reminders;
  @override
  Future<void> keep({required String title, required String body, required String path, required bool mic}) async => kept = (title: title, mic: mic);
  @override
  Future<void> letGo() async => kept = null;
}

class Stage {
  Stage(this.t);
  final WidgetTester t;
  final phone = TestPhone();
  final wire = Wire();
  late Session session;

  /// The sample version, which needs no server.
  Future<void> openSample(Widget Function(Session) app, {required bool teaching}) async {
    final auth = SampleAuth(teaching ? 'mercy' : 'chipo');
    session = Session(
      auth: auth,
      store: Store.open('sample_${DateTime.now().millisecondsSinceEpoch}'),
      api: SampleApi(teaching: teaching, auth: auth),
      version: '0.1.0',
      phone: phone,
      teaching: teaching,
    );
    await session.open();
    await t.pumpWidget(RepaintBoundary(child: app(session)));
  }

  Future<void> open(Widget Function(Session) app, {required String store, bool teaching = false}) async {
    final auth = LocalAuth(Uri.parse(_stack));
    session = Session(
      auth: auth,
      store: Store.open('test_$store'),
      api: Api(base: Uri.parse(_api), auth: auth, client: wire),
      version: '0.1.0',
      phone: phone,
      teaching: teaching,
    )..config = const AppConfig(minVersion: '0.1.0', selling: true, gateway: false, liveClass: false);
    await session.open();
    await t.pumpWidget(RepaintBoundary(child: app(session)));
  }

  void size(double w, double h, {bool dark = false}) {
    t.view.physicalSize = Size(w * 2, h * 2);
    t.view.devicePixelRatio = 2;
    t.platformDispatcher.platformBrightnessTestValue = dark ? Brightness.dark : Brightness.light;
  }

  /// Goes to each screen, scrolls to the end of it, and notes what didn't fit or broke.
  Future<void> walk(List<String> paths, {String name = 'fit'}) async {
    final found = <String>{};
    var here = '';
    final before = FlutterError.onError;
    FlutterError.onError = (e) {
      final all = TextTreeRenderer(wrapWidthProperties: 300).render(e.toDiagnosticsNode(style: DiagnosticsTreeStyle.error));
      final where = RegExp(r'[\w/]+\.dart:\d+:\d+').firstMatch(all)?.group(0) ?? '';
      found.add('$here: ${e.exceptionAsString().split('\n').first} $where');
    };
    try {
      for (final (i, path) in paths.indexed) {
        here = path;
        GoRouter.of(t.element(find.byType(Scaffold).hitTestable().first)).go(path);
        for (var n = 0; n < 12; n++) {
          await t.pump(const Duration(milliseconds: 150));
        }
        await shot('$name-$i');
        for (var n = 0; n < 8; n++) {
          final page = find.byType(Scrollable).hitTestable();
          if (page.evaluate().isEmpty) break;
          await t.drag(page.last, const Offset(0, -500), warnIfMissed: false);
          await t.pump(const Duration(milliseconds: 200));
        }
        await shot('$name-$i-end');
      }
    } finally {
      FlutterError.onError = before;
    }
    expect(found, isEmpty, reason: found.join('\n'));
  }

  /// Waits for the real server, up to ten seconds.
  Future<void> see(Finder f) async {
    for (var i = 0; i < 100; i++) {
      await t.pump(const Duration(milliseconds: 100));
      if (f.evaluate().isNotEmpty) return;
    }
    await shot('stuck');
    fail('Never appeared: $f. On screen: ${words()}');
  }

  /// Waits for something, scrolling down the page to it when it isn't in view.
  Future<void> reach(Finder f) async {
    for (var i = 0; i < 60; i++) {
      await t.pump(const Duration(milliseconds: 100));
      if (f.evaluate().isNotEmpty) return;
      final page = find.byType(Scrollable).hitTestable();
      if (i > 8 && i % 3 == 0 && page.evaluate().isNotEmpty) await t.drag(page.last, const Offset(0, -350), warnIfMissed: false);
    }
    return see(f);
  }

  Future<void> gone(Finder f) async {
    for (var i = 0; i < 100 && f.evaluate().isNotEmpty; i++) {
      await t.pump(const Duration(milliseconds: 100));
    }
    expect(f, findsNothing);
  }

  List<String> words() => [for (final w in t.widgetList<RichText>(find.byType(RichText).hitTestable())) w.text.toPlainText()];

  Future<void> tap(Object what) async {
    final f = what is Finder ? what : find.text('$what');
    await reach(f);
    await t.ensureVisible(f.last);
    // Something may lie over it for a moment, like a message.
    for (var i = 0; i < 100 && f.hitTestable().evaluate().isEmpty; i++) {
      await t.pump(const Duration(milliseconds: 100));
    }
    await t.pump(const Duration(milliseconds: 300));
    await t.tap(f.hitTestable().last);
    await t.pump(const Duration(milliseconds: 400));
  }

  Future<void> type(Object where, String text) async {
    final f = where is Finder ? where : find.byKey(ValueKey('$where'));
    await see(f);
    await t.ensureVisible(f);
    await t.pump(const Duration(milliseconds: 100));
    // The way a person does it. The test keyboard doesn't come back to a field by itself.
    await t.tap(f);
    await t.pump(const Duration(milliseconds: 50));
    await t.enterText(f, text);
    await t.pump();
  }

  Future<void> signIn(String person) async {
    await type('email', '$person@example.com');
    await tap('Send me a code');
    await type('code', '123456');
  }

  Future<void> shot(String name) async {
    if (_shots.isEmpty) return;
    await t.pump(const Duration(milliseconds: 500));
    final box = t.renderObject<RenderRepaintBoundary>(find.byType(RepaintBoundary).first);
    final image = await box.toImage(pixelRatio: 2);
    final png = await image.toByteData(format: ui.ImageByteFormat.png);
    File('$_shots/$name.png').writeAsBytesSync(png!.buffer.asUint8List());
  }

  /// A photo of a page, the way a phone would give it.
  Future<Picked> photo(String words, {String name = 'Photo.png'}) async {
    final rec = ui.PictureRecorder(), c = Canvas(rec);
    c.drawRect(const Rect.fromLTWH(0, 0, 900, 1200), Paint()..color = const Color(0xFFF4F1E8));
    for (var y = 140.0; y < 1150; y += 62) {
      c.drawLine(Offset(60, y), Offset(840, y), Paint()..color = const Color(0xFFC9D3DC));
    }
    TextPainter(
        text: TextSpan(
          text: words,
          style: const TextStyle(color: Color(0xFF26364A), fontSize: 40, height: 1.55, fontFamily: 'packages/cs_design/Geist'),
        ),
        textDirection: TextDirection.ltr,
      )
      ..layout(maxWidth: 760)
      ..paint(c, const Offset(70, 90));
    final image = await rec.endRecording().toImage(900, 1200);
    final bytes = (await image.toByteData(format: ui.ImageByteFormat.png))!;
    final folder = await Directory.systemTemp.createTemp('photo');
    final file = await File('${folder.path}/$name').writeAsBytes(bytes.buffer.asUint8List());
    return (file: file, name: name);
  }
}
