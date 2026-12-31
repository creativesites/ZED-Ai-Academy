import 'package:cs_academy/src/router.dart';
import 'package:cs_frame/cs_frame.dart';
import 'package:cs_frame/testing.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:integration_test/integration_test.dart';

/// Reporting and blocking in a room, the academy acting on it, and asking to delete an account.
void main() {
  IntegrationTestWidgetsFlutterBinding.ensureInitialized();

  testWidgets('a message is reported, someone is blocked', (t) async {
    final s = Stage(t)..size(390, 844);
    addTearDown(t.view.reset);
    await s.openSample((session) => CsApp(session: session, name: 'CS Academy', welcome: '', router: academyRouter), teaching: true);
    await s.tap('Messages');
    await s.tap('General Discussion');
    final theirs = find.textContaining('Will the notes be shared');
    await s.see(theirs);
    await s.tap(theirs);
    await s.tap('Report');
    await s.type('why', 'Not for this room.');
    await s.tap('Report');
    await s.see(find.text('Sent to the academy. Thank you.'));
    await s.tap(theirs);
    await s.tap('Block');
    await s.tap('Block');
    await s.see(find.text('You blocked this person.'));
    await s.shot('r1-blocked');
    await s.tap(find.text('You blocked this person.').first);
    await s.tap('Unblock');
    await s.gone(find.text('You blocked this person.'));
    await s.tap(find.byTooltip('Back'));

    await s.tap('Academy');
    await s.tap('Reported messages');
    await s.see(find.text('“Not for this room.”'));
    await s.shot('r2-reports');
    await s.tap('Leave it');
    await s.see(find.text('Nothing waiting'));
    await s.tap(find.byTooltip('Back'));

    await s.tap('Delete my account');
    await s.see(find.text('Delete your account?'));
    await s.tap('Ask to delete');
    await s.see(find.textContaining('We have your request'));
  });
}
