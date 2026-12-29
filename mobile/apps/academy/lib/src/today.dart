import 'package:cs_api/cs_api.dart';
import 'package:cs_data/cs_data.dart';
import 'package:cs_design/cs_design.dart';
import 'package:cs_frame/cs_frame.dart';
import 'package:go_router/go_router.dart';

import 'router.dart';
import 'teach.dart';

class TodayPage extends StatelessWidget {
  const TodayPage({super.key});

  Widget _class(BuildContext context, ClassTime c) {
    final now = DateTime.now(), on = c.state == ClassTimeState.on;
    final ready = c.state == ClassTimeState.planned && c.startsAt.difference(now).inMinutes < 30 && now.isBefore(c.endsAt);
    void go() => context.push(teachPath(c));
    return ClassCard(
      c,
      onTap: go,
      action: on || ready ? Btn(on ? 'Go to class' : 'Get ready to teach', wide: true, onTap: go) : null,
    );
  }

  @override
  Widget build(BuildContext context) => DocView(
    key: ValueKey(context.academy.id),
    doc: Docs.today(context.academy.id),
    builder: (context, today, refresh) {
      final waiting = [
        if (today.toFinish.isNotEmpty) '${count(today.toFinish.length, 'class', 'classes')} to finish',
        if (today.toMark > 0) '${count(today.toMark, 'answer')} to mark',
        if (today.payments.isNotEmpty) '${count(today.payments.length, 'payment')} to check',
      ];
      return Column720(
        padding: const EdgeInsets.fromLTRB(20, 16, 20, 32),
        children: [
          Semantics(header: true, child: Text('Today', style: context.text.headlineMedium)),
          const SizedBox(height: 4),
          Text(waiting.isEmpty ? 'Nothing is waiting for you.' : '${waiting.join(', ')}.', style: context.quiet),
          const SizedBox(height: 20),
          for (final c in today.toFinish)
            Padding(
              key: ValueKey(c.key),
              padding: const EdgeInsets.only(bottom: 12),
              child: Panel(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Text('Finish ${c.topic ?? c.title}', style: context.text.titleLarge),
                    const SizedBox(height: 2),
                    Text('${day(c.startsAt)}, ${clock(c.startsAt)}. Check the register, and everyone gets the recap.', style: context.quiet),
                    const SizedBox(height: 14),
                    Btn('Finish it', onTap: () => context.push(teachPath(c))),
                  ],
                ),
              ),
            ),
          if (today.toMark > 0)
            Padding(
              padding: const EdgeInsets.only(bottom: 12),
              child: Panel(
                onTap: () => context.push('/homework'),
                child: Row(
                  children: [
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text('Mark homework', style: context.text.titleLarge),
                          const SizedBox(height: 2),
                          Text('${count(today.toMark, 'answer')} waiting', style: context.quiet),
                        ],
                      ),
                    ),
                    Icon(Icons.chevron_right_rounded, color: context.tones.sub),
                  ],
                ),
              ),
            ),
          for (final p in today.payments)
            Padding(
              key: ValueKey(p.payment.id),
              padding: const EdgeInsets.only(bottom: 12),
              child: PaymentCard(p, onDecided: refresh),
            ),
          if (today.payments.isNotEmpty) const SizedBox(height: 14),
          const RemindMe(),
          Padding(
            padding: const EdgeInsets.fromLTRB(4, 0, 4, 8),
            child: Semantics(header: true, child: Text('Classes', style: context.text.titleMedium)),
          ),
          if (today.classes.isEmpty)
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 4),
              child: Text('No classes today.', style: context.quiet),
            ),
          for (final c in today.classes) Padding(padding: const EdgeInsets.only(bottom: 10), child: _class(context, c)),
        ],
      );
    },
  );
}

/// One payment to compare with the phone or bank. Confirming opens the course for the student.
class PaymentCard extends StatefulWidget {
  const PaymentCard(this.item, {required this.onDecided, super.key});
  final PaymentToDecide item;
  final Future<void> Function() onDecided;
  @override
  State<PaymentCard> createState() => _PaymentCardState();
}

class _PaymentCardState extends State<PaymentCard> {
  PaymentDecisionDecision? _busy;

  Future<void> _decide(PaymentDecisionDecision decision, {String? note}) async {
    setState(() => _busy = decision);
    final api = context.session.api, id = widget.item.payment.id, name = widget.item.person.name, again = widget.onDecided;
    // The card goes once this works, so the message and its way back belong to the page.
    final messenger = ScaffoldMessenger.of(context);
    final ok = await attempt(context, () => api.decidePayment(id, PaymentDecision(decision: decision, note: note)));
    if (ok) {
      messenger
        ..hideCurrentSnackBar()
        ..showSnackBar(
          SnackBar(
            persist: false,
            duration: const Duration(seconds: 8),
            content: Text(decision == PaymentDecisionDecision.confirm ? 'The course is open for $name.' : '$name has been told.'),
            action: SnackBarAction(
              label: 'Undo',
              onPressed: () async {
                try {
                  await api.decidePayment(id, const PaymentDecision(decision: PaymentDecisionDecision.reopen, note: null));
                } on Exception catch (e) {
                  messenger.showSnackBar(SnackBar(content: Text('$e')));
                }
                await again();
              },
            ),
          ),
        );
      await again();
    }
    if (mounted) setState(() => _busy = null);
  }

  Future<void> _notFound() async {
    final note = await showDialog<String>(context: context, builder: (_) => _NotFound(widget.item));
    if (note != null && mounted) await _decide(PaymentDecisionDecision.notFound, note: note.isEmpty ? null : note);
  }

  @override
  Widget build(BuildContext context) {
    final p = widget.item.payment;
    return Panel(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Text('${widget.item.person.name} sent ${money(p.amount, p.currency)}', style: context.text.titleLarge),
          const SizedBox(height: 2),
          Text('For ${widget.item.courseTitle}', style: context.quiet),
          const SizedBox(height: 10),
          if (p.method != null) Fact('With', p.method!.label),
          if (p.phone?.isNotEmpty ?? false) Fact('From', p.phone!, copy: true),
          if (p.reference?.isNotEmpty ?? false) Fact(p.method == PaymentMethod.cash ? 'Given to' : 'Transaction ID', p.reference!, copy: true),
          Fact('Told you', '${day(p.sentAt)}, ${clock(p.sentAt)}'),
          const SizedBox(height: 16),
          Row(
            children: [
              Expanded(
                child: Btn(
                  'It arrived',
                  busy: _busy == PaymentDecisionDecision.confirm,
                  onTap: _busy != null ? null : () => _decide(PaymentDecisionDecision.confirm),
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: Btn.quiet('Can’t find it', busy: _busy == PaymentDecisionDecision.notFound, onTap: _busy != null ? null : _notFound),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

class _NotFound extends StatefulWidget {
  const _NotFound(this.item);
  final PaymentToDecide item;
  @override
  State<_NotFound> createState() => _NotFoundState();
}

class _NotFoundState extends State<_NotFound> {
  final _note = TextEditingController();
  @override
  void dispose() {
    _note.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => AlertDialog(
    backgroundColor: context.tones.panel,
    title: Text('Can’t find this payment?', style: context.text.titleLarge),
    content: Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Text('${widget.item.person.name} will be asked to check the details and send them again.', style: context.text.bodyMedium),
        const SizedBox(height: 16),
        TextField(
          controller: _note,
          maxLength: 300,
          maxLines: 3,
          minLines: 1,
          decoration: const InputDecoration(labelText: 'Add a note, if you like', counterText: ''),
        ),
      ],
    ),
    actions: [
      Btn.quiet('Cancel', onTap: () => Navigator.pop(context)),
      Btn('Tell them', onTap: () => Navigator.pop(context, _note.text.trim())),
    ],
  );
}
