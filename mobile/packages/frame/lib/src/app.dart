import 'package:cs_api/cs_api.dart';
import 'package:cs_data/cs_data.dart';
import 'package:cs_design/cs_design.dart';
import 'package:cs_sample/cs_sample.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart';
import 'package:go_router/go_router.dart';

import 'doc_view.dart';
import 'phone.dart';
import 'session.dart';

/// Starts an app: opens what is saved, then shows sign-in or the app itself.
Future<void> runCsApp({
  required String name,
  required String welcome,
  required String version,
  required String storeName,
  required GoRouter Function() router,
  required bool teaching,
  Widget? art,
  AppWrap? wrap,
}) async {
  WidgetsFlutterBinding.ensureInitialized();
  LicenseRegistry.addLicense(() async* {
    yield LicenseEntryWithLineBreaks(['Geist'], await rootBundle.loadString('packages/cs_design/fonts/LICENSE.txt'));
  });
  final phone = RealPhone.works ? RealPhone() : const Phone();
  try {
    await phone.start();
  } on Exception catch (e) {
    // The app works without it.
    debugPrint('Notifications did not start: $e');
  }
  final auth = Env.sample ? SampleAuth(teaching ? 'mercy' : 'chipo') : Env.auth();
  final session = Session(
    auth: auth,
    store: Store.open(Env.sample ? '${storeName}_sample' : storeName),
    api: Env.sample ? SampleApi(teaching: teaching, auth: auth) : Api(base: Uri.parse(Env.api), auth: auth),
    version: version,
    phone: phone,
    teaching: teaching,
  );
  await session.open();
  runApp(
    CsApp(
      session: session,
      name: name,
      welcome: Env.sample ? 'This is the sample version. Any email and any 6 numbers will do.' : welcome,
      router: router,
      art: art,
      wrap: wrap,
    ),
  );
}

/// Something that goes around every page and outlives them, like a class that is still on.
typedef AppWrap = Widget Function(GoRouter router, Widget child);

class CsApp extends StatefulWidget {
  const CsApp({required this.session, required this.name, required this.welcome, required this.router, this.art, this.wrap, super.key});
  final Session session;
  final String name, welcome;
  final GoRouter Function() router;
  final Widget? art;
  final AppWrap? wrap;

  @override
  State<CsApp> createState() => _CsAppState();
}

class _CsAppState extends State<CsApp> {
  GoRouter? _router;
  String? _for;

  @override
  void initState() {
    super.initState();
    widget.session.phone.opened?.addListener(_open);
    WidgetsBinding.instance.addPostFrameCallback((_) => _open());
  }

  /// Goes where a notification leads. It waits for someone to be signed in.
  void _open() {
    final opened = widget.session.phone.opened, path = opened?.value;
    if (path == null || _router == null) return;
    opened!.value = null;
    _router!.go(path);
  }

  @override
  void dispose() {
    widget.session.phone.opened?.removeListener(_open);
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => SessionScope(
    session: widget.session,
    child: ListenableBuilder(
      listenable: widget.session,
      builder: (context, _) {
        final user = widget.session.library?.userId;
        // A different person starts from the first screen.
        if (user != _for) {
          _router?.dispose();
          _router = user == null ? null : widget.router();
          _for = user;
        }
        final light = csTheme(Brightness.light), dark = csTheme(Brightness.dark);
        final page = widget.session.mustUpdate
            ? Scaffold(body: Empty('Update ${widget.name}', body: 'This version is too old to carry on safely. Your work is kept.'))
            : _router == null
            ? SignIn(name: widget.name, welcome: widget.welcome, art: widget.art)
            : null;
        return page != null
            ? MaterialApp(title: widget.name, theme: light, darkTheme: dark, debugShowCheckedModeBanner: false, home: page)
            : MaterialApp.router(
                title: widget.name,
                theme: light,
                darkTheme: dark,
                debugShowCheckedModeBanner: false,
                routerConfig: _router,
                builder: widget.wrap == null ? null : (_, child) => widget.wrap!(_router!, child!),
              );
      },
    ),
  );
}

/// Shows a page in its academy's colour.
class InColourOf extends StatelessWidget {
  const InColourOf(this.tint, {required this.child, super.key});
  final String? tint;
  final Widget child;
  @override
  Widget build(BuildContext context) => tint == null
      ? child
      : Theme(
          data: csTheme(Theme.of(context).brightness, tint: tint),
          child: child,
        );
}

class SignIn extends StatefulWidget {
  const SignIn({required this.name, required this.welcome, this.art, super.key});
  final String name, welcome;
  final Widget? art;
  @override
  State<SignIn> createState() => _SignInState();
}

class _SignInState extends State<SignIn> {
  final _email = TextEditingController(), _code = TextEditingController();
  bool _sent = false, _busy = false;
  String? _problem;

  @override
  void dispose() {
    _email.dispose();
    _code.dispose();
    super.dispose();
  }

  Future<void> _run(Future<void> Function(Auth auth) work) async {
    if (_busy) return;
    setState(() {
      _busy = true;
      _problem = null;
    });
    String? problem;
    try {
      await work(context.session.auth);
    } on AuthProblem catch (e) {
      problem = e.message;
    } on Exception {
      problem = 'That didn’t work. Try again.';
    }
    if (mounted) {
      setState(() {
        _busy = false;
        _problem = problem;
      });
    }
  }

  void _send() {
    final email = _email.text.trim();
    if (!RegExp(r'^\S+@\S+\.\S+$').hasMatch(email)) {
      setState(() => _problem = 'Type your full email address, like name@example.com.');
      return;
    }
    _run((auth) async {
      await auth.sendCode(email);
      _code.clear();
      if (mounted) setState(() => _sent = true);
    });
  }

  void _back() => setState(() {
    _sent = false;
    _problem = null;
  });

  void _enter() {
    if (_code.text.length < 6) {
      setState(() => _problem = 'The code has 6 numbers.');
      return;
    }
    _run((auth) => auth.enterCode(_code.text));
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    body: SafeArea(
      child: Center(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(24),
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 380),
            child: AutofillGroup(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  if (widget.art != null) ...[widget.art!, const SizedBox(height: 36)],
                  Semantics(header: true, child: Text(_sent ? 'Check your email' : widget.name, style: context.text.headlineMedium)),
                  const SizedBox(height: 8),
                  Text(_sent ? 'We sent 6 numbers to ${_email.text.trim()}.' : widget.welcome, style: context.quiet),
                  const SizedBox(height: 24),
                  if (!_sent)
                    TextField(
                      key: const ValueKey('email'),
                      controller: _email,
                      keyboardType: TextInputType.emailAddress,
                      autofillHints: const [AutofillHints.email],
                      autocorrect: false,
                      textInputAction: TextInputAction.go,
                      onSubmitted: (_) => _send(),
                      decoration: InputDecoration(labelText: 'Email', errorText: _problem, errorMaxLines: 3),
                    )
                  else
                    TextField(
                      key: const ValueKey('code'),
                      controller: _code,
                      autofocus: true,
                      keyboardType: TextInputType.number,
                      autofillHints: const [AutofillHints.oneTimeCode],
                      inputFormatters: [FilteringTextInputFormatter.digitsOnly, LengthLimitingTextInputFormatter(6)],
                      style: context.text.titleLarge!.copyWith(letterSpacing: 6),
                      onChanged: (v) => v.length == 6 ? _enter() : null,
                      onSubmitted: (_) => _enter(),
                      decoration: InputDecoration(labelText: 'Code', errorText: _problem, errorMaxLines: 3),
                    ),
                  const SizedBox(height: 16),
                  Btn(_sent ? 'Sign in' : 'Send me a code', wide: true, busy: _busy, onTap: _sent ? _enter : _send),
                  if (_sent) ...[
                    const SizedBox(height: 8),
                    Row(
                      children: [
                        Expanded(child: Btn.quiet('Change email', onTap: _back)),
                        const SizedBox(width: 8),
                        Expanded(child: Btn.quiet('Send again', onTap: _busy ? null : _send)),
                      ],
                    ),
                  ],
                ],
              ),
            ),
          ),
        ),
      ),
    ),
  );
}

/// Stores require that an account can be asked away from inside the app.
Future<void> deleteAccount(BuildContext context) async {
  final sure = await askFirst(
    context,
    'Delete your account?',
    'Your account and personal details are removed within 30 days, along with your courses and certificates. This can’t be undone once done.',
    yes: 'Ask to delete',
  );
  if (!sure || !context.mounted) return;
  final api = context.library.api;
  if (await attempt(context, () => api.askToDeleteAccount()) && context.mounted) say(context, 'We have your request. We’ll email you when it’s done.');
}

/// Asks first when something here hasn't reached the server.
Future<void> signOut(BuildContext context) async {
  final session = context.session;
  await session.library?.send();
  final left = await session.library?.waiting.first ?? 0;
  if (!context.mounted) return;
  if (left > 0) {
    final sure = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        backgroundColor: context.tones.panel,
        title: Text('Not everything is sent', style: context.text.titleLarge),
        content: Text(
          '${left == 1 ? 'One thing you did or wrote hasn’t' : '$left things you did or wrote haven’t'} reached the academy. If you sign out now, ${left == 1 ? 'it is' : 'they are'} lost.',
          style: context.text.bodyMedium,
        ),
        actions: [
          Btn.quiet('Sign out anyway', onTap: () => Navigator.pop(context, true)),
          Btn('Stay', onTap: () => Navigator.pop(context, false)),
        ],
      ),
    );
    if (sure != true) return;
  }
  if (context.mounted) {
    try {
      await session.leave();
    } on AuthProblem catch (e) {
      if (context.mounted) say(context, e.message);
    }
  }
}
