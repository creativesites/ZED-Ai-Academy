import 'package:cs_design/cs_design.dart';
import 'package:go_router/go_router.dart';

/// A page above the main screens, with a way back that also works when it was opened directly.
class SubPage extends StatelessWidget {
  const SubPage({required this.back, required this.child, this.title = '', this.heading, this.actions = const [], this.bottom, this.mayLeave, super.key});
  final String back, title;

  /// In place of [title], for a page whose name must stay in view.
  final Widget? heading;
  final Widget child;
  final List<Widget> actions;
  final Widget? bottom;

  /// Asked before the back button leaves, for a page that may hold unsaved work.
  final Future<bool> Function()? mayLeave;

  @override
  Widget build(BuildContext context) => Scaffold(
    body: SafeArea(
      bottom: false,
      child: Column(
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(12, 8, 12, 4),
            child: Row(
              children: [
                SquareButton(Icons.arrow_back_rounded, 'Back', () async {
                  if (mayLeave != null && !await mayLeave!()) return;
                  if (context.mounted) context.canPop() ? context.pop() : context.go(back);
                }),
                const SizedBox(width: 12),
                Expanded(
                  child: heading ?? Text(title, style: context.quiet, maxLines: 1, overflow: TextOverflow.ellipsis),
                ),
                ...actions,
              ],
            ),
          ),
          Expanded(child: child),
        ],
      ),
    ),
    bottomNavigationBar: bottom == null
        ? null
        : DecoratedBox(
            decoration: BoxDecoration(
              color: context.tones.bg,
              border: Border(top: BorderSide(color: context.tones.line)),
            ),
            child: SafeArea(
              top: false,
              child: Padding(
                padding: const EdgeInsets.fromLTRB(20, 12, 20, 12),
                child: Center(
                  heightFactor: 1,
                  child: ConstrainedBox(constraints: const BoxConstraints(maxWidth: 720), child: bottom),
                ),
              ),
            ),
          ),
  );
}

class SquareButton extends StatelessWidget {
  const SquareButton(this.icon, this.label, this.onTap, {super.key});
  final IconData icon;
  final String label;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) => IconButton(
    onPressed: onTap,
    tooltip: label,
    icon: Icon(icon),
    style: IconButton.styleFrom(
      minimumSize: const Size(44, 44),
      backgroundColor: context.tones.soft,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
    ),
  );
}

class Initials extends StatelessWidget {
  const Initials(this.name, {this.size = 42, super.key});
  final String name;
  final double size;
  @override
  Widget build(BuildContext context) => ExcludeSemantics(
    child: Container(
      width: size,
      height: size,
      alignment: Alignment.center,
      decoration: BoxDecoration(color: context.tones.soft, shape: BoxShape.circle),
      child: Text(
        name.trim().split(RegExp(r'\s+')).where((w) => w.isNotEmpty).take(2).map((w) => w.characters.first.toUpperCase()).join(),
        textScaler: TextScaler.noScaling,
        style: context.text.labelLarge!.copyWith(fontSize: size * .34),
      ),
    ),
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
