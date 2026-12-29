import 'dart:async';

import 'package:cs_api/cs_api.dart';
import 'package:cs_data/cs_data.dart';
import 'package:cs_design/cs_design.dart';
import 'package:cs_frame/cs_frame.dart';
import 'package:flutter/services.dart';
import 'package:go_router/go_router.dart';

import 'people.dart' show Initials;
import 'router.dart';

/// One piece of homework: who sent it, who hasn't, and what they got.
class MarkingListPage extends StatelessWidget {
  const MarkingListPage(this.id, {super.key});
  final String id;

  Future<void> _remove(BuildContext context, MarkingPage page) async {
    final sent = page.row.sentCount;
    final sure = await askFirst(
      context,
      'Remove this homework?',
      sent == 0 ? 'Your students won’t see it any more.' : '${count(sent, 'answer')}, and any marks, will be removed too. You can’t undo this.',
      yes: 'Remove it',
    );
    if (!sure || !context.mounted) return;
    final library = context.library, academy = context.academy.id;
    if (await attempt(context, () => library.api.removeHomework(id)) && context.mounted) {
      library.refresh(Docs.academyHomework(academy)).ignore();
      library.refresh(Docs.today(academy)).ignore();
      context.canPop() ? context.pop() : context.go('/homework');
    }
  }

  @override
  Widget build(BuildContext context) => DocView(
    doc: Docs.marking(id),
    pull: false,
    builder: (context, page, refresh) {
      final r = page.row;
      bool waiting(StudentAnswer a) => a.answer?.state == HomeworkState.sent;
      final parts = {
        'To mark': page.answers.where(waiting),
        'Trying again': page.answers.where((a) => a.answer?.state == HomeworkState.again),
        'Marked': page.answers.where((a) => a.answer?.state == HomeworkState.marked),
        'Not sent': page.answers.where((a) => a.answer == null),
      };
      return SubPage(
        back: '/homework',
        actions: [
          SquareButton(Icons.edit_outlined, 'Change this homework', () => context.push('/homework/$id/change')),
          const SizedBox(width: 8),
          SquareButton(Icons.delete_outline_rounded, 'Remove this homework', () => _remove(context, page)),
        ],
        child: RefreshIndicator(
          onRefresh: refresh,
          child: Column720(
            children: [
              Semantics(header: true, child: Text(r.title, style: context.text.headlineMedium)),
              const SizedBox(height: 6),
              Text([r.group ?? 'Everyone', due(r.dueAt), 'Out of ${r.points}', if (!r.shared) 'Only staff can see it'].join(' · '), style: context.quiet),
              const SizedBox(height: 20),
              if (page.text?.isNotEmpty ?? false) ...[SelectableText(page.text!, style: context.text.bodyLarge), const SizedBox(height: 16)],
              for (final f in page.files) Padding(padding: const EdgeInsets.only(bottom: 10), child: FileTile(f)),
              if (page.answers.isEmpty) const Empty('No students yet', body: 'When students join, they see this homework too.'),
              for (final MapEntry(:key, :value) in parts.entries)
                if (value.isNotEmpty) ...[
                  Padding(
                    padding: const EdgeInsets.fromLTRB(4, 14, 4, 8),
                    child: Semantics(header: true, child: Text('$key, ${value.length}', style: context.text.titleMedium)),
                  ),
                  Panel(
                    padding: const EdgeInsets.symmetric(vertical: 4),
                    child: Column(children: [for (final a in value) _Row(a, r)]),
                  ),
                ],
            ],
          ),
        ),
      );
    },
  );
}

class _Row extends StatelessWidget {
  const _Row(this.item, this.homework);
  final StudentAnswer item;
  final HomeworkRow homework;

  @override
  Widget build(BuildContext context) {
    final a = item.answer;
    return InkWell(
      onTap: a == null ? null : () => context.push('/homework/${homework.id}/answer/${a.id}'),
      child: MergeSemantics(
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 10),
          child: Row(
            children: [
              Initials(item.person.name),
              const SizedBox(width: 14),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(item.person.name, style: context.text.labelLarge),
                    if (a != null) Text('${day(a.sentAt)}, ${clock(a.sentAt)}${a.late ? ', late' : ''}', style: context.quiet),
                  ],
                ),
              ),
              if (a?.grade != null) Text('${points(a!.grade!)} / ${homework.points}', style: context.text.titleMedium),
              if (a != null && a.grade == null) Icon(Icons.chevron_right_rounded, color: context.tones.sub),
            ],
          ),
        ),
      ),
    );
  }
}

/// One answer, with a place to mark it. Afterwards the next one opens.
class MarkPage extends StatelessWidget {
  const MarkPage({required this.homeworkId, required this.answerId, super.key});
  final String homeworkId, answerId;

  @override
  Widget build(BuildContext context) => DocView(
    doc: Docs.marking(homeworkId),
    pull: false,
    builder: (context, page, _) {
      final item = page.answers.where((a) => a.answer?.id == answerId).firstOrNull;
      return item == null ? SubPage(back: '/homework/$homeworkId', child: const Empty('That answer isn’t here any more')) : _Marking(page, item);
    },
  );
}

class _Marking extends StatefulWidget {
  const _Marking(this.page, this.item);
  final MarkingPage page;
  final StudentAnswer item;
  @override
  State<_Marking> createState() => _MarkingState();
}

class _MarkingState extends State<_Marking> {
  late final _grade = TextEditingController(text: _a.grade == null ? '' : points(_a.grade!));
  late final _words = TextEditingController(text: _a.feedback ?? '');
  Answer get _a => widget.item.answer!;
  bool? _busy;
  String? _problem;

  @override
  void dispose() {
    _grade.dispose();
    _words.dispose();
    super.dispose();
  }

  Future<void> _save({required bool again}) async {
    final r = widget.page.row, words = _words.text.trim(), grade = num.tryParse(_grade.text.replaceAll(',', '.'));
    setState(() => _problem = null);
    if (!again && (grade == null || grade < 0 || grade > r.points)) return setState(() => _problem = 'Type a number from 0 to ${r.points}.');
    if (again && words.isEmpty) return say(context, 'Write what to change first, so they know what to do.');
    FocusScope.of(context).unfocus();
    final library = context.library, academy = context.academy.id, id = _a.id, doc = Docs.marking(r.id), router = GoRouter.of(context);
    setState(() => _busy = again);
    Answer? marked;
    final ok = await attempt(
      context,
      () async => marked = await library.api.markAnswer(id, Mark(grade: again ? null : grade, feedback: words.isEmpty ? null : words, again: again)),
    );
    if (!mounted) return;
    if (!ok) return setState(() => _busy = null);
    // The next one, starting after this one and going round.
    final all = widget.page.answers, at = all.indexWhere((a) => a.answer?.id == id);
    final next = [...all.skip(at + 1), ...all.take(at)].where((a) => a.answer?.state == HomeworkState.sent).firstOrNull;
    say(context, again ? '${widget.item.person.name} has been asked to try again.' : '${widget.item.person.name} got ${points(grade!)} out of ${r.points}.');
    if (next != null) {
      unawaited(router.pushReplacement('/homework/${r.id}/answer/${next.answer!.id}'));
    } else {
      router.canPop() ? router.pop() : router.go('/homework/${r.id}');
    }
    final json = (await library.read(doc))?.toJson();
    if (json != null) {
      await library.save(doc, {
        ...json,
        'answers': [
          for (final a in json['answers'] as List) ((a as Map)['answer'] as Map?)?['id'] == id ? {...a, 'answer': marked!.toJson()} : a,
        ],
      });
    }
    library.refresh(doc).ignore();
    library.refresh(Docs.academyHomework(academy)).ignore();
    library.refresh(Docs.today(academy)).ignore();
  }

  @override
  Widget build(BuildContext context) {
    final r = widget.page.row, a = _a, left = widget.page.answers.where((x) => x.answer?.state == HomeworkState.sent).length;
    final marking = Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        if (widget.page.criteria.isNotEmpty) ...[CriteriaPanel(widget.page.criteria), const SizedBox(height: 16)],
        TextField(
          key: const ValueKey('grade'),
          controller: _grade,
          keyboardType: const TextInputType.numberWithOptions(decimal: true),
          inputFormatters: [FilteringTextInputFormatter.allow(RegExp('[0-9.,]')), LengthLimitingTextInputFormatter(6)],
          style: context.text.titleLarge,
          onChanged: (_) => _problem == null ? null : setState(() => _problem = null),
          decoration: InputDecoration(labelText: 'Mark', suffixText: 'out of ${r.points}', errorText: _problem),
        ),
        const SizedBox(height: 12),
        TextField(
          key: const ValueKey('feedback'),
          controller: _words,
          minLines: 3,
          maxLines: 10,
          maxLength: 4000,
          textCapitalization: TextCapitalization.sentences,
          decoration: const InputDecoration(hintText: 'What went well, and what to do next', counterText: ''),
        ),
        const SizedBox(height: 16),
        Btn(
          a.state == HomeworkState.marked ? 'Change the mark' : 'Give this mark',
          wide: true,
          busy: _busy == false,
          onTap: _busy != null ? null : () => _save(again: false),
        ),
        const SizedBox(height: 10),
        Btn.quiet('Ask for another try', wide: true, busy: _busy == true, onTap: _busy != null ? null : () => _save(again: true)),
      ],
    );
    final work = Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Row(
          children: [
            Initials(widget.item.person.name),
            const SizedBox(width: 14),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Semantics(header: true, child: Text(widget.item.person.name, style: context.text.titleLarge)),
                  Text('Sent ${dayIn(a.sentAt)}, ${clock(a.sentAt)}${a.late ? ', late' : ''}', style: context.quiet),
                ],
              ),
            ),
          ],
        ),
        const SizedBox(height: 18),
        AnswerBody(a),
      ],
    );
    final wide = MediaQuery.sizeOf(context).width >= 980;
    return SubPage(
      back: '/homework/${r.id}',
      title: left > 1 && a.state == HomeworkState.sent ? '${r.title}, $left to mark' : r.title,
      child: Column720(
        max: wide ? 1080 : 720,
        children: [
          if (wide)
            Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Expanded(flex: 3, child: work),
                const SizedBox(width: 28),
                Expanded(flex: 2, child: marking),
              ],
            )
          else ...[
            work,
            const SizedBox(height: 24),
            marking,
          ],
        ],
      ),
    );
  }
}
