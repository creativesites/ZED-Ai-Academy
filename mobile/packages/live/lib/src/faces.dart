import 'package:cs_api/cs_api.dart';
import 'package:cs_design/cs_design.dart';

/// First names, with an initial when two people share one.
Map<String, String> shortNames(Iterable<Seat> seats) {
  List<String> parts(Seat s) => s.name.trim().split(RegExp(r'\s+'));
  final used = <String, int>{};
  for (final s in seats) {
    used.update(parts(s).first, (n) => n + 1, ifAbsent: () => 1);
  }
  return {for (final s in seats) s.id: used[parts(s).first]! > 1 && parts(s).length > 1 ? '${parts(s).first} ${parts(s).last[0]}' : parts(s).first};
}

String initials(String name) {
  final p = name.trim().split(RegExp(r'\s+')).where((w) => w.isNotEmpty).toList();
  return p.isEmpty ? '?' : (p.length == 1 ? p.first[0] : p.first[0] + p.last[0]).toUpperCase();
}

/// Someone in the class: their camera when it is on, or their photo, or their initials.
class Face extends StatelessWidget {
  const Face(this.seat, {this.size = 48, this.picture, this.talking = false, this.badge, this.badgeColour, this.picked = false, super.key});
  final Seat seat;
  final double size;
  final Widget? picture;

  /// A ring while their voice is heard.
  final bool talking;
  final IconData? badge;
  final Color? badgeColour;
  final bool picked;

  @override
  Widget build(BuildContext context) {
    final t = context.tones, url = seat.avatarUrl;
    final letters = Center(
      child: Text(
        initials(seat.name),
        textScaler: TextScaler.noScaling,
        style: context.text.labelLarge!.copyWith(fontSize: (size * .33).clamp(13, 40), color: t.ink),
      ),
    );
    return SizedBox.square(
      dimension: size,
      child: Stack(
        clipBehavior: Clip.none,
        children: [
          Positioned.fill(
            child: AnimatedContainer(
              duration: context.move,
              foregroundDecoration: BoxDecoration(
                shape: BoxShape.circle,
                border: talking || picked ? Border.all(color: talking ? t.yes : t.ink, width: 2.5) : null,
              ),
              decoration: BoxDecoration(shape: BoxShape.circle, color: Color.alphaBlend(t.soft, Color.alphaBlend(t.soft, t.panel))),
              clipBehavior: Clip.antiAlias,
              child: picture ?? (url == null ? letters : Image.network(url, fit: BoxFit.cover, errorBuilder: (_, _, _) => letters)),
            ),
          ),
          if (badge != null)
            Positioned(
              right: -4,
              top: -4,
              child: Container(
                width: 22,
                height: 22,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  color: badgeColour ?? t.fill,
                  border: Border.all(color: t.bg, width: 2),
                ),
                child: Icon(badge, size: 13, color: badgeColour == null ? t.onFill : t.bg),
              ),
            ),
        ],
      ),
    );
  }
}

/// The class as its students see it: everyone who is here, in rows, with raised hands and whoever is talking.
class ClassSeats extends StatelessWidget {
  const ClassSeats({required this.seats, required this.meId, required this.talking, this.speakerId, super.key});
  final List<Seat> seats;
  final String meId;
  final Set<String> talking;
  final String? speakerId;

  @override
  Widget build(BuildContext context) {
    final here = seats.where((s) => s.here).toList(), names = shortNames(here);
    if (here.isEmpty) return const SizedBox.shrink();
    return MediaQuery.withClampedTextScaling(
      maxScaleFactor: 1.35,
      child: LayoutBuilder(
        builder: (context, box) {
          final size = here.length <= 8 ? 54.0 : 44.0, cell = size + 18 * MediaQuery.textScalerOf(context).scale(1);
          final across = (box.maxWidth / cell).floor().clamp(1, 9);
          // Every other row is one shorter, so faces sit between the two in front, as in a real room.
          final rows = <List<Seat>>[];
          for (var i = 0; i < here.length;) {
            final n = here.length <= across || across < 3 ? across : across - rows.length % 2;
            rows.add(here.sublist(i, (i + n).clamp(0, here.length)));
            i += n;
          }
          return Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              for (final row in rows)
                Padding(
                  padding: const EdgeInsets.only(bottom: 12),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      for (final s in row)
                        SizedBox(
                          width: cell,
                          child: Semantics(
                            label: [
                              if (s.id == meId) 'You' else s.name,
                              if (s.id == speakerId || talking.contains(s.id)) 'speaking',
                              if (s.hand) 'hand up',
                            ].join(', '),
                            excludeSemantics: true,
                            child: Column(
                              children: [
                                AnimatedSlide(
                                  duration: context.move,
                                  offset: Offset(0, s.hand ? -.08 : 0),
                                  child: Face(
                                    s,
                                    size: size,
                                    talking: s.id == speakerId || talking.contains(s.id),
                                    badge: s.hand ? Icons.back_hand_outlined : null,
                                  ),
                                ),
                                const SizedBox(height: 4),
                                Text(
                                  s.id == meId ? 'You' : names[s.id]!,
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: context.text.bodySmall!.copyWith(
                                    fontSize: 13,
                                    color: s.id == meId ? context.tones.ink : context.tones.sub,
                                    fontWeight: s.id == meId ? FontWeight.w600 : null,
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ),
                    ],
                  ),
                ),
            ],
          );
        },
      ),
    );
  }
}
