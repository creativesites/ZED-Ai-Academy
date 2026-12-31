import 'dart:async';
import 'dart:io';

import 'package:cs_api/cs_api.dart';
import 'package:cs_data/cs_data.dart';
import 'package:cs_design/cs_design.dart';
import 'package:cs_lessons/cs_lessons.dart' show openLink;
import 'package:flutter/gestures.dart';
import 'package:flutter/services.dart';

import 'doc_view.dart';
import 'files.dart';
import 'page.dart';
import 'session.dart';
import 'words.dart';

/// How many messages wait, for the number on the Messages tab. Looks again every so often while the app is open.
class UnreadCount extends StatefulWidget {
  const UnreadCount({required this.builder, this.academy, super.key});

  /// Only this academy's rooms.
  final String? academy;
  final Widget Function(BuildContext context, int unread) builder;
  @override
  State<UnreadCount> createState() => _UnreadCountState();
}

class _UnreadCountState extends State<UnreadCount> {
  Stream<RoomList?>? _rooms;
  Session? _session;
  Timer? _timer;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_session != null) return;
    _session = context.session..woke.addListener(_look);
    _rooms = context.library.watch(Docs.rooms);
    _timer = Timer.periodic(const Duration(seconds: 45), (_) => _look());
    _look();
  }

  void _look() {
    if (inFront) _session?.library?.refresh(Docs.rooms).ignore();
  }

  @override
  void dispose() {
    _timer?.cancel();
    _session?.woke.removeListener(_look);
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => StreamBuilder(
    stream: _rooms,
    builder: (context, s) => widget.builder(
      context,
      [
        for (final r in s.data?.rooms ?? const <Room>[])
          if (widget.academy == null || r.academyId == widget.academy) r.unread,
      ].fold(0, (a, b) => a + b),
    ),
  );
}

/// Nothing is fetched for a screen nobody is looking at.
bool get inFront => (WidgetsBinding.instance.lifecycleState ?? AppLifecycleState.resumed) == AppLifecycleState.resumed;

/// The rooms someone can write in.
class RoomsView extends StatelessWidget {
  const RoomsView({required this.onOpen, this.academy, this.action, super.key});
  final String? academy;
  final ValueChanged<Room> onOpen;

  /// Beside the title.
  final Widget? action;

  @override
  Widget build(BuildContext context) => DocView(
    doc: Docs.rooms,
    builder: (context, list, _) {
      final rooms = [
        for (final r in list.rooms)
          if (academy == null || r.academyId == academy) r,
      ];
      // Where people are talking comes first.
      final quiet = DateTime.utc(2000);
      rooms.sort((a, b) => (b.last?.at ?? quiet).compareTo(a.last?.at ?? quiet));
      final academies = {for (final r in rooms) r.academyId: r.academy};
      return Column720(
        padding: const EdgeInsets.fromLTRB(20, 16, 20, 32),
        children: [
          Row(
            children: [
              Expanded(
                child: Semantics(header: true, child: Text('Messages', style: context.text.headlineMedium)),
              ),
              ?action,
            ],
          ),
          const SizedBox(height: 20),
          if (rooms.isEmpty)
            const Padding(
              padding: EdgeInsets.only(top: 40),
              child: Empty('No rooms yet', body: 'When you join an academy, this is where you talk to its teachers and students.'),
            ),
          for (final MapEntry(:key, :value) in academies.entries) ...[
            if (academies.length > 1)
              Padding(
                padding: const EdgeInsets.fromLTRB(4, 0, 4, 8),
                child: Semantics(header: true, child: Text(value, style: context.text.titleMedium)),
              ),
            for (final r in rooms.where((r) => r.academyId == key)) Padding(padding: const EdgeInsets.only(bottom: 10), child: _RoomCard(r, () => onOpen(r))),
            const SizedBox(height: 14),
          ],
        ],
      );
    },
  );
}

class _RoomCard extends StatelessWidget {
  const _RoomCard(this.r, this.onTap);
  final Room r;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final last = r.last, news = r.unread > 0;
    return Panel(
      onTap: onTap,
      child: MergeSemantics(
        child: Row(
          children: [
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(r.name, style: context.text.titleMedium),
                  const SizedBox(height: 2),
                  Text(
                    last == null ? r.about ?? 'Nothing here yet.' : '${last.mine ? 'You' : last.by.split(' ').first}: ${last.text.replaceAll('\n', ' ')}',
                    style: news ? context.text.bodyMedium!.copyWith(fontWeight: FontWeight.w500) : context.quiet,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                  ),
                ],
              ),
            ),
            const SizedBox(width: 12),
            Column(
              crossAxisAlignment: CrossAxisAlignment.end,
              children: [
                if (last != null) Text(_when(last.at), style: context.text.bodySmall!.copyWith(color: context.tones.sub)),
                if (news)
                  Container(
                    margin: const EdgeInsets.only(top: 4),
                    constraints: const BoxConstraints(minWidth: 24),
                    padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 2),
                    decoration: BoxDecoration(color: context.tones.fill, borderRadius: BorderRadius.circular(12)),
                    child: Text(
                      r.unread > 99 ? '99+' : '${r.unread}',
                      semanticsLabel: '${r.unread} new',
                      textAlign: TextAlign.center,
                      style: context.text.bodySmall!.copyWith(color: context.tones.onFill),
                    ),
                  ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}

String _when(DateTime at) => day(at) == 'Today' ? clock(at) : day(at);

/// One room: what was said, and a place to write.
class RoomPage extends StatefulWidget {
  const RoomPage(this.id, {this.actions = const [], super.key});
  final String id;
  final List<Widget> actions;
  @override
  State<RoomPage> createState() => _RoomPageState();
}

class _RoomPageState extends State<RoomPage> {
  Stream<MessagePage?>? _page;
  String get id => widget.id;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _page ??= context.library.watch(Docs.room(id));
  }

  @override
  Widget build(BuildContext context) => SubPage(
    back: '/messages',
    actions: widget.actions,
    heading: StreamBuilder(
      stream: _page,
      builder: (context, s) => Semantics(
        header: true,
        child: Text(s.data?.room.name ?? '', style: context.text.titleMedium, maxLines: 1, overflow: TextOverflow.ellipsis),
      ),
    ),
    child: DocView(
      doc: Docs.room(id),
      pull: false,
      builder: (context, page, refresh) => _Talk(page, refresh, key: ValueKey(id)),
    ),
  );
}

class _Talk extends StatefulWidget {
  const _Talk(this.page, this.refresh, {super.key});
  final MessagePage page;
  final Future<void> Function() refresh;
  @override
  State<_Talk> createState() => _TalkState();
}

class _TalkState extends State<_Talk> {
  late final _thread = Thread(widget.page);
  late final Library _library = context.library;
  late final _unsent = _library.watchUnsent(_id);
  late final Timer _timer;
  StreamSubscription<Object?>? _returned;
  final _scroll = ScrollController();
  final _opened = DateTime.now();
  final _composer = GlobalKey<_ComposerState>();
  String get _id => widget.page.room.id;

  /// The first message that was new when the room was opened.
  String? _firstNew;
  Message? _replyTo;
  bool _getting = false, _checking = false, _held = false;

  @override
  void initState() {
    super.initState();
    _scroll.addListener(_moved);
    _timer = Timer.periodic(const Duration(seconds: 5), (_) => _check());
    _markNew();
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _returned ??= _library.watchReturned(_id).listen((r) {
      if (r == null || !mounted) return;
      say(context, 'That wasn’t sent. ${r.why}');
      _composer.currentState?.giveBack(r.text);
      _library.takeReturned(_id).ignore();
    });
    _see();
  }

  @override
  void didUpdateWidget(_Talk old) {
    super.didUpdateWidget(old);
    if (identical(old.page, widget.page)) return;
    // Someone reading further up keeps their place, and is told there is more.
    if (_away && widget.page.messages.lastOrNull?.id != _thread.messages.lastOrNull?.id && !(widget.page.messages.lastOrNull?.mine ?? true)) {
      _held = true;
      return;
    }
    _held = false;
    _thread.newest(widget.page);
    _markNew();
    _see();
  }

  bool get _away => _scroll.hasClients && _scroll.offset > 120;

  void _markNew() {
    final n = widget.page.room.unread;
    if (n == 0 || _firstNew != null || DateTime.now().difference(_opened).inSeconds > 10) return;
    final others = _thread.messages.where((m) => !m.mine).toList();
    if (others.isNotEmpty) _firstNew = others[(others.length - n).clamp(0, others.length - 1)].id;
  }

  void _see() {
    if (inFront && !_held) _library.seen(widget.page).ignore();
  }

  Future<void> _check() async {
    if (_checking || !inFront || !TickerMode.valuesOf(context).enabled) return;
    _checking = true;
    try {
      final now = await _library.api.checkRoom(_id);
      if (mounted && now.stamp != widget.page.stamp) await widget.refresh();
    } on Exception {
      // The next look is a few seconds away.
    } finally {
      _checking = false;
    }
  }

  void _moved() {
    if (_scroll.position.extentAfter < 500) unawaited(_earlier());
    if (_held && !_away) unawaited(_bottom());
  }

  Future<void> _earlier() async {
    if (_getting || !_thread.more || _thread.messages.isEmpty) return;
    setState(() => _getting = true);
    try {
      final p = await _library.api.openRoom(_id, before: _thread.messages.first.id);
      if (mounted) setState(() => _thread.earlier(p));
    } on ApiRefused catch (e) {
      if (e.code == 'gone' && mounted) setState(() => _thread.newest(widget.page));
    } on Exception {
      // Scrolling again asks again.
      await Future<void>.delayed(const Duration(seconds: 2));
    }
    if (mounted) setState(() => _getting = false);
  }

  Future<void> _bottom() async {
    setState(() {
      _held = false;
      _thread.newest(widget.page);
    });
    _see();
    if (!_scroll.hasClients) return;
    // Not all of a long way, and right to the end even if something above changed size on the way.
    if (_scroll.offset > 1200) _scroll.jumpTo(1200);
    await _scroll.animateTo(0, duration: context.move, curve: Curves.easeOut);
    if (mounted && _scroll.offset > 0) _scroll.jumpTo(0);
  }

  Future<void> _report(Message m) async {
    final reason = await showDialog<String>(context: context, builder: (_) => const _ReportDialog());
    if (reason == null || !mounted) return;
    final done = await attempt(context, () => _library.api.reportMessage(m.id, ReportDraft(reason: reason.isEmpty ? null : reason)));
    if (done && mounted) say(context, 'Sent to the academy. Thank you.');
  }

  Future<void> _block(Message m, {required bool block}) async {
    if (block && !await askFirst(context, 'Block ${m.by.name}?', 'You won’t see what they write. They aren’t told.', yes: 'Block')) return;
    if (!mounted) return;
    final done = await attempt(context, () async {
      await (block ? _library.api.blockPerson(m.by.id) : _library.api.unblockPerson(m.by.id));
      // Earlier pages were fetched before this, so start again from the newest.
      final now = await _library.api.openRoom(_id);
      if (mounted) setState(() => _thread.restart(now));
    });
    if (done && mounted) await widget.refresh();
  }

  Future<void> _options(Message m) async {
    final what = await showModalBottomSheet<String>(
      context: context,
      backgroundColor: context.tones.panel,
      showDragHandle: true,
      builder: (context) => SafeArea(
        child: Padding(
          padding: const EdgeInsets.fromLTRB(8, 0, 8, 12),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              for (final (what, icon) in [
                if (!m.blocked) ('Reply', Icons.reply_rounded),
                if (m.text.isNotEmpty) ('Copy', Icons.copy_rounded),
                if (m.canRemove) ('Remove', Icons.delete_outline_rounded),
                if (!m.mine && !m.blocked) ('Report', Icons.flag_outlined),
                if (!m.mine) (m.blocked ? 'Unblock' : 'Block', Icons.block_rounded),
              ])
                ListTile(
                  leading: Icon(icon),
                  title: Text(what, style: context.text.labelLarge),
                  onTap: () => Navigator.pop(context, what),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                ),
            ],
          ),
        ),
      ),
    );
    if (!mounted) return;
    switch (what) {
      case 'Report':
        await _report(m);
      case 'Block' || 'Unblock':
        await _block(m, block: what == 'Block');
      case 'Reply':
        setState(() => _replyTo = m);
        _composer.currentState?.focus();
      case 'Copy':
        await Clipboard.setData(ClipboardData(text: m.text));
        if (mounted) say(context, 'Copied.');
      case 'Remove':
        final sure = await askFirst(context, 'Remove this message?', 'Nobody in the room will see it any more.', yes: 'Remove');
        if (!sure || !mounted) return;
        final done = await attempt(context, () => _library.api.removeMessage(m.id));
        if (!done || !mounted) return;
        setState(() => _thread.remove(m.id));
        await widget.refresh();
    }
  }

  @override
  void dispose() {
    _timer.cancel();
    _returned?.cancel();
    _scroll.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final room = widget.page.room;
    return Column(
      children: [
        Expanded(
          child: StreamBuilder(
            stream: _unsent,
            builder: (context, s) {
              final waiting = s.data ?? const <Unsent>[], said = _thread.messages;
              // Newest first, because the list grows up from the bottom.
              return Stack(
                alignment: Alignment.bottomCenter,
                children: [
                  ListView.builder(
                    controller: _scroll,
                    reverse: true,
                    keyboardDismissBehavior: ScrollViewKeyboardDismissBehavior.onDrag,
                    padding: const EdgeInsets.symmetric(vertical: 12),
                    itemCount: waiting.length + said.length + 1,
                    itemBuilder: (context, i) {
                      if (i < waiting.length) return _Wide(child: _Mine(waiting[waiting.length - 1 - i].text, note: 'Not sent yet'));
                      final at = said.length - 1 - (i - waiting.length);
                      if (at < 0) return _Wide(child: _thread.more ? _More(_getting) : _Start(room, empty: said.isEmpty && waiting.isEmpty));
                      final m = said[at], before = at > 0 ? said[at - 1] : null, after = at < said.length - 1 ? said[at + 1] : null;
                      final newDay = before == null ? !_thread.more : !_sameDay(before.at, m.at);
                      return _Wide(
                        key: ValueKey(m.id),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.stretch,
                          children: [
                            if (newDay) _Line(day(m.at)),
                            if (m.id == _firstNew) const _Line('New', strong: true),
                            _Said(
                              m,
                              first: newDay || m.id == _firstNew || !_together(before, m),
                              last: after == null || !_together(m, after),
                              onTap: () => _options(m),
                            ),
                          ],
                        ),
                      );
                    },
                  ),
                  if (_held)
                    Padding(
                      padding: const EdgeInsets.only(bottom: 10),
                      child: Btn('New messages', icon: Icons.arrow_downward_rounded, onTap: _bottom),
                    ),
                ],
              );
            },
          ),
        ),
        _Composer(
          key: _composer,
          room: room,
          replyTo: _replyTo,
          onCancelReply: () => setState(() => _replyTo = null),
          onSent: () {
            setState(() => _replyTo = null);
            if (_scroll.hasClients) _scroll.jumpTo(0);
          },
        ),
      ],
    );
  }
}

bool _sameDay(DateTime a, DateTime b) => DateUtils.isSameDay(a.toLocal(), b.toLocal());

/// Said by the same person within a few minutes, so the name is shown once.
bool _together(Message? a, Message b) => a != null && a.by.id == b.by.id && b.at.difference(a.at).inMinutes < 5 && _sameDay(a.at, b.at);

class _Wide extends StatelessWidget {
  const _Wide({required this.child, super.key});
  final Widget child;
  @override
  Widget build(BuildContext context) => Center(
    child: ConstrainedBox(
      constraints: const BoxConstraints(maxWidth: 720),
      child: Padding(padding: const EdgeInsets.symmetric(horizontal: 16), child: child),
    ),
  );
}

class _More extends StatelessWidget {
  const _More(this.getting);
  final bool getting;
  @override
  Widget build(BuildContext context) => SizedBox(
    height: 56,
    child: getting
        ? Center(
            child: SizedBox.square(
              dimension: 22,
              child: CircularProgressIndicator(strokeWidth: 2.5, color: context.tones.sub, semanticsLabel: 'Getting older messages'),
            ),
          )
        : null,
  );
}

/// The top of a room, above the first thing ever said.
class _Start extends StatelessWidget {
  const _Start(this.room, {required this.empty});
  final Room room;
  final bool empty;
  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.fromLTRB(4, 8, 4, 20),
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Semantics(header: true, child: Text(room.name, style: context.text.headlineMedium)),
        const SizedBox(height: 4),
        Text(
          [
            ?room.about,
            if (room.group == null) 'Everyone at ${room.academy} can read this.' else 'Only ${room.group} and the teachers can read this.',
          ].join('\n'),
          style: context.quiet,
        ),
        if (empty) ...[const SizedBox(height: 28), Text('Nobody has written here yet. You can be first.', style: context.text.bodyLarge)],
      ],
    ),
  );
}

class _Line extends StatelessWidget {
  const _Line(this.words, {this.strong = false});
  final String words;
  final bool strong;
  @override
  Widget build(BuildContext context) {
    final c = strong ? context.tones.ink : context.tones.sub;
    return Padding(
      padding: const EdgeInsets.fromLTRB(4, 18, 4, 6),
      child: Row(
        children: [
          Expanded(child: Divider(color: strong ? c : context.tones.line, height: 1)),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 12),
            child: Text(words, style: context.text.bodySmall!.copyWith(color: c)),
          ),
          Expanded(child: Divider(color: strong ? c : context.tones.line, height: 1)),
        ],
      ),
    );
  }
}

class _Said extends StatelessWidget {
  const _Said(this.m, {required this.first, required this.last, required this.onTap});
  final Message m;
  final bool first, last;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final body = _Bubble(
      mine: m.mine,
      onTap: onTap,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        spacing: 8,
        children: [
          if (m.blocked) Text('You blocked this person.', style: context.quiet),
          if (m.replyTo != null) _Quote(m.replyTo!.by, m.replyTo!.text),
          if (m.text.isNotEmpty) LinkedText(m.text, style: context.text.bodyMedium!),
          for (final f in m.files) isPicture(f.name) && f.size < 1024 * 1024 ? SentFile(f, height: 200) : FileTile(f, bare: true),
        ],
      ),
    );
    final time = Padding(
      padding: const EdgeInsets.fromLTRB(4, 3, 4, 0),
      child: Text(clock(m.at), style: context.text.bodySmall!.copyWith(color: context.tones.sub)),
    );
    if (m.mine) {
      return Padding(
        padding: EdgeInsets.only(top: first ? 10 : 3, left: 48),
        child: Column(crossAxisAlignment: CrossAxisAlignment.end, children: [body, if (last) time]),
      );
    }
    return Padding(
      padding: EdgeInsets.only(top: first ? 10 : 3, right: 24),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          SizedBox(
            width: 44,
            child: first ? Align(alignment: Alignment.topLeft, child: Initials(m.by.name, size: 34)) : null,
          ),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                if (first)
                  Padding(
                    padding: const EdgeInsets.fromLTRB(4, 0, 4, 4),
                    child: Text.rich(
                      TextSpan(
                        text: m.by.name,
                        style: context.text.labelLarge,
                        children: [
                          if (m.by.staff)
                            TextSpan(
                              text: '  Teacher',
                              style: context.text.bodySmall!.copyWith(color: context.tones.sub),
                            ),
                        ],
                      ),
                    ),
                  ),
                body,
                if (last) time,
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _Mine extends StatelessWidget {
  const _Mine(this.text, {required this.note});
  final String text, note;
  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.only(top: 10, left: 48),
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.end,
      children: [
        _Bubble(mine: true, child: Text(text, style: context.text.bodyMedium)),
        Padding(
          padding: const EdgeInsets.fromLTRB(4, 3, 4, 0),
          child: Text(note, style: context.text.bodySmall!.copyWith(color: context.tones.sub)),
        ),
      ],
    ),
  );
}

class _Bubble extends StatelessWidget {
  const _Bubble({required this.mine, required this.child, this.onTap});
  final bool mine;
  final Widget child;
  final VoidCallback? onTap;
  @override
  Widget build(BuildContext context) => Semantics(
    button: onTap != null,
    hint: onTap == null ? null : 'Reply or more',
    child: Material(
      color: mine ? context.tones.soft : context.tones.panel,
      borderRadius: BorderRadius.circular(16),
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: onTap,
        onLongPress: onTap,
        child: ConstrainedBox(
          constraints: const BoxConstraints(minHeight: 44, minWidth: 44),
          child: Padding(padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10), child: child),
        ),
      ),
    ),
  );
}

class _Quote extends StatelessWidget {
  const _Quote(this.by, this.text);
  final String by, text;
  @override
  Widget build(BuildContext context) => Container(
    padding: const EdgeInsets.only(left: 10),
    decoration: BoxDecoration(
      border: Border(left: BorderSide(color: context.tones.sub, width: 2)),
    ),
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(by, style: context.text.bodySmall!.copyWith(fontWeight: FontWeight.w600)),
        Text(
          text.replaceAll('\n', ' '),
          maxLines: 2,
          overflow: TextOverflow.ellipsis,
          style: context.text.bodySmall!.copyWith(color: context.tones.sub),
        ),
      ],
    ),
  );
}

/// Plain words, with web addresses that open.
class LinkedText extends StatefulWidget {
  const LinkedText(this.text, {required this.style, super.key});
  final String text;
  final TextStyle style;
  @override
  State<LinkedText> createState() => _LinkedTextState();
}

class _LinkedTextState extends State<LinkedText> {
  // Not the full stop or bracket after an address.
  static final _address = RegExp(r'https?://[^\s<>"]*[^\s<>".,;:!?)\]}’”]', caseSensitive: false);
  final _taps = <TapGestureRecognizer>[];

  void _drop() {
    for (final t in _taps) {
      t.dispose();
    }
    _taps.clear();
  }

  @override
  void dispose() {
    _drop();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    _drop();
    final parts = <TextSpan>[];
    var from = 0;
    for (final m in _address.allMatches(widget.text)) {
      final tap = TapGestureRecognizer()..onTap = () => openLink(context, m[0]);
      _taps.add(tap);
      parts
        ..add(TextSpan(text: widget.text.substring(from, m.start)))
        ..add(
          TextSpan(
            text: m[0],
            recognizer: tap,
            style: const TextStyle(decoration: TextDecoration.underline),
          ),
        );
      from = m.end;
    }
    parts.add(TextSpan(text: widget.text.substring(from)));
    return Text.rich(TextSpan(style: widget.style, children: parts));
  }
}

class _Composer extends StatefulWidget {
  const _Composer({required this.room, required this.replyTo, required this.onCancelReply, required this.onSent, super.key});
  final Room room;
  final Message? replyTo;
  final VoidCallback onCancelReply, onSent;
  @override
  State<_Composer> createState() => _ComposerState();
}

class _ComposerState extends State<_Composer> {
  final _text = TextEditingController(), _focus = FocusNode();
  late final Library _library = context.library;
  late final Doc<Map<String, dynamic>> _draft = Doc('message-draft:${widget.room.id}', (j) => j, (_) => throw UnsupportedError('Only kept here'));
  List<Picked> _files = [];
  bool _busy = false, _ready = false;
  double? _sent;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_ready) return;
    _ready = true;
    _library.read(_draft).then((d) {
      if (d != null && mounted && _text.text.isEmpty) setState(() => _text.text = d['text'] as String);
    }).ignore();
  }

  void focus() => _focus.requestFocus();

  /// Words that weren't sent.
  void giveBack(String text) => setState(() => _text.text = _text.text.isEmpty ? text : '$text\n${_text.text}');

  @override
  void dispose() {
    final text = _text.text;
    unawaited(text.trim().isEmpty ? _library.store.removeDocs(_library.userId, [_draft.key]) : _library.save(_draft, {'text': text}));
    _text.dispose();
    _focus.dispose();
    super.dispose();
  }

  bool get _empty => _text.text.trim().isEmpty && _files.isEmpty;

  Future<void> _add() async {
    final picked = await chooseFiles(context);
    if (picked.isEmpty || !mounted) return;
    if (_files.length + picked.length > 4) say(context, 'You can send 4 files at a time.');
    setState(() => _files = [..._files, ...picked].take(4).toList());
  }

  /// Stays the same while the same message is tried again, so it is never said twice.
  String? _key;

  Future<void> _send() async {
    if (_busy || _empty) return;
    final text = _text.text.trim(), reply = widget.replyTo, room = widget.room;
    if (_files.isEmpty) {
      _text.clear();
      widget.onSent();
      setState(() {});
      unawaited(_library.say(room.id, text, replyTo: reply));
      return;
    }
    setState(() => _busy = true);
    final done = await attempt(context, () async {
      final up = <Uploaded>[];
      for (final (i, f) in _files.indexed) {
        up.add(
          await _library.files.send(
            f.file,
            f.name,
            academy: room.academyId,
            use: UploadRequestUse.message,
            onProgress: (v) {
              if (mounted) setState(() => _sent = (i + v) / _files.length);
            },
          ),
        );
      }
      await _library.sayWithFiles(room.id, text, up, replyTo: reply, key: _key ??= newKey());
    });
    if (!mounted) return;
    setState(() {
      _busy = false;
      _sent = null;
      _key = null;
      if (done) {
        _files = [];
        _text.clear();
      }
    });
    if (done) widget.onSent();
  }

  @override
  Widget build(BuildContext context) {
    final t = context.tones, reply = widget.replyTo;
    final keys = !(Platform.isAndroid || Platform.isIOS);
    return DecoratedBox(
      decoration: BoxDecoration(
        color: t.bg,
        border: Border(top: BorderSide(color: t.line)),
      ),
      child: SafeArea(
        top: false,
        child: _Wide(
          child: Padding(
            padding: const EdgeInsets.symmetric(vertical: 10),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                if (reply != null)
                  Padding(
                    padding: const EdgeInsets.only(bottom: 8),
                    child: Row(
                      children: [
                        Expanded(
                          child: _Quote(reply.mine ? 'Your message' : reply.by.name, reply.text.isEmpty ? reply.files.firstOrNull?.name ?? '' : reply.text),
                        ),
                        IconButton(tooltip: 'Don’t reply to this', onPressed: widget.onCancelReply, icon: const Icon(Icons.close_rounded)),
                      ],
                    ),
                  ),
                for (final f in _files)
                  Row(
                    children: [
                      Icon(fileIcon(f.name), color: t.sub),
                      const SizedBox(width: 10),
                      Expanded(
                        child: Text(f.name, style: context.text.labelLarge, maxLines: 1, overflow: TextOverflow.ellipsis),
                      ),
                      IconButton(
                        tooltip: 'Remove ${f.name}',
                        onPressed: _busy ? null : () => setState(() => _files = [..._files]..remove(f)),
                        icon: const Icon(Icons.close_rounded),
                      ),
                    ],
                  ),
                if (_busy)
                  Padding(
                    padding: const EdgeInsets.only(bottom: 10),
                    child: LinearProgressIndicator(value: _sent, minHeight: 4, color: t.tint, backgroundColor: t.soft, semanticsLabel: 'Sending'),
                  ),
                Row(
                  crossAxisAlignment: CrossAxisAlignment.end,
                  children: [
                    IconButton(
                      tooltip: 'Add a photo or file',
                      onPressed: _busy ? null : _add,
                      icon: const Icon(Icons.attach_file_rounded),
                      style: IconButton.styleFrom(minimumSize: const Size(48, 48)),
                    ),
                    const SizedBox(width: 4),
                    Expanded(
                      child: CallbackShortcuts(
                        // Enter sends where there is a real keyboard. Shift and Enter starts a new line.
                        bindings: {if (keys) const SingleActivator(LogicalKeyboardKey.enter): _send},
                        child: TextField(
                          key: const ValueKey('message'),
                          controller: _text,
                          focusNode: _focus,
                          enabled: !_busy,
                          minLines: 1,
                          maxLines: 5,
                          maxLength: 4000,
                          textCapitalization: TextCapitalization.sentences,
                          onChanged: (_) => setState(() {}),
                          decoration: const InputDecoration(hintText: 'Write a message', counterText: ''),
                        ),
                      ),
                    ),
                    const SizedBox(width: 8),
                    IconButton.filled(
                      tooltip: 'Send',
                      onPressed: _busy || _empty ? null : _send,
                      icon: const Icon(Icons.arrow_upward_rounded),
                      style: IconButton.styleFrom(
                        minimumSize: const Size(48, 48),
                        backgroundColor: t.fill,
                        foregroundColor: t.onFill,
                        disabledBackgroundColor: t.soft,
                        disabledForegroundColor: t.sub,
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

/// Why, if they care to say. Null when they back out.
class _ReportDialog extends StatefulWidget {
  const _ReportDialog();
  @override
  State<_ReportDialog> createState() => _ReportDialogState();
}

class _ReportDialogState extends State<_ReportDialog> {
  final _why = TextEditingController();

  @override
  void dispose() {
    _why.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => AlertDialog(
    backgroundColor: context.tones.panel,
    scrollable: true,
    title: Text('Report this message', style: context.text.titleLarge),
    content: SizedBox(
      width: 420,
      child: TextField(
        key: const ValueKey('why'),
        controller: _why,
        minLines: 2,
        maxLines: 5,
        maxLength: 500,
        textCapitalization: TextCapitalization.sentences,
        decoration: const InputDecoration(hintText: 'What’s wrong with it? (if you like)', counterText: ''),
      ),
    ),
    actions: [
      Btn.quiet('Cancel', onTap: () => Navigator.pop(context)),
      Btn('Report', onTap: () => Navigator.pop(context, _why.text.trim())),
    ],
  );
}
