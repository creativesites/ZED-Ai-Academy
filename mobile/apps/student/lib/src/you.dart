import 'package:cs_api/cs_api.dart';
import 'package:cs_data/cs_data.dart';
import 'package:cs_design/cs_design.dart';
import 'package:cs_frame/cs_frame.dart';
import 'package:cs_worlds/cs_worlds.dart';
import 'package:go_router/go_router.dart';

import 'live_class.dart';
import 'world.dart';

class YouPage extends StatefulWidget {
  const YouPage({super.key});
  @override
  State<YouPage> createState() => _YouPageState();
}

class _YouPageState extends State<YouPage> {
  Stream<int>? _waiting;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _waiting ??= context.library.waiting;
  }

  @override
  Widget build(BuildContext context) => DocView(
    doc: Docs.me,
    builder: (context, me, _) => Column720(
      padding: const EdgeInsets.fromLTRB(20, 16, 20, 32),
      children: [
        Semantics(header: true, child: Text(me.name ?? 'You', style: context.text.headlineMedium)),
        if (me.email != null)
          Padding(
            padding: const EdgeInsets.only(top: 4),
            child: Text(me.email!, style: context.quiet),
          ),
        const SizedBox(height: 20),
        StreamBuilder(
          stream: _waiting,
          builder: (context, s) => (s.data ?? 0) == 0
              ? const SizedBox.shrink()
              : Padding(
                  padding: const EdgeInsets.only(bottom: 14),
                  child: Panel(child: Text('${count(s.data!, 'thing')} you did or wrote will be sent when you’re online.', style: context.text.bodyMedium)),
                ),
        ),
        if (me.memberships.isNotEmpty) ...[
          Panel(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Text('Your academies', style: context.text.titleMedium),
                const SizedBox(height: 4),
                for (final m in me.memberships) Fact(m.academy.name, m.role.label),
              ],
            ),
          ),
          const SizedBox(height: 14),
        ],
        if (worldsSupported) const Padding(padding: EdgeInsets.only(bottom: 14), child: WorldDoor(WorldPlace.campus)),
        const _News(),
        const RemindSwitch(),
        const KeptFiles(),
        Btn.quiet('Sign out', wide: true, onTap: () => signOut(context)),
        const SizedBox(height: 10),
        Center(
          child: TextButton(
            onPressed: () => deleteAccount(context),
            child: Text('Delete my account', style: context.quiet),
          ),
        ),
        const SizedBox(height: 8),
        TextButton(
          onPressed: () => showLicensePage(context: context, applicationName: 'CS Learn', applicationVersion: context.session.version),
          child: Text('Version ${context.session.version}, and licences', style: context.text.bodySmall!.copyWith(color: context.tones.sub)),
        ),
      ],
    ),
  );
}

class _News extends StatefulWidget {
  const _News();
  @override
  State<_News> createState() => _NewsState();
}

class _NewsState extends State<_News> {
  Stream<NoticeList?>? _notices;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_notices != null) return;
    final library = context.library;
    _notices = library.watch(Docs.notices);
    // Seen once shown here.
    library.refresh(Docs.notices).then((n) async {
      if (n.notices.any((x) => !x.read)) await library.api.readNotices();
    }).ignore();
  }

  @override
  Widget build(BuildContext context) => StreamBuilder(
    stream: _notices,
    builder: (context, s) {
      final notices = s.data?.notices ?? const <Notice>[];
      if (notices.isEmpty) return const SizedBox.shrink();
      return Padding(
        padding: const EdgeInsets.only(bottom: 14),
        child: Panel(
          padding: const EdgeInsets.fromLTRB(18, 18, 18, 8),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Text('News', style: context.text.titleMedium),
              const SizedBox(height: 6),
              for (final n in notices.take(12))
                InkWell(
                  onTap: n.classKey != null
                      ? () => context.push(recapPath(n.classKey!))
                      : n.homeworkId != null
                      ? () => context.push('/homework/${n.homeworkId}')
                      : n.roomId != null
                      ? () => context.push('/messages/${n.roomId}')
                      : n.type == 'class_schedule'
                      ? () => context.go('/timetable')
                      : n.courseId == null
                      ? null
                      : () => context.go('/course/${n.courseId}'),
                  child: Padding(
                    padding: const EdgeInsets.symmetric(vertical: 10),
                    child: Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(n.title, style: context.text.labelLarge!.copyWith(fontWeight: n.read ? FontWeight.w500 : FontWeight.w600)),
                              if (n.body != null) Text(n.body!, style: context.quiet),
                            ],
                          ),
                        ),
                        const SizedBox(width: 12),
                        Text(day(n.at), style: context.text.bodySmall!.copyWith(color: context.tones.sub)),
                      ],
                    ),
                  ),
                ),
            ],
          ),
        ),
      );
    },
  );
}
