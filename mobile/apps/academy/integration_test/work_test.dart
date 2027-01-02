import 'package:cs_academy/src/router.dart';
import 'package:cs_api/cs_api.dart';
import 'package:cs_frame/cs_frame.dart';
import 'package:cs_frame/testing.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:integration_test/integration_test.dart';

/// Homework and files, against the real server. Start it afresh first.
void main() {
  IntegrationTestWidgetsFlutterBinding.ensureInitialized();

  testWidgets('a teacher sets homework, marks what comes back, and shares a file', (t) async {
    final s = Stage(t);
    final run = DateTime.now().millisecondsSinceEpoch, title = 'Talk to a customer $run';
    addTearDown(t.view.reset);
    s.size(390, 844);
    await s.open(
      (session) => CsApp(session: session, name: 'CS Learn Academy', welcome: '', router: academyRouter),
      store: 'awork_$run',
    );
    await s.signIn('teacher');
    await s.see(find.text('Mark homework'));
    await s.shot('v1-today');
    await s.tap('Teaching');
    await s.shot('v2-teaching');
    await s.tap('Homework');
    await s.see(find.text('To mark'));
    await s.shot('v3-list');

    await s.tap('Set homework');
    await s.tap(find.text('Set homework').last);
    await s.see(find.text('Give it a name first.'));
    await s.type('title', title);
    await s.type('text', 'Ask one customer why they chose you. Write what they said.');
    Device.choosing = () async => [await s.photo('Questions to ask', name: 'Questions.png')];
    addTearDown(() => Device.choosing = Device.opening = null);
    await s.tap('Add a file');
    await s.see(find.text('Questions.png'));
    await s.shot('v4-form');
    await s.tap('Split the mark into parts');
    await s.type('part0', 'Their own words');
    await s.type('points0', '6');
    await s.tap('Add a part');
    await s.type('part1', 'What you learned');
    await s.type('points1', '4');
    await s.see(find.text('Out of 10'));
    await s.shot('v5-form');
    await s.tap(find.text('Set homework').last);
    await s.see(find.textContaining('Not sent, '));
    await s.shot('v6-set');

    // Two students answer, one with a photo.
    final paul = apiAs('user_paul'), kelvin = apiAs('user_kelvin');
    final id = (await paul.getHomework()).homework.firstWhere((h) => h.title == title).id;
    final page = await s.photo('She said the colours last longer than the ones in town.');
    final to = await paul.startUpload(UploadRequest(academyId: 'org_kapiri', use: UploadRequestUse.answer, name: 'My page.png', size: page.file.lengthSync()));
    await paul.upload(to, page.file);
    await paul.sendHomework(
      id,
      AnswerDraft(
        text: 'I asked Mrs Mbewe.',
        link: null,
        upload: Uploaded(path: to.path, name: 'My page.png'),
        keepFile: false,
      ),
    );
    await kelvin.sendHomework(id, const AnswerDraft(text: 'He said price.', link: 'https://example.com/notes', upload: null, keepFile: false));
    s.session.woke.value++;
    await s.see(find.text('To mark, 2'));
    await s.shot('v7-answers');

    await s.tap('Paul Mumba');
    await s.see(find.bySemanticsLabel(RegExp('Picture, My page')));
    await t.pump(const Duration(seconds: 1));
    await s.shot('v8-mark');
    await s.type('grade', '11');
    await s.tap('Give this mark');
    await s.see(find.text('Type a number from 0 to 10.'));
    await s.type('grade', '8,5');
    await s.type('feedback', 'Lovely detail.');
    await s.tap('Give this mark');
    // It goes on to the next one by itself, round to the start of the list.
    await s.see(find.text('Kelvin Mwila'));
    await s.see(find.text('Paul Mumba got 8.5 out of 10.'));
    await s.tap('Ask for another try');
    await s.see(find.textContaining('Write what to change first'));
    await s.type('feedback', 'Ask one more question.');
    await s.tap('Ask for another try');
    await s.see(find.text('Trying again, 1'));
    await s.shot('v9-done');
    expect((await paul.openHomework(id)).homework.grade, 8.5);
    expect((await kelvin.openHomework(id)).homework.state, HomeworkState.again);

    // On a computer the work and the mark sit side by side.
    s.size(1200, 780, dark: true);
    await s.tap('Paul Mumba');
    await s.see(find.text('Change the mark'));
    await t.pump(const Duration(seconds: 1));
    await s.shot('v10-wide-dark');
    await s.tap(find.byTooltip('Back'));
    s.size(390, 844);
    await s.tap(find.byTooltip('Remove this homework'));
    await s.see(find.textContaining('2 answers'));
    await s.tap('Remove it');
    await s.gone(find.text(title));
    await s.tap(find.byTooltip('Back'));

    await s.tap('Files');
    await s.see(find.text('Next term plan'));
    await s.shot('v11-files');
    await s.tap('Add a file or link');
    Device.choosing = () async => [await s.photo('K100, K85, K40', name: 'price_list_$run.png')];
    await s.tap('Choose a file');
    await s.see(find.text('price list $run'));
    await s.tap('Worksheets');
    await s.shot('v12-add');
    await s.tap('Save');
    await s.see(find.byTooltip('Change price list $run'));
    expect((await paul.getFiles()).files.where((f) => f.title == 'price list $run').single.folder, 'Worksheets');
    await s.tap(find.byTooltip('Change price list $run'));
    await s.tap(find.byTooltip('Remove this file'));
    await s.tap('Remove it');
    await s.gone(find.text('price list $run'));
    t.platformDispatcher.textScaleFactorTestValue = 1.6;
    addTearDown(t.platformDispatcher.clearTextScaleFactorTestValue);
    await s.shot('v13-large');
  });
}
