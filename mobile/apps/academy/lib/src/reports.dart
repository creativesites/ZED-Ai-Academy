import 'package:cs_api/cs_api.dart';
import 'package:cs_data/cs_data.dart';
import 'package:cs_design/cs_design.dart';
import 'package:cs_frame/cs_frame.dart';
import 'package:go_router/go_router.dart';

import 'router.dart';

/// Messages people asked the academy to look at.
class ReportsPage extends StatelessWidget {
  const ReportsPage({super.key});

  @override
  Widget build(BuildContext context) => SubPage(
    back: '/academy',
    child: DocView(
      doc: Docs.reports(context.academy.id),
      builder: (context, list, refresh) => Column720(
        children: [
          Semantics(header: true, child: Text('Reported messages', style: context.text.headlineMedium)),
          const SizedBox(height: 20),
          if (list.messages.isEmpty) const Empty('Nothing waiting', body: 'Reports from your rooms show here.'),
          for (final m in list.messages) _Report(m, refresh, key: ValueKey(m.messageId)),
        ],
      ),
    ),
  );
}

class _Report extends StatefulWidget {
  const _Report(this.m, this.refresh, {super.key});
  final Reported m;
  final Future<void> Function() refresh;
  @override
  State<_Report> createState() => _ReportState();
}

class _ReportState extends State<_Report> {
  bool _busy = false;

  Future<void> _do(Future<Object?> Function(Api api) work, String done) async {
    setState(() => _busy = true);
    final api = context.library.api;
    final ok = await attempt(context, () async => work(api));
    if (ok) await widget.refresh();
    if (!mounted) return;
    setState(() => _busy = false);
    if (ok) say(context, done);
  }

  @override
  Widget build(BuildContext context) {
    final m = widget.m;
    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: Panel(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text('${m.by} in ${m.room} · ${day(m.at)}', style: context.quiet),
            const SizedBox(height: 6),
            Text(m.text, style: context.text.bodyLarge),
            const SizedBox(height: 10),
            Text('Reported by ${m.reporters.join(', ')}', style: context.quiet),
            for (final r in m.reasons) Text('“$r”', style: context.quiet.copyWith(color: context.tones.ink)),
            const SizedBox(height: 12),
            Wrap(
              spacing: 10,
              runSpacing: 10,
              children: [
                Btn(
                  'Remove it',
                  busy: _busy,
                  onTap: () async {
                    if (!await askFirst(context, 'Remove this message?', 'Nobody in the room will see it any more.', yes: 'Remove') || !mounted) return;
                    await _do((api) => api.removeMessage(m.messageId), 'Removed.');
                  },
                ),
                Btn.quiet('Leave it', onTap: _busy ? null : () => _do((api) => api.dismissReport(m.messageId), 'Left as it is.')),
                Btn.quiet('Open the room', onTap: () => context.push('/messages/${m.roomId}')),
              ],
            ),
          ],
        ),
      ),
    );
  }
}
