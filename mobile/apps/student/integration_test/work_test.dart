import 'dart:io';

import 'package:cs_api/cs_api.dart';
import 'package:cs_data/cs_data.dart';
import 'package:cs_frame/cs_frame.dart';
import 'package:cs_frame/testing.dart';
import 'package:cs_learn/src/router.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:integration_test/integration_test.dart';

/// Homework and files, against the real server. Start it afresh first.
void main() {
  IntegrationTestWidgetsFlutterBinding.ensureInitialized();

  testWidgets('a student answers on paper, sends it, tries again and is marked', (t) async {
    final s = Stage(t);
    addTearDown(t.view.reset);
    s.size(390, 844);
    await s.open(
      (session) => CsApp(session: session, name: 'CS Learn', welcome: '', router: studentRouter),
      store: 'work_${DateTime.now().millisecondsSinceEpoch}',
    );
    await s.signIn('chipo');
    await s.see(find.text('Library'));
    final title = 'Sales on day ${DateTime.now().millisecondsSinceEpoch % 100000}';
    final teacher = apiAs('user_teacher'), library = s.session.library!;
    // A fresh piece each time, so this can run twice.
    final set = await teacher.setHomework(
      'org_kapiri',
      HomeworkDraft(
        title: title,
        text: 'Write down everything you sold today, on paper. Take a photo of each page.',
        groupId: '91000000-0000-4000-8000-000000000001',
        dueAt: DateTime.now().add(const Duration(days: 1)),
        points: 10,
        shared: true,
        accepts: HomeworkPageAccepts.both,
        criteria: const [Criterion(title: 'Every sale is there', points: 10, note: 'Even the small ones.')],
        keep: const [],
        uploads: const [],
      ),
    );

    await s.tap('Homework');
    await s.see(find.text('Your costs last month'));
    await s.shot('w1-homework');
    await s.tap('Your costs last month');
    await s.see(find.text('From your teacher'));
    await s.shot('w2-marked');
    await s.tap(find.byTooltip('Back'));

    await s.tap(title);
    await s.see(find.text('Your answer'));
    await s.type('answer', 'Eleven sales. Friday is my best day.');
    final pages = [await s.photo('Friday\n2 chitenge, K200\n1 bag, K85\n3 scarves, K120'), await s.photo('1 chitenge, K100\n4 pins, K40\nTotal K545')];
    Device.choosing = () async => [pages.removeAt(0)];
    addTearDown(() => Device.choosing = Device.opening = null);
    await s.tap('Add a photo or file');
    await s.tap('Add another page');
    await s.see(find.byTooltip('Remove page 2'));
    await s.shot('w3-pages');

    // With no connection nothing is lost, and the page says why it can't go.
    s.wire.on = false;
    await s.tap('Send');
    await s.see(find.textContaining('No connection'));
    await s.shot('w4-offline');
    await s.tap(find.byTooltip('Back'));
    await s.tap(title);
    await s.see(find.byTooltip('Remove page 2'));
    expect(find.text('Eleven sales. Friday is my best day.'), findsOneWidget);

    s.wire.on = true;
    await s.tap('Send');
    await s.see(find.text('You can change it until it’s marked.'));
    await s.shot('w5-sent');
    final answer = (await teacher.getMarking(set.row.id)).answers.single.answer!;
    expect(answer.file!.name, '$title.pdf');
    expect(answer.file!.size, greaterThan(5000));

    // It opens, and then opens again with no connection.
    final opened = <File>[];
    Device.opening = (f) async => opened.add(f);
    await s.tap('$title.pdf');
    await s.see(find.textContaining('On this device'));
    s.wire.on = false;
    await s.tap('$title.pdf');
    expect(opened, hasLength(2));
    expect(String.fromCharCodes(opened.last.readAsBytesSync().take(4)), '%PDF');
    s.wire.on = true;

    await teacher.markAnswer(answer.id, const Mark(grade: null, feedback: 'The bags are missing. Add them.', again: true));
    s.session.woke.value++;
    await s.see(find.text('Your teacher asked for another try'));
    await s.shot('w6-again');
    await s.type('answer', 'Added the bags. Thirteen sales.');
    await s.tap('Send again');
    await s.see(find.text('You can change it until it’s marked.'));
    await teacher.markAnswer(answer.id, const Mark(grade: 9.5, feedback: 'Well counted.', again: false));
    s.session.woke.value++;
    await s.see(find.text('Well counted.'));
    await s.tap(find.byTooltip('Back'));
    await s.see(find.text('9.5 / 10'));

    await s.tap('Library');
    await s.tap('Files');
    await s.see(find.text('Pricing worksheet'));
    await s.shot('w7-files');
    // Once for each fresh set of data.
    if (find.text('I’ve read this').evaluate().isNotEmpty) await s.tap('I’ve read this');
    await s.see(find.text('You’ve read this'));
    await s.tap('Notes from Monday');
    await t.pump(const Duration(seconds: 1));
    expect(opened.last.readAsStringSync(), contains('number of sales'));

    await s.tap('You');
    await s.reach(find.text('Files on this device'));
    await t.drag(find.text('Files on this device'), const Offset(0, 900));
    await s.tap(find.textContaining('Marked: $title'));
    await s.see(find.text('Well counted.'));

    s.size(1200, 780, dark: true);
    await s.shot('w8-wide-dark');
    s.size(360, 740);
    t.platformDispatcher.textScaleFactorTestValue = 1.6;
    addTearDown(t.platformDispatcher.clearTextScaleFactorTestValue);
    await s.shot('w9-large');
    await s.tap(find.byTooltip('Back'));
    await s.tap('Homework');
    await s.shot('w10-large-list');
    t.platformDispatcher.clearTextScaleFactorTestValue();

    // Nothing stays behind after signing out.
    final folder = opened.last.parent.parent.parent;
    expect(folder.existsSync(), true);
    await library.save(Docs.homework, const HomeworkList(homework: []).toJson());
    await s.tap('You');
    await s.tap('Sign out');
    await s.see(find.text('Send me a code'));
    expect(folder.existsSync(), false);
  });
}
