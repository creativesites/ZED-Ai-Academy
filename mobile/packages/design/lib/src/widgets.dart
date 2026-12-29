import 'package:material_ui/material_ui.dart';

import 'theme.dart';

/// A button. One [Btn] per screen should be the main one; the rest are [Btn.quiet].
class Btn extends StatelessWidget {
  const Btn(this.label, {required this.onTap, this.icon, this.busy = false, this.wide = false, super.key}) : quiet = false;
  const Btn.quiet(this.label, {required this.onTap, this.icon, this.busy = false, this.wide = false, super.key}) : quiet = true;

  final String label;
  final VoidCallback? onTap;
  final IconData? icon;
  final bool busy, quiet, wide;

  @override
  Widget build(BuildContext context) {
    final t = context.tones;
    final on = quiet ? t.ink : t.onFill;
    final button = FilledButton(
      onPressed: busy ? null : onTap,
      style: ButtonStyle(
        minimumSize: const WidgetStatePropertyAll(Size(44, 48)),
        padding: const WidgetStatePropertyAll(EdgeInsets.symmetric(horizontal: 18, vertical: 12)),
        elevation: const WidgetStatePropertyAll(0),
        shape: WidgetStatePropertyAll(RoundedRectangleBorder(borderRadius: BorderRadius.circular(14))),
        backgroundColor: WidgetStateProperty.resolveWith(
          (s) => s.contains(WidgetState.disabled) && !busy ? t.soft : (quiet ? t.soft : t.fill).withValues(alpha: _alpha(s, quiet ? t.soft : t.fill)),
        ),
        foregroundColor: WidgetStateProperty.resolveWith((s) => s.contains(WidgetState.disabled) && !busy ? t.sub : on),
        side: WidgetStateProperty.resolveWith((s) => s.contains(WidgetState.focused) ? BorderSide(color: quiet ? t.ink : t.tint, width: 2) : BorderSide.none),
        textStyle: WidgetStatePropertyAll(context.text.labelLarge),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          if (busy) ...[
            SizedBox.square(dimension: 16, child: CircularProgressIndicator(strokeWidth: 2, color: on)),
            const SizedBox(width: 10),
          ] else if (icon != null) ...[
            Icon(icon, size: 19, color: onTap == null ? t.sub : on),
            const SizedBox(width: 8),
          ],
          Flexible(child: Text(label, textAlign: TextAlign.center)),
        ],
      ),
    );
    return wide ? SizedBox(width: double.infinity, child: button) : button;
  }

  static double _alpha(Set<WidgetState> s, Color c) => s.contains(WidgetState.disabled)
      ? c.a * .6
      : s.contains(WidgetState.pressed)
      ? c.a * .85
      : c.a;
}

/// A pale card on the grey background.
class Panel extends StatelessWidget {
  const Panel({required this.child, this.padding = const EdgeInsets.all(18), this.onTap, super.key});
  final Widget child;
  final EdgeInsets padding;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) => Material(
    color: context.tones.panel,
    borderRadius: BorderRadius.circular(18),
    clipBehavior: Clip.antiAlias,
    child: InkWell(
      onTap: onTap,
      focusColor: context.tones.soft,
      hoverColor: context.tones.soft,
      child: Padding(padding: padding, child: child),
    ),
  );
}

/// How far someone has got.
class ProgressLine extends StatelessWidget {
  const ProgressLine({required this.done, required this.of, super.key});
  final int done, of;

  @override
  Widget build(BuildContext context) => Semantics(
    label: '$done of $of lessons done',
    child: ClipRRect(
      borderRadius: BorderRadius.circular(3),
      child: TweenAnimationBuilder<double>(
        tween: Tween(end: of == 0 ? 0 : done / of),
        duration: context.move,
        builder: (context, v, _) => LinearProgressIndicator(value: v, minHeight: 5, color: context.tones.tint, backgroundColor: context.tones.soft),
      ),
    ),
  );
}

/// Two or three choices, side by side.
class Segments<T> extends StatelessWidget {
  const Segments({required this.items, required this.value, required this.onChanged, super.key});
  final Map<T, String> items;
  final T value;
  final ValueChanged<T> onChanged;

  @override
  Widget build(BuildContext context) {
    final t = context.tones;
    return DecoratedBox(
      decoration: BoxDecoration(color: t.soft, borderRadius: BorderRadius.circular(14)),
      child: Padding(
        padding: const EdgeInsets.all(3),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            for (final MapEntry(:key, value: label) in items.entries)
              Flexible(
                child: Semantics(
                  button: true,
                  selected: key == value,
                  child: Material(
                    color: key == value ? (Theme.of(context).brightness == Brightness.dark ? const Color(0xFF45474B) : t.panel) : Colors.transparent,
                    borderRadius: BorderRadius.circular(11),
                    clipBehavior: Clip.antiAlias,
                    child: InkWell(
                      onTap: () => onChanged(key),
                      child: ConstrainedBox(
                        constraints: const BoxConstraints(minHeight: 44),
                        child: Padding(
                          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
                          child: Center(
                            widthFactor: 1,
                            child: Text(label, style: context.text.labelLarge!.copyWith(color: key == value ? t.ink : t.sub)),
                          ),
                        ),
                      ),
                    ),
                  ),
                ),
              ),
          ],
        ),
      ),
    );
  }
}

/// A label on the left and its value on the right.
class Fact extends StatelessWidget {
  const Fact(this.label, this.value, {this.copy = false, super.key});
  final String label, value;

  /// Lets the value be selected and copied, for numbers someone has to type elsewhere.
  final bool copy;

  @override
  Widget build(BuildContext context) => DecoratedBox(
    decoration: BoxDecoration(
      border: Border(top: BorderSide(color: context.tones.line)),
    ),
    child: Padding(
      padding: const EdgeInsets.symmetric(vertical: 11),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.baseline,
        textBaseline: TextBaseline.alphabetic,
        children: [
          Text(label, style: context.quiet),
          const SizedBox(width: 16),
          Expanded(
            child: copy
                ? SelectableText(value, cursorWidth: 0, textAlign: TextAlign.end, style: context.text.labelLarge)
                : Text(value, textAlign: TextAlign.end, style: context.text.labelLarge),
          ),
        ],
      ),
    ),
  );
}

/// Shown when there is nothing here, or it couldn't be loaded.
class Empty extends StatelessWidget {
  const Empty(this.title, {this.body, this.action, super.key});
  final String title;
  final String? body;
  final Widget? action;

  @override
  Widget build(BuildContext context) => Center(
    child: ConstrainedBox(
      constraints: const BoxConstraints(maxWidth: 380),
      child: Padding(
        padding: const EdgeInsets.all(28),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Text(title, style: context.text.titleLarge, textAlign: TextAlign.center),
            if (body != null) ...[const SizedBox(height: 8), Text(body!, style: context.quiet, textAlign: TextAlign.center)],
            if (action != null) ...[const SizedBox(height: 20), action!],
          ],
        ),
      ),
    ),
  );
}

/// A short message along the bottom, with an optional way back.
void say(BuildContext context, String message, {String? action, VoidCallback? onAction}) {
  ScaffoldMessenger.of(context)
    ..hideCurrentSnackBar()
    ..showSnackBar(
      SnackBar(
        content: Text(message),
        persist: false,
        duration: Duration(seconds: action == null ? 4 : 8),
        action: action == null ? null : SnackBarAction(label: action, onPressed: onAction ?? () {}),
      ),
    );
}

/// Keeps text and forms to a comfortable width in the middle of the screen.
class Column720 extends StatelessWidget {
  const Column720({required this.children, this.max = 720, this.padding = const EdgeInsets.fromLTRB(20, 12, 20, 32), super.key});
  final List<Widget> children;
  final double max;
  final EdgeInsets padding;

  @override
  Widget build(BuildContext context) => ListView(
    padding: padding + EdgeInsets.only(bottom: MediaQuery.paddingOf(context).bottom),
    children: [
      for (final c in children)
        Center(
          child: ConstrainedBox(
            constraints: BoxConstraints(maxWidth: max),
            child: SizedBox(width: double.infinity, child: c),
          ),
        ),
    ],
  );
}
