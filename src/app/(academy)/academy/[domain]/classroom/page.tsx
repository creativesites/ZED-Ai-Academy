import Link from "next/link";
import { redirect } from "next/navigation";
import {
  Video,
  BookOpen,
  CalendarDays,
  FileCheck2,
  Megaphone,
  ArrowRight,
  Clock,
  Pin,
} from "lucide-react";
import { requireMember } from "@/lib/tenants/context";
import { loadClassroomHome } from "@/lib/classroom/home";
import { academyPath, classroomPath, learnPath } from "@/lib/routes";
import {
  DEFAULT_TIMEZONE,
  ISO_WEEKDAYS_SHORT,
  formatDateTimeInTimezone,
} from "@/lib/time/weekdays";
import { PageHeader } from "@/components/app/page-header";
import { EmptyState } from "@/components/app/empty-state";
import { StatusBadge } from "@/components/app/status-badge";
import { TeacherUpNextCard } from "@/components/tutor/TeacherUpNextCard";

export const metadata = {
  title: "Academy Classroom",
};

const LEGACY_TAB_ROUTES: Record<string, string> = {
  timetable: "/schedule",
  assignments: "/assignments",
  materials: "/materials",
  notices: "/notices",
  discussions: "/community",
  session: "/live",
  progress: "/progress",
  learning: "/learning",
};

export default async function TenantClassroomPage({
  params,
  searchParams,
}: {
  params: Promise<{ domain: string }>;
  searchParams: Promise<{
    tab?: string;
    cohort?: string;
    group?: string;
    scheduleId?: string;
  }>;
}) {
  const { domain } = await params;
  const query = await searchParams;
  const ctx = await requireMember(domain);

  // Back-compat redirect from legacy ?tab=... query routes
  const groupParam = query.group || query.cohort;
  if (query.tab && query.tab !== "overview") {
    const subRoute = LEGACY_TAB_ROUTES[query.tab];
    if (subRoute) {
      const nextParams = new URLSearchParams();
      if (groupParam && groupParam !== "all") nextParams.set("group", groupParam);
      if (query.scheduleId) nextParams.set("scheduleId", query.scheduleId);
      const qs = nextParams.toString();
      const target = classroomPath(ctx.company.slug, subRoute, ctx.basePath);
      redirect(qs ? `${target}?${qs}` : target);
    }
  }

  const home = await loadClassroomHome(ctx, groupParam);
  const groupSuffix =
    groupParam && groupParam !== "all" ? `?group=${encodeURIComponent(groupParam)}` : "";

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      <PageHeader
        eyebrow={ctx.isTeacher ? "Instructor preview" : "Student classroom"}
        title={`${ctx.company.name} Classroom`}
        description="Your live sessions, coursework, assignments, and AI teacher in one calm place."
        actions={
          <Link
            href={classroomPath(ctx.company.slug, `/live${groupSuffix}`, ctx.basePath)}
            className="inline-flex items-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-xs font-semibold text-white hover:bg-brand-hover transition-colors"
          >
            <Video className="h-4 w-4" />
            <span>{home.liveBanner ? "Join live room" : "Open live studio"}</span>
          </Link>
        }
      />

      {/* Live Now Banner */}
      {home.liveBanner && (
        <div className="rounded-2xl bg-ink p-5 sm:p-6 text-white shadow-sm border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <StatusBadge
              status="live"
              className="bg-emerald-500/20 text-emerald-300 border-emerald-400/30"
            />
            <h2 className="text-lg sm:text-xl font-bold text-white">
              {home.liveBanner.title} is in session
            </h2>
            <p className="text-xs sm:text-sm text-slate-300">
              Join the studio for audio, shared notes, live polls, and automatic attendance.
            </p>
          </div>
          <Link
            href={classroomPath(
              ctx.company.slug,
              `/live${
                home.liveBanner.scheduleId
                  ? `?scheduleId=${encodeURIComponent(home.liveBanner.scheduleId)}`
                  : groupSuffix
              }`,
              ctx.basePath
            )}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-brand px-5 py-3 text-sm font-semibold text-white hover:bg-brand-hover transition-colors"
          >
            <Video className="h-4 w-4" />
            <span>Enter live class</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      )}

      {/* AI Teacher "Up next with <Teacher>" Card */}
      {home.teacherUpNext && (
        <TeacherUpNextCard
          teacher={home.teacherUpNext.teacher}
          upNext={home.teacherUpNext.upNext}
          teacherHomeHref={academyPath(ctx.company.slug, "/practice", ctx.basePath)}
          startHref={academyPath(ctx.company.slug, "/courses", ctx.basePath)}
          academyName={ctx.company.name}
        />
      )}

      {/* Main Workspace Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {/* Continue Learning */}
          <section className="rounded-2xl border border-line bg-surface p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-brand-text" />
                <h2 className="text-base font-bold text-ink">Continue learning</h2>
              </div>
              <Link
                href={classroomPath(ctx.company.slug, `/learning${groupSuffix}`, ctx.basePath)}
                className="text-xs font-semibold text-brand-text hover:underline"
              >
                All courses
              </Link>
            </div>

            {home.courses.length === 0 ? (
              <EmptyState
                icon={BookOpen}
                title="No enrolled courses yet"
                description="Browse your academy catalog to enroll in structured lessons and modules."
                actionLabel="Browse academy courses"
                actionHref={academyPath(ctx.company.slug, "/courses", ctx.basePath)}
              />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {home.courses.map((course) => (
                  <Link
                    key={course.id}
                    href={learnPath(course.slug)}
                    className="group rounded-xl border border-line bg-canvas p-4 hover:border-brand/40 hover:bg-white transition-all flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-ink group-hover:text-brand-text truncate">
                        {course.title}
                      </p>
                      <p className="text-xs text-muted mt-0.5">Open coursework</p>
                    </div>
                    <ArrowRight className="h-4 w-4 text-muted group-hover:text-brand-text shrink-0" />
                  </Link>
                ))}
              </div>
            )}
          </section>

          {/* Assignments Due */}
          <section className="rounded-2xl border border-line bg-surface p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileCheck2 className="h-4 w-4 text-brand-text" />
                <h2 className="text-base font-bold text-ink">Assignments due soon</h2>
              </div>
              <Link
                href={classroomPath(ctx.company.slug, `/assignments${groupSuffix}`, ctx.basePath)}
                className="text-xs font-semibold text-brand-text hover:underline"
              >
                View all
              </Link>
            </div>

            {home.assignmentsDue.length === 0 ? (
              <EmptyState
                icon={FileCheck2}
                title="You are caught up"
                description="No pending assignments right now. New homework posted by instructors will show up here."
              />
            ) : (
              <div className="divide-y divide-line">
                {home.assignmentsDue.map((task) => {
                  const isOverdue =
                    task.submission_status === "pending" &&
                    new Date(task.due_date).getTime() < Date.now();
                  return (
                    <Link
                      key={task.id}
                      href={classroomPath(
                        ctx.company.slug,
                        `/assignments/${task.id}${groupSuffix}`,
                        ctx.basePath
                      )}
                      className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3 hover:opacity-85 transition-opacity"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-ink truncate">{task.title}</p>
                        <p className="text-xs text-muted mt-0.5">
                          Due {formatDateTimeInTimezone(task.due_date, DEFAULT_TIMEZONE)} · {task.max_points} pts
                        </p>
                      </div>
                      <StatusBadge
                        status={isOverdue ? "overdue" : task.submission_status}
                      />
                    </Link>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {/* Right Rail: Today & Next + Notices */}
        <div className="space-y-6">
          <section className="rounded-2xl border border-line bg-surface p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CalendarDays className="h-4 w-4 text-brand-text" />
                <h2 className="text-base font-bold text-ink">Upcoming classes</h2>
              </div>
              <Link
                href={classroomPath(ctx.company.slug, `/schedule${groupSuffix}`, ctx.basePath)}
                className="text-xs font-semibold text-brand-text hover:underline"
              >
                Full timetable
              </Link>
            </div>

            {home.upcomingSchedules.length === 0 ? (
              <p className="text-xs text-muted py-4">
                No upcoming classes on your schedule yet.
              </p>
            ) : (
              <div className="space-y-2.5">
                {home.upcomingSchedules.map((lesson) => {
                  const dayLabel =
                    lesson.day_of_week && lesson.is_recurring
                      ? ISO_WEEKDAYS_SHORT[lesson.day_of_week - 1]
                      : null;
                  return (
                    <Link
                      key={lesson.id}
                      href={classroomPath(
                        ctx.company.slug,
                        `/live?scheduleId=${encodeURIComponent(lesson.id)}`,
                        ctx.basePath
                      )}
                      className="block rounded-xl border border-line bg-canvas p-3.5 hover:border-brand/40 transition-colors"
                    >
                      <p className="text-sm font-semibold text-ink truncate">{lesson.title}</p>
                      <p className="text-xs text-muted mt-1 flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5 text-brand-text shrink-0" />
                        {lesson.is_recurring && dayLabel
                          ? `${dayLabel} · ${lesson.start_time_only?.slice(0, 5) || "TBA"}`
                          : lesson.starts_at
                            ? formatDateTimeInTimezone(lesson.starts_at, DEFAULT_TIMEZONE)
                            : "Scheduled session"}
                      </p>
                    </Link>
                  );
                })}
              </div>
            )}
          </section>

          <section className="rounded-2xl border border-line bg-surface p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Megaphone className="h-4 w-4 text-brand-text" />
                <h2 className="text-base font-bold text-ink">Latest notices</h2>
              </div>
              <Link
                href={classroomPath(ctx.company.slug, `/notices${groupSuffix}`, ctx.basePath)}
                className="text-xs font-semibold text-brand-text hover:underline"
              >
                Notice board
              </Link>
            </div>

            {home.latestNotices.length === 0 ? (
              <p className="text-xs text-muted py-4">
                No announcements posted yet.
              </p>
            ) : (
              <div className="space-y-3">
                {home.latestNotices.map((notice) => (
                  <div
                    key={notice.id}
                    className="rounded-xl border border-line bg-canvas p-3.5 space-y-1"
                  >
                    <div className="flex items-center gap-1.5">
                      {notice.is_pinned && <Pin className="h-3 w-3 text-brand-text shrink-0" />}
                      <p className="text-xs font-bold text-ink truncate">{notice.title}</p>
                    </div>
                    <p className="text-xs text-muted line-clamp-2">{notice.content}</p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
