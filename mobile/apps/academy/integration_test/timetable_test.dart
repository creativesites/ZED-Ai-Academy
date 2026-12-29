import 'package:cs_academy/src/router.dart';
import 'package:cs_api/cs_api.dart';
import 'package:cs_design/cs_design.dart';
import 'package:cs_frame/cs_frame.dart';
import 'package:cs_frame/testing.dart';
import 'package:cs_live/cs_live.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:integration_test/integration_test.dart';

/// A teacher adds a weekly class, calls one off, moves it, takes it away, and corrects an old register.
void main() {
  IntegrationTestWidgetsFlutterBinding.ensureInitialized();
  testWidgets('the timetable', (t) async {
    final s = Stage(t)..size(390, 844);
    final chipo = apiAs('user_chipo'), name = 'Stock taking ${DateTime.now().millisecondsSinceEpoch % 100000}';
    Future<List<ClassTime>> seen() async => (await chipo.getTimetable()).classes.where((c) => c.title.startsWith(name)).toList();
    await s.open(
      (session) => CsApp(
        session: session,
        name: 'CS Learn Academy',
        welcome: '',
        router: academyRouter,
        wrap: (router, child) => LiveScope(go: router.push, child: child),
      ),
      store: 'timetable_$name',
    );
    await s.signIn('teacher');
    await s.tap('Teaching');
    await s.shot('k0-teaching');
    await s.tap('Timetable');
    await s.see(find.text('Mondays'));
    await s.shot('k1-timetable');
    await s.tap('Add a class');
    await s.type('title', name);
    final tomorrow = DateTime.now().add(const Duration(days: 1)).weekday;
    await s.tap(find.byKey(ValueKey('day$tomorrow')));
    await s.shot('k2-form');
    await s.reach(find.byKey(const ValueKey('topic')));
    await s.type('topic', 'Count what you have');
    await s.tap('Add to the timetable');
    await s.see(find.text('Next classes'));
    expect(find.textContaining('Every ${weekday(tomorrow)}, 18:00 to 19:00'), findsOneWidget);
    expect(find.text('Everyone · Joseph Zulu'), findsOneWidget);
    expect((await seen()).single.topic, 'Count what you have');
    await s.gone(find.textContaining('have been told'));
    await s.shot('k3-entry');

    await s.tap(find.text('Call off').first);
    await s.see(find.text('No class this time?'));
    await s.shot('k4-ask');
    await s.tap('Call it off');
    await s.see(find.text('Called off'));
    await s.shot('k5-off');
    expect(await seen(), isEmpty);
    expect((await chipo.getNotices()).notices.first.title, 'No $name this time');
    await s.tap('Put it back');
    await s.gone(find.text('Called off'));
    expect(await seen(), hasLength(1));

    await s.tap(find.byTooltip('Change this class'));
    await s.type('title', '$name again');
    await s.tap('Once');
    await s.shot('k6-once');
    await s.tap('Save');
    await s.see(find.text('Plan this class'));
    await s.shot('k7-once');
    expect((await chipo.getNotices()).notices.first.title, '$name again has moved');
    await s.tap('Plan this class');
    await s.see(find.textContaining('Welcome'));
    await s.tap(find.byTooltip('Back'));
    await s.tap(find.byTooltip('Take this class off the timetable'));
    await s.tap('Take it off');
    await s.see(find.text('Mondays'));
    await s.gone(find.text('$name again'));
    expect(await seen(), isEmpty);
    await s.tap(find.byTooltip('Back'));

    await s.tap('Registers');
    await s.reach(find.text('Shop visit'));
    await s.shot('k8-registers');
    await s.tap('Shop visit');
    await s.see(find.text('Paul Mumba'));
    await s.shot('k9-register');
    final paul = find.ancestor(of: find.text('Paul Mumba'), matching: find.byWidgetPredicate((w) => w.runtimeType.toString() == 'NameLine'));
    await s.tap(find.descendant(of: paul, matching: find.text('Late')));
    await s.shot('k10-changed');
    await s.tap('Save');
    await s.gone(find.text('Save'));
    t.platformDispatcher.textScaleFactorTestValue = 1.8;
    await t.pump(const Duration(milliseconds: 600));
    await s.shot('k11-large');
    t.platformDispatcher.clearTextScaleFactorTestValue();
    await s.tap(find.byTooltip('Back'));
    await s.tap(find.byTooltip('Back'));

    await s.tap('People');
    await s.tap('Paul Mumba');
    await s.reach(find.textContaining('Came to'));
    await s.shot('k12-person');
    s.size(1200, 780, dark: true);
    await s.tap(find.byTooltip('Back'));
    await s.tap('Teaching');
    await s.tap('Timetable');
    await t.pump(const Duration(seconds: 1));
    await s.shot('k13-wide-dark');
    expect(t.takeException(), isNull);
  });
}
