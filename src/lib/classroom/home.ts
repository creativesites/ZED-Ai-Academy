import "server-only";

import { createServiceClient } from "@/lib/supabase/server";
import { getLearnerCohortIds } from "@/lib/classroom/authz-helpers";
import { loadTeacherUpNext, type TeacherUpNextData } from "@/lib/tutor/server/up-next";
import {
  DEFAULT_TIMEZONE,
  getIsoWeekdayInTimezone,
} from "@/lib/time/weekdays";
import type { TenantContext } from "@/lib/tenants/context";

export type CohortOption = {
  id: string;
  name: string;
  description: string | null;
  is_session_active: boolean;
  active_room_name: string | null;
  active_schedule_id: string | null;
};

export type HomeLiveBanner = {
  isLive: boolean;
  title: string;
  cohortId: string | null;
  scheduleId: string | null;
};

export type HomeCourseItem = {
  id: string;
  title: string;
  slug: string;
  thumbnail_url: string | null;
  enrolled_at: string;
};

export type HomeAssignmentItem = {
  id: string;
  title: string;
  due_date: string;
  max_points: number;
  submission_status: "pending" | "submitted" | "graded" | "late" | "resubmit_requested";
  grade: number | null;
};

export type HomeScheduleItem = {
  id: string;
  title: string;
  schedule_type: string;
  is_recurring: boolean;
  day_of_week: number | null;
  start_time_only: string | null;
  end_time_only: string | null;
  starts_at: string | null;
  topics_covered: string | null;
};

export type HomeNoticeItem = {
  id: string;
  title: string;
  content: string;
  is_pinned: boolean;
  created_at: string;
};

export type ClassroomHomeData = {
  cohorts: CohortOption[];
  liveBanner: HomeLiveBanner | null;
  teacherUpNext: TeacherUpNextData | null;
  courses: HomeCourseItem[];
  assignmentsDue: HomeAssignmentItem[];
  upcomingSchedules: HomeScheduleItem[];
  latestNotices: HomeNoticeItem[];
};

export async function loadStudentCohorts(
  companyId: string,
  userId: string,
  isTeacher: boolean
): Promise<CohortOption[]> {
  const supabase = createServiceClient();

  if (isTeacher) {
    const { data } = await supabase
      .from("classroom_groups")
      .select("id, name, description, is_session_active, active_room_name, active_schedule_id")
      .eq("company_id", companyId)
      .order("name", { ascending: true });
    return (data || []) as CohortOption[];
  }

  const cohortIds = await getLearnerCohortIds(supabase, companyId, userId);
  if (cohortIds.length === 0) return [];

  const { data } = await supabase
    .from("classroom_groups")
    .select("id, name, description, is_session_active, active_room_name, active_schedule_id")
    .eq("company_id", companyId)
    .in("id", cohortIds)
    .order("name", { ascending: true });

  return (data || []) as CohortOption[];
}

function getNextScheduleTimestamp(s: HomeScheduleItem): number {
  if (!s.is_recurring && s.starts_at) {
    const ts = new Date(s.starts_at).getTime();
    return Number.isNaN(ts) ? Number.MAX_SAFE_INTEGER : ts;
  }
  const todayIso = getIsoWeekdayInTimezone(DEFAULT_TIMEZONE);
  const targetDay = s.day_of_week || 1;
  let diff = targetDay - todayIso;
  if (diff < 0) diff += 7;
  const [sh, sm] = (s.start_time_only || "09:00").split(":").map(Number);
  return diff * 86_400_000 + (sh || 9) * 3_600_000 + (sm || 0) * 60_000;
}

export async function loadClassroomHome(
  ctx: TenantContext & { userId: string },
  selectedGroupId?: string | null
): Promise<ClassroomHomeData> {
  const supabase = createServiceClient();
  const { company, userId, isTeacher } = ctx;
  const groupFilter =
    selectedGroupId && selectedGroupId !== "all" ? selectedGroupId : null;

  const [cohorts, companySessionRes, enrollmentsRes, assignmentsRes, submissionsRes, schedulesRes, noticesRes, teacherUpNext] =
    await Promise.all([
      loadStudentCohorts(company.id, userId, isTeacher),
      (supabase as any)
        .from("companies")
        .select("is_session_active, active_schedule_id")
        .eq("id", company.id)
        .maybeSingle(),
      supabase
        .from("enrollments")
        .select("enrolled_at, courses!inner(id, title, slug, thumbnail_url, company_id)")
        .eq("user_id", userId)
        .eq("courses.company_id", company.id)
        .order("enrolled_at", { ascending: false })
        .limit(4),
      supabase
        .from("classroom_assignments")
        .select("id, title, due_date, max_points, cohort_id, is_published")
        .eq("company_id", company.id)
        .order("due_date", { ascending: true })
        .limit(20),
      supabase
        .from("classroom_assignment_submissions")
        .select("assignment_id, status, grade")
        .eq("company_id", company.id)
        .eq("student_id", userId),
      supabase
        .from("class_schedules")
        .select(
          "id, title, schedule_type, is_recurring, day_of_week, start_time_only, end_time_only, starts_at, topics_covered, cohort_id:group_id"
        )
        .eq("company_id", company.id),
      supabase
        .from("classroom_announcements")
        .select("id, title, content, is_pinned, created_at, cohort_id")
        .eq("company_id", company.id)
        .order("is_pinned", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(12),
      loadTeacherUpNext({
        userId,
        companyId: company.id,
        academySlug: company.slug,
      }).catch(() => null),
    ]);

  const learnerCohortIds = new Set(cohorts.map((c) => c.id));

  const isVisibleByCohort = (cohortId: string | null | undefined) => {
    if (groupFilter) {
      return !cohortId || cohortId === groupFilter;
    }
    if (isTeacher) return true;
    return !cohortId || learnerCohortIds.has(cohortId);
  };

  // 1. Live Banner
  const activeCohort = cohorts.find(
    (c) => c.is_session_active && (!groupFilter || c.id === groupFilter)
  );
  let liveBanner: HomeLiveBanner | null = null;
  if (activeCohort) {
    liveBanner = {
      isLive: true,
      title: `${activeCohort.name} Live Class`,
      cohortId: activeCohort.id,
      scheduleId: activeCohort.active_schedule_id,
    };
  } else if (companySessionRes.data?.is_session_active && !groupFilter) {
    liveBanner = {
      isLive: true,
      title: `${company.name} Live Classroom`,
      cohortId: null,
      scheduleId: companySessionRes.data.active_schedule_id || null,
    };
  }

  // 2. Courses
  const courses: HomeCourseItem[] = (enrollmentsRes.data || [])
    .map((e: any) => {
      const c = Array.isArray(e.courses) ? e.courses[0] : e.courses;
      if (!c) return null;
      return {
        id: c.id,
        title: c.title,
        slug: c.slug,
        thumbnail_url: c.thumbnail_url,
        enrolled_at: e.enrolled_at,
      };
    })
    .filter(Boolean) as HomeCourseItem[];

  // 3. Assignments due soon
  const subMap = new Map<string, { status: string; grade: number | null }>();
  for (const sub of submissionsRes.data || []) {
    subMap.set(sub.assignment_id, { status: sub.status, grade: sub.grade });
  }

  const assignmentsDue: HomeAssignmentItem[] = (assignmentsRes.data || [])
    .filter((a: any) => (isTeacher || a.is_published) && isVisibleByCohort(a.cohort_id))
    .map((a: any) => {
      const sub = subMap.get(a.id);
      return {
        id: a.id,
        title: a.title,
        due_date: a.due_date,
        max_points: a.max_points,
        submission_status: (sub?.status || "pending") as HomeAssignmentItem["submission_status"],
        grade: sub?.grade ?? null,
      };
    })
    .filter((a) => a.submission_status !== "graded")
    .slice(0, 4);

  // 4. Upcoming classes
  const nowMs = Date.now();
  const upcomingSchedules: HomeScheduleItem[] = (schedulesRes.data || [])
    .filter((s: any) => isVisibleByCohort(s.cohort_id))
    .filter((s: any) => s.is_recurring !== false || !s.starts_at || new Date(s.starts_at).getTime() >= nowMs - 3_600_000)
    .map((s: any) => ({
      id: s.id,
      title: s.title,
      schedule_type: s.schedule_type,
      is_recurring: s.is_recurring !== false,
      day_of_week:
        s.is_recurring === false && s.starts_at
          ? getIsoWeekdayInTimezone(DEFAULT_TIMEZONE, new Date(s.starts_at))
          : s.day_of_week,
      start_time_only: s.start_time_only,
      end_time_only: s.end_time_only,
      starts_at: s.starts_at,
      topics_covered: s.topics_covered,
    }))
    .sort((a, b) => getNextScheduleTimestamp(a) - getNextScheduleTimestamp(b))
    .slice(0, 3);

  // 5. Latest notices
  const latestNotices: HomeNoticeItem[] = (noticesRes.data || [])
    .filter((n: any) => isVisibleByCohort(n.cohort_id))
    .slice(0, 3)
    .map((n: any) => ({
      id: n.id,
      title: n.title,
      content: n.content,
      is_pinned: Boolean(n.is_pinned),
      created_at: n.created_at,
    }));

  return {
    cohorts,
    liveBanner,
    teacherUpNext,
    courses,
    assignmentsDue,
    upcomingSchedules,
    latestNotices,
  };
}
