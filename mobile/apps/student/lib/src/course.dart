import 'package:cs_api/cs_api.dart';
import 'package:cs_data/cs_data.dart';
import 'package:cs_design/cs_design.dart';
import 'package:cs_frame/cs_frame.dart';
import 'package:cs_lessons/cs_lessons.dart';
import 'package:go_router/go_router.dart';

import 'tutor.dart';

class CoursePage extends StatelessWidget {
  const CoursePage(this.id, {super.key});
  final String id;

  @override
  Widget build(BuildContext context) => SubPage(
    back: '/library',
    child: DocView(
      doc: Docs.course(id),
      builder: (context, d, refresh) =>
          InColourOf(d.course.academy.tint, child: Builder(builder: (context) => context.isWide ? _wide(context, d) : _narrow(context, d))),
    ),
  );

  Widget _narrow(BuildContext context, CourseDetail d) => ListView(
    padding: EdgeInsets.fromLTRB(20, 8, 20, 32 + MediaQuery.paddingOf(context).bottom),
    children: [
      Center(child: SizedBox(width: 176, child: _cover(d))),
      const SizedBox(height: 26),
      _About(d),
      const SizedBox(height: 28),
      _Contents(d),
    ],
  );

  Widget _wide(BuildContext context, CourseDetail d) => ListView(
    padding: const EdgeInsets.fromLTRB(28, 16, 28, 40),
    children: [
      Center(
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 1000),
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              SizedBox(width: 230, child: _cover(d)),
              const SizedBox(width: 40),
              Expanded(
                child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [_About(d), const SizedBox(height: 28), _Contents(d)]),
              ),
            ],
          ),
        ),
      ),
    ],
  );

  Widget _cover(CourseDetail d) => Hero(
    tag: 'book-${d.course.id}',
    child: BookCover(id: d.course.id, title: d.course.title, band: d.course.access == CourseCardAccess.none ? priceOf(d.course.price) : null),
  );
}

class _About extends StatefulWidget {
  const _About(this.d);
  final CourseDetail d;
  @override
  State<_About> createState() => _AboutState();
}

class _AboutState extends State<_About> {
  bool _busy = false;

  Future<void> _do(Future<void> Function() work) async {
    setState(() => _busy = true);
    await attempt(context, work);
    if (mounted) setState(() => _busy = false);
  }

  @override
  Widget build(BuildContext context) {
    final d = widget.d, c = d.course, library = context.library;
    final selling = context.session.config?.selling ?? false;
    final preview = d.chapters.expand((ch) => ch.lessons).where((l) => !l.locked).firstOrNull;
    final details = [c.academy.name, if (c.level?.isNotEmpty ?? false) capital(c.level!), count(c.lessonCount, 'lesson')].join(' · ');
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Semantics(header: true, child: Text(c.title, style: context.text.headlineMedium)),
        const SizedBox(height: 6),
        Text(details, style: context.quiet),
        if (c.description?.isNotEmpty ?? false) ...[const SizedBox(height: 14), Text(c.description!, style: context.text.bodyLarge)],
        const SizedBox(height: 20),
        if (c.access == CourseCardAccess.open) ...[
          if (c.doneCount > 0) ...[
            ProgressLine(done: c.doneCount, of: c.lessonCount),
            const SizedBox(height: 8),
            Text('${c.doneCount} of ${c.lessonCount} done', style: context.quiet),
            const SizedBox(height: 16),
          ],
          if (c.next != null)
            Btn(c.doneCount == 0 ? 'Start' : 'Carry on', wide: true, onTap: () => context.go('/course/${c.id}/lesson/${c.next!.id}'))
          else if (c.lessonCount > 0)
            Btn(
              'See your certificate',
              wide: true,
              busy: _busy,
              onTap: () => _do(() async {
                final certificate = await library.api.getCertificate(c.id);
                if (context.mounted) await openLink(context, certificate.url);
              }),
            ),
          const SizedBox(height: 8),
          if (c.doneCount > 0) ...[
            Btn.quiet('Go over it with your tutor', icon: Icons.mic_none_rounded, wide: true, onTap: () => context.push(TutorStartAt.course(c.id).path)),
            const SizedBox(height: 8),
          ],
          _Keep(c.id),
        ] else if (c.access == CourseCardAccess.waiting)
          _Waiting(d)
        else if (c.price == null)
          Btn(
            'Start this course',
            wide: true,
            busy: _busy,
            onTap: () => _do(() async {
              final started = await library.api.startFreeCourse(c.id);
              await library.save(Docs.course(c.id), started.toJson());
              await library.refresh(Docs.myCourses);
            }),
          )
        else if (selling) ...[
          if (d.payment?.status == PaymentStatus.notFound) ...[_NotFound(d.payment!), const SizedBox(height: 14)],
          Btn('Get this course for ${priceOf(c.price)}', wide: true, onTap: () => context.go('/course/${c.id}/pay')),
          if (preview != null) ...[
            const SizedBox(height: 8),
            Btn.quiet('Try the first lesson free', wide: true, onTap: () => context.go('/course/${c.id}/lesson/${preview.id}')),
          ],
        ] else
          Text('You don’t have this course.', style: context.quiet),
      ],
    );
  }
}

class _Waiting extends StatelessWidget {
  const _Waiting(this.d);
  final CourseDetail d;

  @override
  Widget build(BuildContext context) {
    final p = d.payment;
    final preview = d.chapters.expand((ch) => ch.lessons).where((l) => !l.locked && !l.done).firstOrNull;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Panel(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Text('Waiting for ${d.course.academy.name}', style: context.text.titleMedium),
              const SizedBox(height: 4),
              Text('They’re checking that your money arrived. The whole course opens when they say yes. The first part is open now.', style: context.quiet),
              if (p != null) ...[
                const SizedBox(height: 10),
                Fact('Sent', money(p.amount, p.currency)),
                if (p.method != null) Fact('With', p.method!.label),
                if (p.reference?.isNotEmpty ?? false) Fact('Transaction ID', p.reference!),
              ],
            ],
          ),
        ),
        const SizedBox(height: 14),
        if (preview != null) Btn('Start the first part', wide: true, onTap: () => context.go('/course/${d.course.id}/lesson/${preview.id}')),
        if (context.session.config?.selling ?? false) ...[
          const SizedBox(height: 8),
          Btn.quiet('Change what you told them', wide: true, onTap: () => context.go('/course/${d.course.id}/pay')),
        ],
      ],
    );
  }
}

class _NotFound extends StatelessWidget {
  const _NotFound(this.payment);
  final Payment payment;
  @override
  Widget build(BuildContext context) => Panel(
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Text('The academy couldn’t find your payment', style: context.text.titleMedium!.copyWith(color: context.tones.no)),
        const SizedBox(height: 4),
        Text(payment.note?.isNotEmpty ?? false ? 'They said: ${payment.note}' : 'Check the transaction ID, then send the details again.', style: context.quiet),
      ],
    ),
  );
}

/// Saves the whole course on this device, for learning with no connection.
class _Keep extends StatefulWidget {
  const _Keep(this.id);
  final String id;
  @override
  State<_Keep> createState() => _KeepState();
}

class _KeepState extends State<_Keep> {
  bool _busy = false;
  Stream<Set<String>>? _kept;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _kept ??= context.library.downloads;
  }

  @override
  Widget build(BuildContext context) => StreamBuilder(
    stream: _kept,
    builder: (context, s) {
      final kept = s.data?.contains(widget.id) ?? false;
      final library = context.library;
      final button = Btn.quiet(
        kept ? 'Saved on this device' : 'Save for offline',
        icon: kept ? Icons.check_rounded : Icons.download_rounded,
        wide: true,
        busy: _busy,
        onTap: () async {
          if (kept) {
            await library.removeDownload(widget.id);
            if (context.mounted) say(context, 'Removed from this device.', action: 'Undo', onAction: () => library.download(widget.id));
            return;
          }
          setState(() => _busy = true);
          await attempt(context, () => library.download(widget.id));
          if (mounted) setState(() => _busy = false);
        },
      );
      if (!kept) return button;
      return Column(
        children: [
          button,
          const SizedBox(height: 8),
          Text('Videos and pictures still need a connection.', style: context.text.bodySmall!.copyWith(color: context.tones.sub)),
        ],
      );
    },
  );
}

class _Contents extends StatelessWidget {
  const _Contents(this.d);
  final CourseDetail d;

  @override
  Widget build(BuildContext context) {
    final t = context.tones;
    final number = {for (final (i, l) in d.chapters.expand((ch) => ch.lessons).indexed) l.id: i + 1};
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        for (final ch in d.chapters) ...[
          Padding(
            padding: const EdgeInsets.fromLTRB(4, 0, 4, 8),
            child: Semantics(header: true, child: Text(ch.title, style: context.text.titleMedium)),
          ),
          Panel(
            padding: EdgeInsets.zero,
            child: Column(
              children: [
                for (final (i, l) in ch.lessons.indexed) ...[
                  if (i > 0) const Padding(padding: EdgeInsets.only(left: 54), child: Divider()),
                  Semantics(
                    label:
                        '${l.title}. ${l.locked
                            ? 'Locked'
                            : l.done
                            ? 'Done'
                            : 'Not done'}',
                    button: !l.locked,
                    excludeSemantics: true,
                    onTap: l.locked ? null : () => context.go('/course/${d.course.id}/lesson/${l.id}'),
                    child: InkWell(
                      onTap: l.locked ? null : () => context.go('/course/${d.course.id}/lesson/${l.id}'),
                      child: ConstrainedBox(
                        constraints: const BoxConstraints(minHeight: 54),
                        child: Padding(
                          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                          child: Row(
                            children: [
                              SizedBox(
                                width: 26,
                                child: l.done ? Icon(Icons.check_rounded, size: 20, color: t.yes) : Text('${number[l.id]}', style: context.quiet),
                              ),
                              const SizedBox(width: 12),
                              Expanded(
                                child: Text(l.title, style: context.text.bodyMedium!.copyWith(color: l.locked ? t.sub : t.ink)),
                              ),
                              if (l.locked) Icon(Icons.lock_outline_rounded, size: 18, color: t.sub),
                              if (l.id == d.course.next?.id && !l.locked) Text('Next', style: context.text.bodySmall!.copyWith(color: t.sub)),
                            ],
                          ),
                        ),
                      ),
                    ),
                  ),
                ],
              ],
            ),
          ),
          const SizedBox(height: 22),
        ],
      ],
    );
  }
}
