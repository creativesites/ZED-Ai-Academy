import 'package:cs_api/cs_api.dart';
import 'package:cs_data/cs_data.dart';
import 'package:cs_design/cs_design.dart';
import 'package:cs_frame/cs_frame.dart';
import 'package:go_router/go_router.dart';

import 'router.dart';

class AcademyPage extends StatelessWidget {
  const AcademyPage({super.key});

  @override
  Widget build(BuildContext context) {
    final here = CurrentAcademy.of(context);
    return Column720(
      padding: const EdgeInsets.fromLTRB(20, 16, 20, 32),
      children: [
        Semantics(header: true, child: Text(here.membership.academy.name, style: context.text.headlineMedium)),
        const SizedBox(height: 4),
        Text(
          'You’re ${here.membership.role == MembershipRole.teacher
              ? 'a teacher'
              : here.membership.role == MembershipRole.owner
              ? 'the owner'
              : 'an admin'} here.',
          style: context.quiet,
        ),
        const SizedBox(height: 20),
        Panel(
          onTap: () => context.push('/reports'),
          child: Row(
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text('Reported messages', style: context.text.titleMedium),
                    Text('What people have asked you to look at', style: context.quiet),
                  ],
                ),
              ),
              Icon(Icons.chevron_right_rounded, color: context.tones.sub),
            ],
          ),
        ),
        const SizedBox(height: 14),
        Panel(
          onTap: () => context.push('/tutor'),
          child: Row(
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text('The tutor', style: context.text.titleMedium),
                    Text('Where students get stuck, and limits on use', style: context.quiet),
                  ],
                ),
              ),
              Icon(Icons.chevron_right_rounded, color: context.tones.sub),
            ],
          ),
        ),
        const SizedBox(height: 14),
        if (here.membership.role.handlesMoney) ...[
          Panel(
            onTap: () => context.push('/payment-accounts'),
            child: Row(
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text('Where students send money', style: context.text.titleMedium),
                      Text('Your mobile money and bank numbers', style: context.quiet),
                    ],
                  ),
                ),
                Icon(Icons.chevron_right_rounded, color: context.tones.sub),
              ],
            ),
          ),
          const SizedBox(height: 14),
        ],
        if (here.all.length > 1) ...[
          Panel(
            padding: const EdgeInsets.fromLTRB(18, 18, 18, 8),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Text('Your academies', style: context.text.titleMedium),
                const SizedBox(height: 6),
                for (final m in here.all)
                  Semantics(
                    selected: m.academy.id == here.membership.academy.id,
                    button: true,
                    child: InkWell(
                      onTap: () => here.choose(m.academy.id),
                      child: ConstrainedBox(
                        constraints: const BoxConstraints(minHeight: 48),
                        child: Row(
                          children: [
                            Expanded(child: Text(m.academy.name, style: context.text.labelLarge)),
                            if (m.academy.id == here.membership.academy.id) const Icon(Icons.check_rounded),
                          ],
                        ),
                      ),
                    ),
                  ),
              ],
            ),
          ),
          const SizedBox(height: 14),
        ],
        const RemindSwitch(),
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
          onPressed: () => showLicensePage(context: context, applicationName: 'CS Learn Academy', applicationVersion: context.session.version),
          child: Text('Version ${context.session.version}, and licences', style: context.text.bodySmall!.copyWith(color: context.tones.sub)),
        ),
      ],
    );
  }
}

class AccountsPage extends StatelessWidget {
  const AccountsPage({super.key});

  @override
  Widget build(BuildContext context) => SubPage(
    back: '/academy',
    child: !context.handlesMoney
        ? const Empty('Only the owner and admins can see this')
        : DocView(doc: Docs.accounts(context.academy.id), pull: false, builder: (context, a, _) => _Accounts(context.academy.id, a.accounts)),
  );
}

class _Line {
  _Line(this.method, [String name = '', String number = '']) : name = TextEditingController(text: name), number = TextEditingController(text: number);
  PaymentMethod method;
  final TextEditingController name, number;
  void dispose() {
    name.dispose();
    number.dispose();
  }
}

class _Accounts extends StatefulWidget {
  const _Accounts(this.academy, this.accounts);
  final String academy;
  final List<PaymentAccount> accounts;
  @override
  State<_Accounts> createState() => _AccountsState();
}

class _AccountsState extends State<_Accounts> {
  static const _kinds = [PaymentMethod.mtn, PaymentMethod.airtel, PaymentMethod.zamtel, PaymentMethod.bank, PaymentMethod.cash];
  late List<_Line> _lines = _from(widget.accounts);
  bool _busy = false, _asked = false, _changed = false;

  static List<_Line> _from(List<PaymentAccount> a) => [for (final x in a) _Line(x.method, x.name, x.number)];

  @override
  void didUpdateWidget(_Accounts old) {
    super.didUpdateWidget(old);
    // News from the server, unless someone is in the middle of typing.
    if (_changed || old.accounts == widget.accounts) return;
    _drop(_lines);
    _lines = _from(widget.accounts);
  }

  void _drop(List<_Line> lines) => WidgetsBinding.instance.addPostFrameCallback((_) {
    for (final l in lines) {
      l.dispose();
    }
  });

  @override
  void dispose() {
    for (final l in _lines) {
      l.dispose();
    }
    super.dispose();
  }

  bool get _complete => _lines.every((l) => l.name.text.trim().isNotEmpty && l.number.text.trim().isNotEmpty);

  Future<void> _save() async {
    setState(() => _asked = true);
    if (!_complete) return;
    setState(() => _busy = true);
    final library = context.library;
    final ok = await attempt(context, () async {
      final saved = await library.api.setPaymentAccounts(
        widget.academy,
        PaymentAccounts(
          accounts: [for (final l in _lines) PaymentAccount(method: l.method, name: l.name.text.trim(), number: l.number.text.trim())],
        ),
      );
      _changed = false;
      await library.save(Docs.accounts(widget.academy), saved.toJson());
    });
    if (!mounted) return;
    setState(() => _busy = false);
    if (ok) say(context, 'Saved. Students see this when they pay.');
  }

  @override
  Widget build(BuildContext context) => Column720(
    max: 560,
    children: [
      Semantics(header: true, child: Text('Where students send money', style: context.text.headlineMedium)),
      const SizedBox(height: 6),
      Text('Students see these when they get a course. Check each number twice.', style: context.quiet),
      const SizedBox(height: 20),
      for (final l in _lines)
        Padding(
          key: ObjectKey(l),
          padding: const EdgeInsets.only(bottom: 12),
          child: Panel(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Row(
                  children: [
                    Expanded(
                      child: DropdownButtonHideUnderline(
                        child: DropdownButton<PaymentMethod>(
                          value: _kinds.contains(l.method) ? l.method : null,
                          isExpanded: true,
                          dropdownColor: context.tones.panel,
                          borderRadius: BorderRadius.circular(14),
                          style: context.text.titleMedium,
                          items: [for (final m in _kinds) DropdownMenuItem(value: m, child: Text(m.label))],
                          onChanged: (m) => setState(() {
                            l.method = m!;
                            _changed = true;
                          }),
                        ),
                      ),
                    ),
                    const SizedBox(width: 8),
                    SquareButton(Icons.delete_outline_rounded, 'Remove ${l.method.label}', () {
                      final at = _lines.indexOf(l);
                      setState(() {
                        _lines.removeAt(at);
                        _changed = true;
                      });
                      say(
                        context,
                        'Removed. Save to keep the change.',
                        action: 'Undo',
                        onAction: () {
                          if (mounted) setState(() => _lines.insert(at.clamp(0, _lines.length), l));
                        },
                      );
                    }),
                  ],
                ),
                const SizedBox(height: 12),
                _field(l.number, l.method == PaymentMethod.cash ? 'Where to bring it' : 'Number', phone: l.method.isPhone),
                const SizedBox(height: 12),
                _field(l.name, l.method == PaymentMethod.cash ? 'Who takes it' : 'Name on the account'),
              ],
            ),
          ),
        ),
      if (_lines.length < 10)
        Btn.quiet(
          _lines.isEmpty ? 'Add a number' : 'Add another',
          icon: Icons.add_rounded,
          wide: true,
          onTap: () => setState(() {
            _lines.add(_Line(_kinds.firstWhere((k) => !_lines.any((l) => l.method == k), orElse: () => PaymentMethod.mtn)));
            _changed = true;
          }),
        ),
      const SizedBox(height: 14),
      Btn('Save', wide: true, busy: _busy, onTap: _changed ? _save : null),
    ],
  );

  Widget _field(TextEditingController c, String label, {bool phone = false}) => TextField(
    controller: c,
    keyboardType: phone ? TextInputType.phone : null,
    onChanged: (_) => setState(() => _changed = true),
    decoration: InputDecoration(labelText: label, errorText: _asked && c.text.trim().isEmpty ? 'Fill this in.' : null),
  );
}
