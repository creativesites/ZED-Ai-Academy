import 'dart:async';

import 'package:cs_api/cs_api.dart';
import 'package:cs_data/cs_data.dart';
import 'package:cs_design/cs_design.dart';
import 'package:cs_frame/cs_frame.dart';
import 'package:go_router/go_router.dart';

import 'router.dart';

class PeoplePageView extends StatefulWidget {
  const PeoplePageView({super.key});
  @override
  State<PeoplePageView> createState() => _PeoplePageViewState();
}

class _PeoplePageViewState extends State<PeoplePageView> {
  Timer? _pause;
  String _q = '';

  /// What the server found for [_q], and pages after the first. Null while it looks.
  PeoplePage? _found;
  List<PersonRow> _more = const [];
  bool _loading = false;
  String? _problem, _for;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_for == context.academy.id) return;
    _for = context.academy.id;
    _more = const [];
    _found = null;
    _q = '';
  }

  @override
  void dispose() {
    _pause?.cancel();
    super.dispose();
  }

  void _type(String v) {
    _pause?.cancel();
    setState(() {
      _q = v.trim();
      _found = null;
      _more = const [];
      _problem = null;
    });
    if (_q.isNotEmpty) _pause = Timer(const Duration(milliseconds: 300), () => _load(0));
  }

  Future<void> _load(int skip) async {
    final q = _q, academy = context.academy.id;
    setState(() {
      _loading = true;
      _problem = null;
    });
    PeoplePage? page;
    String? problem;
    try {
      page = await context.session.api.getPeople(academy, q: q.isEmpty ? null : q, skip: '$skip');
    } on Exception catch (e) {
      problem = '$e';
    }
    // The person may have typed on, or changed academy.
    if (!mounted || q != _q || academy != _for) return;
    setState(() {
      _loading = false;
      _problem = problem;
      if (page == null) return;
      if (skip == 0) {
        _found = page;
      } else {
        _more = [..._more, ...page.people];
      }
    });
  }

  @override
  Widget build(BuildContext context) => DocView(
    key: ValueKey(context.academy.id),
    doc: Docs.people(context.academy.id),
    builder: (context, first, _) {
      final page = _q.isEmpty ? first : _found;
      final rows = [...?page?.people, ..._more];
      return CustomScrollView(
        physics: const AlwaysScrollableScrollPhysics(),
        slivers: [
          SliverPadding(
            padding: const EdgeInsets.fromLTRB(20, 16, 20, 12),
            sliver: SliverToBoxAdapter(
              child: _Middle(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Semantics(header: true, child: Text('People', style: context.text.headlineMedium)),
                    const SizedBox(height: 16),
                    TextField(
                      onChanged: _type,
                      textInputAction: TextInputAction.search,
                      decoration: const InputDecoration(hintText: 'Search by name or email', prefixIcon: Icon(Icons.search_rounded)),
                    ),
                    if (_problem != null)
                      Padding(
                        padding: const EdgeInsets.only(top: 12),
                        child: Text(_problem!, style: context.quiet),
                      ),
                    if (page != null && rows.isEmpty)
                      Padding(padding: const EdgeInsets.only(top: 40), child: Empty(_q.isEmpty ? 'Nobody here yet' : 'Nobody called “$_q”')),
                  ],
                ),
              ),
            ),
          ),
          SliverPadding(
            padding: const EdgeInsets.symmetric(horizontal: 20),
            sliver: SliverList.builder(
              itemCount: rows.length,
              itemBuilder: (context, i) => _Middle(child: _Row(rows[i])),
            ),
          ),
          SliverPadding(
            padding: const EdgeInsets.fromLTRB(20, 14, 20, 32),
            sliver: SliverToBoxAdapter(
              child: page == null || rows.length >= page.total
                  ? null
                  : _Middle(
                      child: Btn.quiet('Show more', busy: _loading, wide: true, onTap: () => _load(rows.length)),
                    ),
            ),
          ),
        ],
      );
    },
  );
}

class _Middle extends StatelessWidget {
  const _Middle({required this.child});
  final Widget child;
  @override
  Widget build(BuildContext context) => Center(
    child: ConstrainedBox(
      constraints: const BoxConstraints(maxWidth: 720),
      child: SizedBox(width: double.infinity, child: child),
    ),
  );
}

class _Row extends StatelessWidget {
  const _Row(this.row);
  final PersonRow row;
  @override
  Widget build(BuildContext context) => InkWell(
    onTap: () => context.push('/person/${Uri.encodeComponent(row.person.id)}'),
    borderRadius: BorderRadius.circular(14),
    child: Padding(
      padding: const EdgeInsets.symmetric(horizontal: 4, vertical: 10),
      child: MergeSemantics(
        child: Row(
          children: [
            Initials(row.person.name),
            const SizedBox(width: 14),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(row.person.name, style: context.text.labelLarge),
                  Text(
                    row.role == MembershipRole.student ? (row.courseCount == 0 ? 'No courses yet' : count(row.courseCount, 'course')) : row.role.label,
                    style: context.text.bodySmall!.copyWith(color: context.tones.sub),
                  ),
                ],
              ),
            ),
            Icon(Icons.chevron_right_rounded, color: context.tones.sub),
          ],
        ),
      ),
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

class PersonPage extends StatelessWidget {
  const PersonPage(this.id, {super.key});
  final String id;

  @override
  Widget build(BuildContext context) {
    final academy = context.academy, money = context.handlesMoney;
    return SubPage(
      back: '/people',
      child: DocView(
        doc: Docs.person(academy.id, id),
        builder: (context, d, _) {
          final p = d.row.person;
          return Column720(
            children: [
              Row(
                children: [
                  Initials(p.name, size: 60),
                  const SizedBox(width: 16),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(p.name, style: context.text.headlineMedium),
                        Text([d.row.role.label, ?p.email].join(' · '), style: context.quiet),
                      ],
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 24),
              Text('Courses', style: context.text.titleMedium),
              const SizedBox(height: 8),
              if (d.courses.isEmpty) Text('None yet.', style: context.quiet),
              for (final c in d.courses)
                Padding(
                  padding: const EdgeInsets.only(bottom: 10),
                  child: Panel(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        Text(c.title, style: context.text.labelLarge),
                        const SizedBox(height: 8),
                        if (c.access == CourseCardAccess.waiting)
                          Text('Waiting for their payment', style: context.quiet)
                        else ...[
                          ProgressLine(done: c.doneCount, of: c.lessonCount),
                          const SizedBox(height: 6),
                          Text('${c.doneCount} of ${c.lessonCount} done', style: context.text.bodySmall!.copyWith(color: context.tones.sub)),
                        ],
                      ],
                    ),
                  ),
                ),
              if (money) ...[
                const SizedBox(height: 8),
                Btn.quiet(
                  'Give a course',
                  wide: true,
                  icon: Icons.add_rounded,
                  onTap: () => showDialog<void>(
                    context: context,
                    builder: (_) => _Give(academy: academy.id, person: d, library: context.library),
                  ),
                ),
              ],
            ],
          );
        },
      ),
    );
  }
}

class _Give extends StatefulWidget {
  const _Give({required this.academy, required this.person, required this.library});
  final String academy;
  final PersonDetail person;
  final Library library;
  @override
  State<_Give> createState() => _GiveState();
}

class _GiveState extends State<_Give> {
  late final Future<List<AcademyCourse>> _courses = _load();
  String? _busy, _problem;

  Future<List<AcademyCourse>> _load() async {
    final has = {
      for (final c in widget.person.courses)
        if (c.access == CourseCardAccess.open) c.id,
    };
    final doc = Docs.academyCourses(widget.academy);
    final AcademyCourseList list = await widget.library.read(doc) ?? await widget.library.refresh(doc);
    return [
      for (final c in list.courses)
        if (c.status == AcademyCourseStatus.published && !has.contains(c.id)) c,
    ];
  }

  Future<void> _give(AcademyCourse c) async {
    setState(() {
      _busy = c.id;
      _problem = null;
    });
    final id = widget.person.row.person.id;
    try {
      final d = await widget.library.api.giveCourse(widget.academy, GiveCourse(personId: id, courseId: c.id));
      await widget.library.save(Docs.person(widget.academy, id), d.toJson());
      if (!mounted) return;
      Navigator.pop(context);
    } on Exception catch (e) {
      if (mounted) {
        setState(() {
          _busy = null;
          _problem = '$e';
        });
      }
    }
  }

  @override
  Widget build(BuildContext context) => AlertDialog(
    backgroundColor: context.tones.panel,
    title: Text('Give ${widget.person.row.person.name} a course', style: context.text.titleLarge),
    content: SizedBox(
      width: 380,
      child: FutureBuilder(
        future: _courses,
        builder: (context, s) {
          if (s.hasError) return Text('${s.error}', style: context.quiet);
          if (!s.hasData) return const SizedBox(height: 60, child: Center(child: CircularProgressIndicator(strokeWidth: 2.5)));
          return SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              spacing: 8,
              children: [
                Text(s.data!.isEmpty ? 'They already have every course.' : 'It opens for them at once, with nothing to pay.', style: context.quiet),
                for (final c in s.data!) Btn.quiet(c.title, wide: true, busy: _busy == c.id, onTap: _busy != null ? null : () => _give(c)),
                if (_problem != null) Text(_problem!, style: context.quiet.copyWith(color: context.tones.no)),
              ],
            ),
          );
        },
      ),
    ),
    actions: [Btn.quiet('Close', onTap: () => Navigator.pop(context))],
  );
}
