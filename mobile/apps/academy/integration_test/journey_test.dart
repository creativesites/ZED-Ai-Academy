import 'package:cs_academy/src/router.dart';
import 'package:cs_academy/src/today.dart';
import 'package:cs_api/cs_api.dart';
import 'package:cs_design/cs_design.dart';
import 'package:cs_frame/cs_frame.dart';
import 'package:cs_frame/testing.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:integration_test/integration_test.dart';

const paid = 'c0000000-0000-4000-8000-000000000002';

void main() {
  IntegrationTestWidgetsFlutterBinding.ensureInitialized();
  final run = DateTime.now().millisecondsSinceEpoch;

  testWidgets('an owner checks payments, undoes one, looks after people and numbers; a teacher sees no money', (t) async {
    final s = Stage(t);
    addTearDown(t.view.reset);
    s.size(390, 844);

    // Two students say they have paid.
    final a = apiAs('user_a$run'), b = apiAs('user_b$run');
    for (final (api, ref) in [(a, 'AAA$run'), (b, 'BBB$run')]) {
      await api.sendPayment(paid, PaymentRequest(method: PaymentMethod.mtn, phone: '0975550100', reference: ref));
    }
    Future<PaymentStatus?> status(Api api) async => (await api.getCheckout(paid)).payment?.status;

    await s.open(
      (session) => CsApp(
        session: session,
        name: 'CS Learn Academy',
        welcome: 'For the people who run an academy and teach in it. Sign in with your email.',
        router: academyRouter,
      ),
      store: 'academy_$run',
    );
    await s.see(find.text('Send me a code'));
    await s.shot('a1-signin');
    await s.signIn('owner');
    final cardA = find.ancestor(of: find.text('AAA$run'), matching: find.byType(PaymentCard)),
        cardB = find.ancestor(of: find.text('BBB$run'), matching: find.byType(PaymentCard));
    await s.reach(find.text('AAA$run'));
    await s.shot('a2-today');

    // Confirm, undo, confirm again.
    await s.tap(find.descendant(of: cardA, matching: find.text('It arrived')));
    await s.see(find.text('Undo'));
    expect((await a.getCourse(paid)).course.access, CourseCardAccess.open);
    await s.shot('a3-confirmed');
    await s.tap('Undo');
    await s.see(find.text('AAA$run'));
    expect((await a.getCourse(paid)).course.access, CourseCardAccess.waiting);
    await s.tap(find.descendant(of: cardA, matching: find.text('It arrived')));
    await s.gone(find.text('AAA$run'));

    // One that can't be found, with a reason.
    await s.reach(find.text('BBB$run'));
    await s.tap(find.descendant(of: cardB, matching: find.text('Can’t find it')));
    await s.see(find.text('Tell them'));
    await s.type(find.byType(TextField).last, 'No K250 from this number');
    await s.shot('a4-notfound');
    await s.tap('Tell them');
    await s.gone(find.text('BBB$run'));
    expect(await status(b), PaymentStatus.notFound);
    expect((await b.getCheckout(paid)).payment!.note, 'No K250 from this number');

    // With no connection a payment can't be decided, and nothing pretends it was.
    await b.sendPayment(paid, PaymentRequest(method: PaymentMethod.airtel, phone: '0975550100', reference: 'CCC$run'));
    s.session.woke.value++;
    await s.reach(find.text('CCC$run'));
    s.wire.on = false;
    await s.tap(
      find.descendant(
        of: find.ancestor(of: find.text('CCC$run'), matching: find.byType(PaymentCard)),
        matching: find.text('It arrived'),
      ),
    );
    await s.see(find.textContaining('No connection'));
    expect(find.text('CCC$run'), findsOneWidget);
    s.wire.on = true;
    expect(await status(b), PaymentStatus.waiting);

    await s.tap('Teaching');
    await s.tap('Courses');
    await s.see(find.text('Sell on WhatsApp'));
    await s.shot('a5-courses');
    await s.tap(find.byTooltip('Back'));
    await s.tap('People');
    await s.type(find.byType(TextField).hitTestable(), 'kelvin');
    await s.gone(find.textContaining('Teacher'));
    await s.shot('a6-people');
    await s.tap(find.textContaining('Kelvin').hitTestable());
    await s.see(find.text('Give a course'));
    await s.shot('a7-person');
    await s.tap(find.byTooltip('Back'));

    await s.tap('Academy');
    await s.tap('Where students send money');
    await s.see(find.text('Name on the account'));
    await s.shot('a8-accounts');
    await s.tap(find.byTooltip('Back'));
    s.size(1200, 780, dark: true);
    await s.tap('Today');
    await s.shot('a9-wide-dark');
    s.size(1200, 780);
    await s.shot('a10-wide');
    await s.tap('Academy');
    await s.tap('Sign out');

    // A teacher.
    await s.signIn('teacher');
    await s.see(find.text('Mark homework'));
    await s.shot('a11-teacher');
    await s.tap('Academy');
    await s.see(find.text('You’re a teacher here.'));
    expect(find.text('Where students send money'), findsNothing);
    await s.tap('Sign out');

    // Someone who only studies.
    await s.signIn('chipo');
    await s.see(find.text('You’re not in an academy yet'));
  });
}
