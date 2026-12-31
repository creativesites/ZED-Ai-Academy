import 'package:cs_frame/cs_frame.dart';
import 'package:cs_frame/testing.dart';
import 'package:cs_learn/src/router.dart';
import 'package:cs_learn/src/tutor_sound.dart';
import 'package:cs_live/cs_live.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:integration_test/integration_test.dart';

/// A microphone that always hears something, and a speaker that says nothing.
class _Quiet implements TutorSound {
  @override
  Future<bool> listen() async => true;
  @override
  Future<String?> heard() async => 'UklGRg==';
  @override
  Future<void> play({String? url, String? base64}) async {}
  @override
  Future<void> hush() async {}
  @override
  Future<void> close() async {}
}

/// A whole session with the tutor in the sample version: typed, tapped and spoken.
void main() {
  IntegrationTestWidgetsFlutterBinding.ensureInitialized();

  testWidgets('a student practises with the tutor', (t) async {
    TutorSound.make = _Quiet.new;
    final s = Stage(t);
    addTearDown(t.view.reset);
    s.size(390, 844);
    await s.openSample(
      (session) => CsApp(
        session: session,
        name: 'CS Learn',
        welcome: '',
        router: studentRouter,
        wrap: (router, child) => LiveScope(go: router.push, child: child),
      ),
      teaching: false,
    );
    await s.see(find.text('Pricing with confidence'));
    await s.tap('Practise with your tutor');
    await s.see(find.text('Say your price'));
    await s.shot('z1-tutor');
    await s.tap('Say your price');
    await s.see(find.text('Ask what they compared it with'));
    await s.shot('z2-question');
    await s.tap('Ask what they compared it with');
    await s.see(find.text('K50'));
    await s.shot('z3-card');
    await s.tap('Speak');
    await s.tap('Send');
    await s.see(find.textContaining('out loud'));
    await s.tap('Finish');
    await s.see(find.text('Do this next'));
    await s.shot('z4-report');
    await s.tap('Done');
    await s.see(find.text('Before'));
    await s.shot('z5-after');
  });

  testWidgets('and with the real server, over the stand-in model', (t) async {
    TutorSound.make = _Quiet.new;
    final s = Stage(t)..size(390, 844);
    addTearDown(t.view.reset);
    await s.open(
      (session) => CsApp(session: session, name: 'CS Learn', welcome: '', router: studentRouter),
      store: 'tutor_${DateTime.now().millisecondsSinceEpoch}',
    );
    await s.signIn('chipo');
    await s.tap('Practise with your tutor');
    await s.tap('Say your price');
    await s.see(find.text('Ask what they compared it with'));
    await s.tap('Ask what they compared it with');
    await s.see(find.text('K50'));
    await s.type('say', 'My price is fifty kwacha.');
    await s.tap('Send');
    await s.see(find.text('My price is fifty kwacha.'));
    await s.tap('Finish');
    await s.see(find.text('Do this next'));
    await s.shot('z6-real-report');
  });
}
