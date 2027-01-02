import 'package:cs_academy/src/router.dart';
import 'package:cs_frame/cs_frame.dart';
import 'package:cs_frame/testing.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:integration_test/integration_test.dart';

/// The academy looks at how the tutor is used and changes a limit, in the sample version.
void main() {
  IntegrationTestWidgetsFlutterBinding.ensureInitialized();

  testWidgets('the tutor page', (t) async {
    final s = Stage(t);
    addTearDown(t.view.reset);
    s.size(390, 844);
    await s.openSample((session) => CsApp(session: session, name: 'CS Academy', welcome: '', router: academyRouter), teaching: true);
    await s.tap('Academy');
    await s.tap('The tutor');
    await s.see(find.text('Working out the break-even number'));
    await s.shot('z7-academy-tutor');
    await s.type('minutes', '90');
    await s.tap('Save');
    await s.see(find.text('Saved.'));
  });
}
