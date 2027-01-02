import 'package:material_ui/material_ui.dart';

import 'theme.dart';

class Place {
  const Place(this.label, this.icon, {this.count = 0});
  final String label;
  final IconData icon;

  /// Things waiting there.
  final int count;
}

/// The frame around the main screens: a bar at the bottom on a phone, a menu at the side when there's room.
class Shell extends StatelessWidget {
  const Shell({required this.name, required this.places, required this.current, required this.onGo, required this.child, super.key});
  final String name;
  final List<Place> places;
  final int current;
  final ValueChanged<int> onGo;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    final t = context.tones;
    if (context.isWide) {
      return Scaffold(
        body: SafeArea(
          child: Row(
            children: [
              Container(
                width: 212,
                decoration: BoxDecoration(
                  border: Border(right: BorderSide(color: t.line)),
                ),
                padding: const EdgeInsets.fromLTRB(12, 22, 12, 14),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Padding(
                      padding: const EdgeInsets.fromLTRB(12, 0, 12, 20),
                      child: Text(name, style: context.text.titleMedium),
                    ),
                    for (final (i, p) in places.indexed)
                      Padding(padding: const EdgeInsets.only(bottom: 3), child: _Item(p, i == current, () => onGo(i), side: true)),
                  ],
                ),
              ),
              Expanded(child: child),
            ],
          ),
        ),
      );
    }
    return Scaffold(
      body: SafeArea(bottom: false, child: child),
      bottomNavigationBar: DecoratedBox(
        decoration: BoxDecoration(
          color: t.bg,
          border: Border(top: BorderSide(color: t.line)),
        ),
        child: SafeArea(
          top: false,
          child: Row(children: [for (final (i, p) in places.indexed) Expanded(child: _Item(p, i == current, () => onGo(i), side: false))]),
        ),
      ),
    );
  }
}

class _Item extends StatelessWidget {
  const _Item(this.place, this.here, this.onTap, {required this.side});
  final Place place;
  final bool here, side;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final t = context.tones;
    final colour = here ? t.ink : t.sub;
    final count = place.count == 0
        ? null
        : Container(
            constraints: const BoxConstraints(minWidth: 22),
            padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
            decoration: BoxDecoration(color: t.fill, borderRadius: BorderRadius.circular(11)),
            child: Text(
              '${place.count}',
              textAlign: TextAlign.center,
              textScaler: TextScaler.noScaling,
              style: context.text.bodySmall!.copyWith(color: t.onFill, fontSize: 13),
            ),
          );
    final label = Text(
      place.label,
      maxLines: 1,
      overflow: TextOverflow.ellipsis,
      style: (side ? context.text.labelLarge! : context.text.bodySmall!.copyWith(fontSize: 13)).copyWith(
        color: colour,
        fontWeight: here ? FontWeight.w600 : FontWeight.w500,
      ),
    );
    return Semantics(
      button: true,
      selected: here,
      label: place.count == 0 ? place.label : '${place.label}, ${place.count} waiting',
      excludeSemantics: true,
      onTap: onTap,
      child: Material(
        color: side && here ? t.soft : Colors.transparent,
        borderRadius: BorderRadius.circular(12),
        clipBehavior: Clip.antiAlias,
        child: InkWell(
          onTap: onTap,
          focusColor: t.soft,
          child: side
              ? Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 11),
                  child: Row(
                    children: [
                      Icon(place.icon, color: colour),
                      const SizedBox(width: 11),
                      Expanded(child: label),
                      ?count,
                    ],
                  ),
                )
              : Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 2, vertical: 8),
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      SizedBox(
                        height: 26,
                        width: 60,
                        child: Stack(
                          alignment: Alignment.center,
                          children: [
                            Icon(place.icon, color: colour),
                            if (count != null) Positioned(right: 0, top: 0, child: count),
                          ],
                        ),
                      ),
                      const SizedBox(height: 3),
                      // Every name fits on the smallest phone, at any text size.
                      FittedBox(
                        fit: BoxFit.scaleDown,
                        child: MediaQuery.withClampedTextScaling(maxScaleFactor: 1.3, child: label),
                      ),
                    ],
                  ),
                ),
        ),
      ),
    );
  }
}
