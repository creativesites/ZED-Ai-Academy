import 'dart:async';

import 'package:cs_api/cs_api.dart';
import 'package:cs_data/cs_data.dart';
import 'package:cs_design/cs_design.dart';
import 'package:cs_frame/cs_frame.dart';
import 'package:cs_worlds/cs_worlds.dart';
import 'package:go_router/go_router.dart';

import 'live_class.dart';

/// The places, and where you can stand in each. The first is where you arrive.
enum WorldPlace {
  campus('Campus', {'all': 'Every floor'}),
  hallway('Hallway', {'in': 'Entrance', 'times': 'Timetable', 'board': 'Messages'}),
  classroom('Classroom', {'seat': 'Your seat', 'wall': 'The wall'}),
  studio('Tutor studio', {'in': 'Come in'}),
  library('Library', {'shelf': 'My courses', 'browse': 'Find more', 'files': 'Files', 'table': 'Study table'}),
  garden('Roof garden', {'in': 'Everyone'}),
  you('You', {'progress': 'Progress'});

  const WorldPlace(this.title, this.stops);
  final String title;
  final Map<String, String> stops;
}

String worldPath(WorldPlace p) => '/world/${p.name}';

/// What gets written in the rooms, from what the other screens already show.
Map<String, Object?> worldData({
  required List<CourseCard> mine,
  required List<CourseCard> catalogue,
  required List<ClassFile> files,
  required List<ClassTime> classes,
  required List<Room> rooms,
  required bool selling,
  required DateTime now,
}) {
  Map<String, Object?> book(CourseCard c, {required String band}) => {
    'id': c.id,
    'title': c.title,
    'colour': '#${BookCover.colourOf(c.id).toARGB32().toRadixString(16).padLeft(8, '0').substring(2)}',
    'pattern': BookCover.patternOf(c.id),
    'pct': c.lessonCount == 0 ? 0 : c.doneCount / c.lessonCount,
    'band': band,
    'by': c.academy.name,
    'about': c.description ?? '',
  };
  final folders = <String, List<ClassFile>>{};
  for (final f in files) {
    folders.putIfAbsent(f.folder ?? 'Other files', () => []).add(f);
  }
  final coming = classes.where((c) => c.endsAt.isAfter(now) || c.state == ClassTimeState.on).toList()..sort((a, b) => a.startsAt.compareTo(b.startsAt));
  String when(ClassTime c) => '${day(c.startsAt, now: now)} at ${clock(c.startsAt)}';
  return {
    'shelf': [for (final c in mine.take(6)) book(c, band: c.access == CourseCardAccess.waiting ? 'Waiting' : '')],
    // Store versions show only what costs nothing, here as on the ordinary screen.
    'browse': [
      for (final c in catalogue.where((c) => c.access != CourseCardAccess.open && (selling || c.price == null)).take(6)) book(c, band: priceOf(c.price)),
    ],
    'drawers': [
      for (final MapEntry(:key, :value) in folders.entries.take(5))
        {'name': key, 'line': count(value.length, 'file'), 'must': value.any((f) => f.mustConfirm && !f.confirmed)},
    ],
    'classes': [
      for (final (i, c) in coming.take(3).indexed)
        {
          'title': c.title,
          'when': when(c),
          'line': when(c),
          'note': c.state == ClassTimeState.on ? 'On now' : (c.topic ?? ''),
          'big': i == 0,
          'mark': c.state == ClassTimeState.on,
        },
    ],
    'next': coming.isEmpty
        ? null
        : {
            'title': coming.first.title,
            'topic': coming.first.topic ?? '',
            'teacher': coming.first.group ?? '',
            'when': coming.first.state == ClassTimeState.on ? 'On now' : when(coming.first),
          },
    'rooms': [
      for (final r in rooms.take(5)) {'title': r.name, 'line': r.last == null ? (r.about ?? '') : '${r.last!.by}: ${r.last!.text}', 'mark': r.unread > 0},
    ],
    'progress': [
      for (final c in mine.where((c) => c.access == CourseCardAccess.open).take(3))
        {'title': c.title, 'pct': c.lessonCount == 0 ? 0 : c.doneCount / c.lessonCount},
    ],
  };
}

class WorldPage extends StatefulWidget {
  const WorldPage(this.place, {super.key});
  final WorldPlace place;

  @override
  State<WorldPage> createState() => _WorldPageState();
}

class _WorldPageState extends State<WorldPage> {
  late WorldPlace _place = widget.place;
  late String _stop = _place.stops.keys.first;

  /// The book taken off its shelf, and what's inside it once known.
  String? _held;
  CourseDetail? _inside;
  StreamSubscription<CourseDetail?>? _reading;

  void _take(String? id) {
    _reading?.cancel();
    setState(() {
      _held = id;
      _inside = null;
    });
    if (id == null) return;
    final library = context.library, doc = Docs.course(id);
    _reading = library.watch(doc).listen((v) {
      if (mounted && v != null && v.course.id == _held) setState(() => _inside = v);
    });
    // Offline the book still opens; its pages fill in when there's a copy.
    library.refresh(doc).then<void>((_) {}, onError: (Object _) {});
  }

  List<CourseCard>? _mine;
  List<CourseCard> _catalogue = const [];
  List<ClassFile> _files = const [];
  List<ClassTime> _classes = const [];
  List<Room> _rooms = const [];
  final _watching = <StreamSubscription<Object?>>[];

  bool _shown = false, _failed = false, _noCopy = false;
  Timer? _patience;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_watching.isNotEmpty) return;
    // The room is built from the saved copies, and again if the server has something newer.
    void follow<T>(Doc<T> doc, void Function(T) take, {VoidCallback? missing}) {
      final library = context.library;
      _watching.add(
        library.watch(doc).listen((v) {
          if (v != null && mounted) setState(() => take(v));
        }),
      );
      library.refresh(doc).then<void>((_) {}, onError: (Object _) => missing?.call());
    }

    follow(
      Docs.myCourses,
      (v) => _mine = v.courses,
      missing: () {
        if (mounted) setState(() => _noCopy = true);
      },
    );
    follow(Docs.catalogue, (v) => _catalogue = v.courses);
    follow(Docs.files, (v) => _files = v.files);
    follow(Docs.timetable, (v) => _classes = v.classes);
    follow(Docs.rooms, (v) => _rooms = v.rooms);
    _wait();
  }

  void _wait() {
    _patience?.cancel();
    _patience = Timer(const Duration(seconds: 30), () {
      if (mounted && !_shown) setState(() => _failed = true);
    });
  }

  @override
  void dispose() {
    _patience?.cancel();
    _reading?.cancel();
    for (final s in _watching) {
      s.cancel();
    }
    super.dispose();
  }

  void _stand(String stop) {
    if (_held != null) _take(null);
    setState(() => _stop = stop);
  }

  void _go(WorldPlace place, [String? stop]) => setState(() {
    _reading?.cancel();
    _held = _inside = null;
    if (place != _place) {
      _shown = false;
      _wait();
    }
    _place = place;
    _stop = stop ?? place.stops.keys.first;
  });

  /// The ordinary screen that has everything this place has.
  String get _plain => switch (_place) {
    WorldPlace.campus || WorldPlace.library || WorldPlace.studio => '/library',
    WorldPlace.hallway || WorldPlace.classroom => '/timetable',
    WorldPlace.garden => '/messages',
    WorldPlace.you => '/you',
  };

  void _on(WorldEvent e) {
    switch (e) {
      case WorldShown():
        _patience?.cancel();
        setState(() => _shown = true);
      case WorldFailed():
        _patience?.cancel();
        setState(() => _failed = true);
      case WorldSwipe(:final dir):
        final ids = _place.stops.keys.toList();
        final to = (ids.indexOf(_stop) + dir).clamp(0, ids.length - 1);
        _stand(ids[to]);
      case WorldPick(:final kind, :final id):
        _picked(kind, id);
      case WorldReady():
        break;
    }
  }

  void _picked(String kind, String id) {
    switch (kind) {
      case 'place':
        final to = WorldPlace.values.asNameMap()[id];
        if (to != null) _go(to);
      case 'stop':
        _stand(id);
      // The first tap takes the book down; a tap on it in your hands opens the course.
      case 'course':
        id == _held ? context.push('/course/$id') : _take(id);
      case 'files':
        context.go('/library?part=files');
      case 'messages':
        context.go('/messages');
      case 'timetable':
        context.go('/timetable');
      case 'class':
        _toClass();
    }
  }

  ClassTime? get _next {
    final now = DateTime.now();
    final coming = _classes.where((c) => c.endsAt.isAfter(now) || c.state == ClassTimeState.on).toList()..sort((a, b) => a.startsAt.compareTo(b.startsAt));
    return coming.firstOrNull;
  }

  /// The way in shows from half an hour before, as on the timetable.
  bool get _canJoin {
    final c = _next;
    return c != null && (c.state == ClassTimeState.on || c.startsAt.difference(DateTime.now()).inMinutes < 30);
  }

  void _toClass() => _canJoin ? context.push(classPath(_next!)) : context.go('/timetable');

  CourseCard? get _carry {
    final open = (_mine ?? const []).where((c) => c.access == CourseCardAccess.open && c.next != null);
    return open.where((c) => c.doneCount > 0).firstOrNull ?? open.firstOrNull;
  }

  CourseCard? get _bookInHand => _held == null ? null : [...?_mine, ..._catalogue].where((c) => c.id == _held).firstOrNull;

  Map<String, Object?>? get _heldBook => _held == null
      ? null
      : {
          'id': _held,
          'toc': [
            for (final ch in _inside?.chapters ?? const <Chapter>[])
              [
                ch.title,
                [for (final l in ch.lessons) l.title],
              ],
          ],
        };

  /// One line of words and the one thing to do from here.
  (String, String, VoidCallback) get _here {
    final held = _bookInHand;
    if (held != null) {
      final about = held.description?.trim() ?? '';
      return (about.isEmpty ? held.title : '${held.title}. $about', 'Open the course', () => context.push('/course/${held.id}'));
    }
    final carry = _carry, next = _next;
    void lesson() => context.push('/course/${carry!.id}/lesson/${carry.next!.id}');
    (String, String, VoidCallback) onward() =>
        carry == null ? ('Tap a book to open it.', 'Open your library', () => context.go('/library')) : ('Next: ${carry.next!.title}', 'Carry on', lesson);
    return switch ((_place, _stop)) {
      (WorldPlace.campus, _) => ('Tap a floor to go there.', 'Go to the library', () => _go(WorldPlace.library)),
      (WorldPlace.library, 'browse') => ('Tap a book to see what is inside.', 'Search all courses', () => context.go('/library?part=find')),
      (WorldPlace.library, 'files') => ('A drawer for each folder. A red dot needs reading.', 'Open class files', () => context.go('/library?part=files')),
      (WorldPlace.library, _) => onward(),
      (WorldPlace.hallway, 'board') => ('Your groups’ latest messages.', 'Open messages', () => context.go('/messages')),
      (WorldPlace.hallway, 'times') => ('Your next classes.', 'See the whole week', () => context.go('/timetable')),
      (WorldPlace.hallway, _) => (next == null ? 'No classes coming up.' : 'Next: ${next.title}', 'Go to the classroom', () => _go(WorldPlace.classroom)),
      (WorldPlace.classroom, _) =>
        next == null
            ? ('No class coming up.', 'Open the timetable', () => context.go('/timetable'))
            : (
                next.state == ClassTimeState.on ? '${next.title} is on now.' : '${next.title}, ${day(next.startsAt)} at ${clock(next.startsAt)}',
                _canJoin ? 'Join class' : 'Open the timetable',
                _toClass,
              ),
      (WorldPlace.studio, _) => ('Speak or type, and see how you did after.', 'Practise now', () => context.push('/tutor')),
      (WorldPlace.garden, _) => ('A quiet spot after class.', 'Open messages', () => context.go('/messages')),
      (WorldPlace.you, _) => ('One plate for each course. The ring is how far you are.', 'Open your page', () => context.go('/you')),
    };
  }

  @override
  Widget build(BuildContext context) {
    final media = MediaQuery.of(context);
    final (line, action, onTap) = _here;
    final ready = _mine != null;
    final waited = !ready && _noCopy;
    return Scaffold(
      body: LayoutBuilder(
        builder: (context, box) {
          final card = ((_place.stops.length > 1 ? 196.0 : 140.0) + (_held == null ? 0 : 56)) * media.textScaler.scale(1).clamp(1, 1.4) + media.padding.bottom;
          return Stack(
            children: [
              if (ready && !_failed)
                Positioned.fill(
                  child: WorldView(
                    active: ModalRoute.of(context)?.isCurrent ?? true,
                    onEvent: _on,
                    state: WorldState(
                      place: _place.name,
                      stop: _stop,
                      calm: media.disableAnimations,
                      held: _heldBook,
                      inset: (card / box.maxHeight).clamp(0, .34),
                      data: worldData(
                        mine: _mine!,
                        catalogue: _catalogue,
                        files: _files,
                        classes: _classes,
                        rooms: _rooms,
                        selling: context.session.config?.selling ?? false,
                        now: DateTime.now(),
                      ),
                    ),
                  ),
                ),
              if (_failed || waited)
                Positioned.fill(
                  child: ColoredBox(
                    color: context.tones.bg,
                    child: Empty(
                      waited ? 'You’re offline' : 'The 3D view didn’t open',
                      body: waited ? 'Your courses haven’t been saved on this device yet.' : 'Everything here is on the ordinary screens too.',
                      action: Btn('Go to the ordinary screen', onTap: () => context.go(_plain)),
                    ),
                  ),
                )
              else if (!_shown)
                Positioned.fill(
                  child: IgnorePointer(
                    child: ColoredBox(
                      color: context.tones.bg,
                      child: Center(
                        child: Column(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            SizedBox.square(dimension: 26, child: CircularProgressIndicator(strokeWidth: 2.5, color: context.tones.sub)),
                            const SizedBox(height: 14),
                            Text('Opening the ${_place.title.toLowerCase()}', style: context.quiet),
                          ],
                        ),
                      ),
                    ),
                  ),
                ),
              Positioned(
                left: 12,
                right: 12,
                top: media.padding.top + 8,
                child: Row(
                  children: [
                    _Solid(SquareButton(Icons.arrow_back_rounded, 'Back', () => context.canPop() ? context.pop() : context.go(_plain))),
                    const SizedBox(width: 10),
                    Expanded(
                      child: Align(
                        alignment: Alignment.centerLeft,
                        child: DecoratedBox(
                          decoration: BoxDecoration(color: context.tones.panel, borderRadius: BorderRadius.circular(14)),
                          child: Padding(
                            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                            child: Semantics(header: true, child: Text(_place.title, style: context.text.titleMedium)),
                          ),
                        ),
                      ),
                    ),
                    if (_place != WorldPlace.campus) _Solid(SquareButton(Icons.layers_outlined, 'All floors', () => _go(WorldPlace.campus))),
                  ],
                ),
              ),
              if (ready && !_failed)
                Positioned(
                  left: 12,
                  right: 12,
                  bottom: media.padding.bottom + 12,
                  child: Center(
                    child: ConstrainedBox(
                      constraints: const BoxConstraints(maxWidth: 560),
                      child: Panel(
                        padding: const EdgeInsets.all(14),
                        child: Column(
                          mainAxisSize: MainAxisSize.min,
                          crossAxisAlignment: CrossAxisAlignment.stretch,
                          children: [
                            if (_place.stops.length > 1) ...[
                              SingleChildScrollView(
                                scrollDirection: Axis.horizontal,
                                child: Row(
                                  children: [
                                    for (final MapEntry(:key, :value) in _place.stops.entries)
                                      Padding(
                                        padding: const EdgeInsets.only(right: 8),
                                        child: ChoiceChip(
                                          label: Text(value),
                                          selected: key == _stop,
                                          showCheckmark: false,
                                          materialTapTargetSize: MaterialTapTargetSize.padded,
                                          onSelected: (_) => _stand(key),
                                        ),
                                      ),
                                  ],
                                ),
                              ),
                              const SizedBox(height: 8),
                            ],
                            Text(line, style: context.quiet, maxLines: 2, overflow: TextOverflow.ellipsis),
                            const SizedBox(height: 10),
                            Btn(action, wide: true, onTap: onTap),
                            if (_held != null) ...[const SizedBox(height: 8), Btn.quiet('Put it back', wide: true, onTap: () => _take(null))],
                          ],
                        ),
                      ),
                    ),
                  ),
                ),
            ],
          );
        },
      ),
    );
  }
}

/// Backing for a button over the picture, which may be light or dark.
class _Solid extends StatelessWidget {
  const _Solid(this.child);
  final Widget child;

  @override
  Widget build(BuildContext context) => DecoratedBox(
    decoration: BoxDecoration(color: context.tones.panel, borderRadius: BorderRadius.circular(14)),
    child: child,
  );
}

/// The way in from an ordinary screen. Nothing shows where 3D can't run.
class WorldDoor extends StatelessWidget {
  const WorldDoor(this.place, {super.key});
  final WorldPlace place;

  @override
  Widget build(BuildContext context) => !worldsSupported
      ? const SizedBox.shrink()
      : Panel(
          onTap: () => context.push(worldPath(place)),
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
          child: Row(
            children: [
              Icon(Icons.view_in_ar_outlined, color: context.tones.ink),
              const SizedBox(width: 14),
              Expanded(child: Text('Walk into the ${place.title.toLowerCase()}', style: context.text.titleSmall)),
              Icon(Icons.chevron_right_rounded, color: context.tones.sub),
            ],
          ),
        );
}
