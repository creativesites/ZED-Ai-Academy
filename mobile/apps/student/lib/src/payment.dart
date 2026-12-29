import 'package:cs_api/cs_api.dart';
import 'package:cs_data/cs_data.dart';
import 'package:cs_design/cs_design.dart';
import 'package:cs_frame/cs_frame.dart';
import 'package:flutter/services.dart';
import 'package:go_router/go_router.dart';

import 'lesson.dart';

/// No payment company yet: the student sends the money, says how, and the academy confirms it.
class PaymentPage extends StatelessWidget {
  const PaymentPage(this.courseId, {super.key});
  final String courseId;

  @override
  Widget build(BuildContext context) => WithCourse(
    courseId,
    builder: (context, course) => SubPage(
      back: '/course/$courseId',
      title: course?.course.title ?? '',
      child: DocView(
        doc: Docs.checkout(courseId),
        pull: false,
        builder: (context, checkout, _) => _Pay(courseId, checkout, course?.course.academy.name ?? 'The academy'),
      ),
    ),
  );
}

class _Pay extends StatefulWidget {
  const _Pay(this.courseId, this.checkout, this.academy);
  final String courseId, academy;
  final Checkout checkout;
  @override
  State<_Pay> createState() => _PayState();
}

class _PayState extends State<_Pay> {
  late final _phone = TextEditingController(text: widget.checkout.payment?.phone);
  late final _reference = TextEditingController(text: widget.checkout.payment?.reference);
  late PaymentMethod? _method = widget.checkout.payment?.method ?? widget.checkout.accounts.firstOrNull?.method;
  bool _busy = false, _asked = false;

  @override
  void dispose() {
    _phone.dispose();
    _reference.dispose();
    super.dispose();
  }

  String? get _phoneProblem {
    if (!(_method?.isPhone ?? false)) return null;
    final digits = _phone.text.replaceAll(RegExp(r'\D'), '');
    return digits.length < 9 ? 'The number you sent the money from.' : null;
  }

  Future<void> _send() async {
    setState(() => _asked = true);
    if (_phoneProblem != null) return;
    setState(() => _busy = true);
    final library = context.library;
    final ok = await attempt(context, () async {
      final phone = _phone.text.trim(), reference = _reference.text.trim();
      await library.api.sendPayment(
        widget.courseId,
        PaymentRequest(method: _method!, phone: phone.isEmpty ? null : phone, reference: reference.isEmpty ? null : reference),
      );
    });
    if (ok) {
      // Told. A failed refresh here must not read as a failed payment.
      for (final doc in [Docs.course(widget.courseId), Docs.myCourses]) {
        try {
          await library.refresh(doc);
        } on Exception catch (_) {}
      }
    }
    if (!mounted) return;
    setState(() => _busy = false);
    if (ok) context.go('/course/${widget.courseId}');
  }

  @override
  Widget build(BuildContext context) {
    final c = widget.checkout, price = priceOf(c.price);
    final methods = {for (final a in c.accounts) a.method}.toList();
    if (methods.isEmpty) {
      return Empty('Not ready to take payments', body: '${widget.academy} hasn’t said where to send the money yet. Ask them, or try again later.');
    }
    final accounts = c.accounts.where((a) => a.method == _method);
    return Column720(
      max: 520,
      children: [
        Semantics(header: true, child: Text('Send $price', style: context.text.headlineMedium)),
        const SizedBox(height: 6),
        Text('${widget.academy} checks each payment, then opens the course for you.', style: context.quiet),
        const SizedBox(height: 22),
        Wrap(
          spacing: 8,
          runSpacing: 8,
          children: [
            for (final m in methods)
              Semantics(
                selected: m == _method,
                button: true,
                child: Material(
                  color: m == _method ? context.tones.fill : context.tones.soft,
                  borderRadius: BorderRadius.circular(14),
                  clipBehavior: Clip.antiAlias,
                  child: InkWell(
                    onTap: () => setState(() => _method = m),
                    child: Padding(
                      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 13),
                      child: Text(m.label, style: context.text.labelLarge!.copyWith(color: m == _method ? context.tones.onFill : context.tones.ink)),
                    ),
                  ),
                ),
              ),
          ],
        ),
        const SizedBox(height: 16),
        Panel(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Text('1. Send the money', style: context.text.titleMedium),
              const SizedBox(height: 6),
              for (final a in accounts) ...[
                Row(
                  children: [
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          SelectableText(a.number, style: context.text.titleLarge),
                          Text(a.name, style: context.quiet),
                        ],
                      ),
                    ),
                    if (a.method != PaymentMethod.cash)
                      SquareButton(Icons.copy_rounded, 'Copy the number', () async {
                        await Clipboard.setData(ClipboardData(text: a.number.replaceAll(' ', '')));
                        if (context.mounted) say(context, 'Copied.');
                      }),
                  ],
                ),
                const SizedBox(height: 8),
              ],
              Fact('Amount', price),
            ],
          ),
        ),
        const SizedBox(height: 12),
        Panel(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Text('2. Tell them how you sent it', style: context.text.titleMedium),
              const SizedBox(height: 16),
              if (_method?.isPhone ?? false) ...[
                TextField(
                  key: const ValueKey('phone'),
                  controller: _phone,
                  keyboardType: TextInputType.phone,
                  autofillHints: const [AutofillHints.telephoneNumber],
                  textInputAction: TextInputAction.next,
                  onChanged: (_) => setState(() {}),
                  decoration: InputDecoration(labelText: 'Your phone number', errorText: _asked ? _phoneProblem : null),
                ),
                const SizedBox(height: 12),
              ],
              TextField(
                key: const ValueKey('reference'),
                controller: _reference,
                textInputAction: TextInputAction.done,
                decoration: InputDecoration(
                  labelText: _method == PaymentMethod.cash ? 'Who you gave it to' : 'Transaction ID',
                  helperText: _method == PaymentMethod.cash ? null : 'It’s in the message you got. It helps them find it.',
                  helperMaxLines: 2,
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 18),
        Btn('I’ve sent $price', wide: true, busy: _busy, onTap: _send),
      ],
    );
  }
}
