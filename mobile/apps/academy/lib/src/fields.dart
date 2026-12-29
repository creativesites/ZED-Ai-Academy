import 'package:cs_api/cs_api.dart';
import 'package:cs_data/cs_data.dart';
import 'package:cs_design/cs_design.dart';
import 'package:cs_frame/cs_frame.dart';

import 'router.dart';

/// A label above a field.
class Labelled extends StatelessWidget {
  const Labelled(this.label, this.child, {super.key});
  final String label;
  final Widget child;
  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.only(bottom: 18),
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(label, style: context.text.labelLarge),
        const SizedBox(height: 8),
        child,
      ],
    ),
  );
}

/// Something that opens a picker, dressed like a field.
class PickField extends StatelessWidget {
  const PickField(this.value, this.icon, {required this.onTap, super.key});
  final String value;
  final IconData icon;
  final VoidCallback onTap;
  @override
  Widget build(BuildContext context) => Material(
    color: context.tones.panel,
    shape: RoundedRectangleBorder(
      borderRadius: BorderRadius.circular(12),
      side: BorderSide(color: context.tones.line),
    ),
    clipBehavior: Clip.antiAlias,
    child: InkWell(
      onTap: onTap,
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 13),
        child: Row(
          children: [
            Expanded(child: Text(value, style: context.text.bodyMedium)),
            Icon(icon, color: context.tones.sub),
          ],
        ),
      ),
    ),
  );
}

/// Everyone, or one group.
class GroupField extends StatefulWidget {
  const GroupField({required this.value, required this.onChanged, super.key});
  final String? value;
  final ValueChanged<String?> onChanged;
  @override
  State<GroupField> createState() => _GroupFieldState();
}

class _GroupFieldState extends State<GroupField> {
  Stream<GroupList?>? _groups;
  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_groups != null) return;
    final doc = Docs.groups(context.academy.id);
    _groups = context.library.watch(doc);
    context.library.refresh(doc).ignore();
  }

  @override
  Widget build(BuildContext context) => StreamBuilder(
    stream: _groups,
    builder: (context, s) {
      final groups = s.data?.groups ?? const <Group>[];
      if (groups.isEmpty && widget.value == null) return const SizedBox.shrink();
      return Labelled(
        'Who is it for?',
        DropdownButtonFormField<String?>(
          key: ValueKey(groups.length),
          initialValue: groups.any((g) => g.id == widget.value) ? widget.value : null,
          isExpanded: true,
          dropdownColor: context.tones.panel,
          borderRadius: BorderRadius.circular(12),
          style: context.text.bodyMedium,
          items: [
            const DropdownMenuItem(child: Text('Everyone')),
            for (final g in groups)
              DropdownMenuItem(
                value: g.id,
                child: Text('${g.name}, ${count(g.count, 'student')}', overflow: TextOverflow.ellipsis),
              ),
          ],
          onChanged: widget.onChanged,
        ),
      );
    },
  );
}

/// A choice with a switch.
class SwitchRow extends StatelessWidget {
  const SwitchRow(this.title, this.note, {required this.value, required this.onChanged, super.key});
  final String title, note;
  final bool value;
  final ValueChanged<bool> onChanged;
  @override
  Widget build(BuildContext context) => MergeSemantics(
    child: InkWell(
      onTap: () => onChanged(!value),
      borderRadius: BorderRadius.circular(12),
      child: Padding(
        padding: const EdgeInsets.symmetric(vertical: 8),
        child: Row(
          children: [
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(title, style: context.text.labelLarge),
                  Text(note, style: context.quiet),
                ],
              ),
            ),
            const SizedBox(width: 12),
            Switch(value: value, onChanged: onChanged),
          ],
        ),
      ),
    ),
  );
}

/// Files already sent, and new ones chosen but not sent yet.
class ChosenFile extends StatelessWidget {
  const ChosenFile(this.name, {required this.onRemove, super.key});
  final String name;
  final VoidCallback? onRemove;
  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.only(bottom: 8),
    child: Panel(
      padding: const EdgeInsets.fromLTRB(14, 8, 6, 8),
      child: Row(
        children: [
          FileBadge(fileIcon(name)),
          const SizedBox(width: 14),
          Expanded(
            child: Text(name, style: context.text.labelLarge, maxLines: 2, overflow: TextOverflow.ellipsis),
          ),
          IconButton(tooltip: 'Remove $name', onPressed: onRemove, icon: const Icon(Icons.close_rounded)),
        ],
      ),
    ),
  );
}

/// A name with something beside it, or under it when the words are large.
class NameLine extends StatelessWidget {
  const NameLine({required this.face, required this.name, required this.end, super.key});
  final Widget face, end;
  final String name;
  @override
  Widget build(BuildContext context) {
    final big = MediaQuery.textScalerOf(context).scale(10) > 12;
    final who = Row(
      children: [
        face,
        const SizedBox(width: 10),
        Expanded(
          child: Text(name, maxLines: 2, overflow: TextOverflow.ellipsis, style: context.text.bodyMedium),
        ),
      ],
    );
    return big
        ? Column(crossAxisAlignment: CrossAxisAlignment.start, spacing: 6, children: [who, end])
        : Row(
            children: [
              Expanded(child: who),
              const SizedBox(width: 8),
              end,
            ],
          );
  }
}
