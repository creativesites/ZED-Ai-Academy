import 'package:cs_design/cs_design.dart';
import 'package:go_router/go_router.dart';

/// A page above the main screens, with a way back that also works when it was opened directly.
class SubPage extends StatelessWidget {
  const SubPage({required this.back, required this.child, this.title = '', this.actions = const [], this.bottom, super.key});
  final String back, title;
  final Widget child;
  final List<Widget> actions;
  final Widget? bottom;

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
                SquareButton(Icons.arrow_back_rounded, 'Back', () => context.canPop() ? context.pop() : context.go(back)),
                const SizedBox(width: 12),
                Expanded(
                  child: Text(title, style: context.quiet, maxLines: 1, overflow: TextOverflow.ellipsis),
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
