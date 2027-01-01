import 'package:cs_api/cs_api.dart';
import 'package:cs_data/cs_data.dart';
import 'package:cs_design/cs_design.dart';
import 'package:cs_frame/cs_frame.dart';
import 'package:cs_worlds/cs_worlds.dart';
import 'package:go_router/go_router.dart';

import 'files.dart';
import 'world.dart';

class LibraryPage extends StatefulWidget {
  const LibraryPage({this.part, super.key});

  /// `files` or `find`, to open on that part.
  final String? part;

  @override
  State<LibraryPage> createState() => _LibraryPageState();
}

enum _Part { yours, files, find }

class _LibraryPageState extends State<LibraryPage> {
  late _Part _on = _partNamed(widget.part);

  static _Part _partNamed(String? name) => _Part.values.asNameMap()[name] ?? _Part.yours;

  @override
  void didUpdateWidget(LibraryPage old) {
    super.didUpdateWidget(old);
    if (old.part != widget.part) _on = _partNamed(widget.part);
  }

  @override
  Widget build(BuildContext context) {
    final title = Semantics(header: true, child: Text('Library', style: context.text.headlineMedium));
    final choices = Segments(
      items: const {_Part.yours: 'Courses', _Part.files: 'Files', _Part.find: 'Find more'},
      value: _on,
      onChanged: (v) => setState(() => _on = v),
    );
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(20, 16, 20, 8),
          child: context.isWide
              ? Row(
                  children: [
                    Expanded(child: title),
                    choices,
                  ],
                )
              : Column(crossAxisAlignment: CrossAxisAlignment.start, children: [title, const SizedBox(height: 14), choices]),
        ),
        Expanded(
          child: switch (_on) {
            _Part.yours => DocView(
              key: const ValueKey('yours'),
              doc: Docs.myCourses,
              builder: (_, list, _) => _Yours(list.courses, onFind: () => setState(() => _on = _Part.find)),
            ),
            _Part.files => const FilesView(),
            _Part.find => DocView(key: const ValueKey('find'), doc: Docs.catalogue, builder: (_, list, _) => _Find(list.courses)),
          },
        ),
      ],
    );
  }
}

class _Yours extends StatelessWidget {
  const _Yours(this.courses, {required this.onFind});
  final List<CourseCard> courses;
  final VoidCallback onFind;

  @override
  Widget build(BuildContext context) {
    if (courses.isEmpty) {
      return ListView(
        children: [
          const SizedBox(height: 60),
          Empty(
            'Your shelf is empty',
            body: 'Courses you start, buy or are given show here.',
            action: Btn('Find a course', onTap: onFind),
          ),
        ],
      );
    }
    // The one to carry on with: started and not finished, else the first that isn't finished.
    final open = courses.where((c) => c.access == CourseCardAccess.open && c.next != null);
    final carry = open.where((c) => c.doneCount > 0).firstOrNull ?? open.firstOrNull;
    return CustomScrollView(
      physics: const AlwaysScrollableScrollPhysics(),
      slivers: [
        SliverToBoxAdapter(
          child: Padding(
            padding: const EdgeInsets.fromLTRB(20, 8, 20, 4),
            child: Center(
              child: ConstrainedBox(
                constraints: const BoxConstraints(maxWidth: 720),
                child: Btn.quiet('Practise with your tutor', icon: Icons.mic_none_rounded, wide: true, onTap: () => context.push('/tutor')),
              ),
            ),
          ),
        ),
        if (worldsSupported)
          const SliverToBoxAdapter(
            child: Padding(padding: EdgeInsets.fromLTRB(20, 8, 20, 4), child: WorldDoor(WorldPlace.library)),
          ),
        if (carry != null)
          SliverToBoxAdapter(
            child: Padding(padding: const EdgeInsets.fromLTRB(20, 8, 20, 12), child: _CarryOn(carry)),
          ),
        _Shelf(courses, below: (c) => _progress(context, c), band: (c) => c.access == CourseCardAccess.waiting ? 'Waiting' : null),
      ],
    );
  }

  Widget _progress(BuildContext context, CourseCard c) => c.access == CourseCardAccess.waiting
      ? Text('The academy is checking your payment', style: context.text.bodySmall!.copyWith(color: context.tones.sub))
      : c.next == null && c.lessonCount > 0
      ? Text('Finished', style: context.text.bodySmall!.copyWith(color: context.tones.yes))
      : ProgressLine(done: c.doneCount, of: c.lessonCount);
}

class _CarryOn extends StatelessWidget {
  const _CarryOn(this.course);
  final CourseCard course;

  @override
  Widget build(BuildContext context) => InColourOf(
    course.academy.tint,
    child: Builder(
      builder: (context) => Panel(
        onTap: () => context.go('/course/${course.id}/lesson/${course.next!.id}'),
        child: Row(
          children: [
            // With large text the words need the room more than the cover does.
            if (MediaQuery.textScalerOf(context).scale(1) <= 1.3) ...[
              SizedBox(
                width: 76,
                child: BookCover(id: course.id, title: course.title),
              ),
              const SizedBox(width: 18),
            ],
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(course.doneCount == 0 ? 'Start with' : 'Carry on with', style: context.text.bodySmall!.copyWith(color: context.tones.sub)),
                  const SizedBox(height: 2),
                  Text(course.next!.title, style: context.text.titleLarge, maxLines: 3, overflow: TextOverflow.ellipsis),
                  const SizedBox(height: 4),
                  Text(course.title, style: context.quiet, maxLines: 1, overflow: TextOverflow.ellipsis),
                  const SizedBox(height: 12),
                  ProgressLine(done: course.doneCount, of: course.lessonCount),
                ],
              ),
            ),
            const SizedBox(width: 12),
            Icon(Icons.arrow_forward_rounded, color: context.tones.sub),
          ],
        ),
      ),
    ),
  );
}

class _Find extends StatefulWidget {
  const _Find(this.courses);
  final List<CourseCard> courses;
  @override
  State<_Find> createState() => _FindState();
}

class _FindState extends State<_Find> {
  String _q = '';

  @override
  Widget build(BuildContext context) {
    final selling = context.session.config?.selling ?? false;
    // Store versions show only what costs nothing.
    final all = selling ? widget.courses : widget.courses.where((c) => c.price == null).toList();
    final words = _q.toLowerCase().split(' ').where((w) => w.isNotEmpty);
    final found = all.where((c) => words.every('${c.title} ${c.description ?? ''} ${c.academy.name}'.toLowerCase().contains)).toList();
    return CustomScrollView(
      physics: const AlwaysScrollableScrollPhysics(),
      slivers: [
        SliverToBoxAdapter(
          child: Padding(
            padding: const EdgeInsets.fromLTRB(20, 8, 20, 12),
            child: TextField(
              onChanged: (v) => setState(() => _q = v),
              textInputAction: TextInputAction.search,
              decoration: const InputDecoration(hintText: 'Search courses', prefixIcon: Icon(Icons.search_rounded)),
            ),
          ),
        ),
        if (found.isEmpty)
          SliverToBoxAdapter(
            child: Padding(
              padding: const EdgeInsets.only(top: 40),
              child: Empty(all.isEmpty ? 'No other courses yet' : 'Nothing called “$_q”', body: all.isEmpty ? 'New courses show here.' : 'Try fewer words.'),
            ),
          )
        else
          _Shelf(
            found,
            band: (c) => c.access == CourseCardAccess.open ? null : priceOf(c.price),
            below: (c) => Text(
              c.academy.name,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: context.text.bodySmall!.copyWith(color: context.tones.sub),
            ),
          ),
      ],
    );
  }
}

class _Shelf extends StatelessWidget {
  const _Shelf(this.courses, {required this.below, required this.band});
  final List<CourseCard> courses;
  final Widget Function(CourseCard) below;
  final String? Function(CourseCard) band;

  @override
  Widget build(BuildContext context) => SliverLayoutBuilder(
    builder: (context, box) {
      final columns = (box.crossAxisExtent / 200).floor().clamp(2, 6);
      final width = (box.crossAxisExtent - 40 - (columns - 1) * 18) / columns;
      final scale = MediaQuery.textScalerOf(context).scale(16) / 16;
      return SliverPadding(
        padding: const EdgeInsets.fromLTRB(20, 12, 20, 32),
        sliver: SliverGrid.builder(
          itemCount: courses.length,
          gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
            crossAxisCount: columns,
            crossAxisSpacing: 18,
            mainAxisSpacing: 22,
            mainAxisExtent: width * 64 / 46 + 86 * scale,
          ),
          itemBuilder: (context, i) {
            final c = courses[i];
            return InColourOf(
              c.academy.tint,
              child: Semantics(
                button: true,
                child: InkWell(
                  borderRadius: BorderRadius.circular(12),
                  onTap: () => context.go('/course/${c.id}'),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      Hero(
                        tag: 'book-${c.id}',
                        child: BookCover(id: c.id, title: c.title, band: band(c)),
                      ),
                      const SizedBox(height: 12),
                      Text(c.title, maxLines: 2, overflow: TextOverflow.ellipsis, style: context.text.labelLarge),
                      const SizedBox(height: 7),
                      below(c),
                    ],
                  ),
                ),
              ),
            );
          },
        ),
      );
    },
  );
}
