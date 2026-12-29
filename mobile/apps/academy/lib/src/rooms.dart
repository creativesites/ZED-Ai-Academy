import 'dart:async';

import 'package:cs_api/cs_api.dart';
import 'package:cs_data/cs_data.dart';
import 'package:cs_design/cs_design.dart';
import 'package:cs_frame/cs_frame.dart';
import 'package:go_router/go_router.dart';

import 'fields.dart';
import 'router.dart';

class RoomsPage extends StatelessWidget {
  const RoomsPage({super.key});
  @override
  Widget build(BuildContext context) => RoomsView(
    academy: context.academy.id,
    onOpen: (r) => context.push('/messages/${r.id}'),
    action: SquareButton(Icons.add_rounded, 'Make a room', () => context.push('/messages/new')),
  );
}

/// A new room, or changes to one.
class RoomFormPage extends StatelessWidget {
  const RoomFormPage({this.id, super.key});
  final String? id;

  @override
  Widget build(BuildContext context) => SubPage(
    back: '/messages',
    child: id == null
        ? const _Form()
        : DocView(
            doc: Docs.room(id!),
            pull: false,
            builder: (_, page, _) => _Form(room: page.room),
          ),
  );
}

class _Form extends StatefulWidget {
  const _Form({this.room});
  final Room? room;
  @override
  State<_Form> createState() => _FormState();
}

class _FormState extends State<_Form> {
  late final _name = TextEditingController(text: widget.room?.name), _about = TextEditingController(text: widget.room?.about);
  late String? _group = widget.room?.groupId;
  bool _busy = false;

  @override
  void dispose() {
    _name.dispose();
    _about.dispose();
    super.dispose();
  }

  Future<void> _save() async {
    final library = context.library, about = _about.text.trim(), old = widget.room;
    final draft = RoomDraft(name: _name.text.trim(), about: about.isEmpty ? null : about, groupId: _group);
    setState(() => _busy = true);
    Room? saved;
    final done = await attempt(context, () async {
      saved = old == null ? await library.api.addRoom(context.academy.id, draft) : await library.api.changeRoom(old.id, draft);
      await library.refresh(Docs.rooms);
      if (old != null) await library.refresh(Docs.room(old.id));
    });
    if (!mounted) return;
    setState(() => _busy = false);
    if (!done && saved == null) return;
    if (old == null) {
      context.pushReplacement('/messages/${saved!.id}');
    } else {
      context.canPop() ? context.pop() : context.go('/messages/${old.id}');
      say(context, 'Saved.');
    }
  }

  @override
  Widget build(BuildContext context) => Column720(
    children: [
      Semantics(header: true, child: Text(widget.room == null ? 'Make a room' : 'Change this room', style: context.text.headlineMedium)),
      const SizedBox(height: 20),
      Labelled(
        'Name',
        TextField(
          key: const ValueKey('room-name'),
          controller: _name,
          onChanged: (_) => setState(() {}),
          maxLength: 60,
          textCapitalization: TextCapitalization.sentences,
          decoration: const InputDecoration(counterText: ''),
        ),
      ),
      Labelled(
        'What it’s for, if you like',
        TextField(
          key: const ValueKey('room-about'),
          controller: _about,
          maxLength: 300,
          minLines: 1,
          maxLines: 4,
          textCapitalization: TextCapitalization.sentences,
          decoration: const InputDecoration(counterText: ''),
        ),
      ),
      GroupField(value: _group, onChanged: (v) => setState(() => _group = v)),
      Text('Teachers can always read it.', style: context.quiet),
      const SizedBox(height: 20),
      Btn('Save', wide: true, busy: _busy, onTap: _name.text.trim().isEmpty ? null : () => unawaited(_save())),
    ],
  );
}
