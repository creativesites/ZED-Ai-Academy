import "server-only";
import { createServiceClient } from "@/lib/supabase/server";
import type { Team, TeamMemberRole } from "@/types/database";
import { averageBestQuizScore, type MemberCourseProgress } from "./teams";

type Db = ReturnType<typeof createServiceClient>;

export interface TeamAccess {
  team: Team;
  academy: { id: string; slug: string; name: string; status: string; adminId: string | null };
  myRole: TeamMemberRole | null;
  isAcademyAdmin: boolean;
  isSuperAdmin: boolean;
  /** Manager of this team, academy owner/admin, or platform super admin. */
  canManage: boolean;
  canView: boolean;
}

export async function getTeamAccess(teamId: string, userId: string | null, db: Db = createServiceClient()): Promise<TeamAccess | null> {
  if (!/^[0-9a-f-]{36}$/i.test(teamId)) return null;
  const { data: team } = await db.from("teams").select("*").eq("id", teamId).maybeSingle();
  if (!team) return null;
  const [{ data: company }, member, profile, academyMember] = await Promise.all([
    db.from("companies").select("id, slug, name, status, admin_id").eq("id", team.company_id).maybeSingle(),
    userId
      ? db.from("team_members").select("role").eq("team_id", teamId).eq("profile_id", userId).maybeSingle()
      : Promise.resolve({ data: null }),
    userId ? db.from("profiles").select("role").eq("id", userId).maybeSingle() : Promise.resolve({ data: null }),
    userId
      ? db
          .from("company_members")
          .select("role")
          .eq("company_id", team.company_id)
          .eq("profile_id", userId)
          .eq("status", "active")
          .maybeSingle()
      : Promise.resolve({ data: null }),
  ]);
  if (!company) return null;

  const myRole = (member.data?.role as TeamMemberRole | undefined) ?? null;
  const isSuperAdmin = profile.data?.role === "super_admin";
  const isAcademyAdmin = Boolean(userId) && (company.admin_id === userId || academyMember.data?.role === "company_admin");
  const canManage = myRole === "manager" || isAcademyAdmin || isSuperAdmin;
  return {
    team: team as Team,
    academy: { id: company.id, slug: company.slug, name: company.name, status: company.status, adminId: company.admin_id },
    myRole,
    isAcademyAdmin,
    isSuperAdmin,
    canManage,
    canView: canManage || myRole !== null,
  };
}

export async function getTeamByInviteCode(code: string, db: Db = createServiceClient()) {
  const { data } = await db
    .from("teams")
    .select("id, name, org_name, company_id, invites_enabled, seat_limit")
    .eq("invite_code", code)
    .maybeSingle();
  return data;
}

/** Enrol profiles in courses (insert-only: never re-activates revoked access). */
export async function enrollProfilesInCourses(
  db: Db,
  companyId: string,
  profileIds: string[],
  courseIds: string[]
) {
  if (!profileIds.length || !courseIds.length) return;
  const { data: existing } = await db
    .from("enrollments")
    .select("user_id, course_id")
    .in("user_id", profileIds)
    .in("course_id", courseIds);
  const have = new Set((existing ?? []).map((e) => `${e.user_id}:${e.course_id}`));
  const rows = profileIds.flatMap((uid) =>
    courseIds
      .filter((cid) => !have.has(`${uid}:${cid}`))
      .map((cid) => ({
        user_id: uid,
        course_id: cid,
        company_id: companyId,
        source: "company_seat" as const,
        status: "active" as const,
        notes: "Assigned by team",
      }))
  );
  if (rows.length) {
    const { error } = await db.from("enrollments").insert(rows);
    if (error) throw new Error(error.message);
  }
}

export interface TeamReport {
  members: { profileId: string; name: string; email: string | null; role: TeamMemberRole; joinedAt: string }[];
  courses: { id: string; title: string; slug: string; dueDate: string | null }[];
  /** progress[profileId][courseId] */
  progress: Record<string, Record<string, MemberCourseProgress>>;
}

export async function loadTeamReport(teamId: string, db: Db = createServiceClient()): Promise<TeamReport> {
  const [{ data: memberRows }, { data: assignRows }] = await Promise.all([
    db.from("team_members").select("profile_id, role, joined_at").eq("team_id", teamId).order("joined_at"),
    db.from("team_course_assignments").select("course_id, due_date, assigned_at").eq("team_id", teamId).order("assigned_at"),
  ]);
  const profileIds = (memberRows ?? []).map((m) => m.profile_id);
  const courseIds = (assignRows ?? []).map((a) => a.course_id);

  const [{ data: profiles }, { data: courses }] = await Promise.all([
    profileIds.length
      ? db.from("profiles").select("id, full_name, email").in("id", profileIds)
      : Promise.resolve({ data: [] as { id: string; full_name: string | null; email: string | null }[] }),
    courseIds.length
      ? db.from("courses").select("id, title, slug").in("id", courseIds)
      : Promise.resolve({ data: [] as { id: string; title: string; slug: string }[] }),
  ]);
  const profileById = new Map((profiles ?? []).map((p) => [p.id, p]));
  const courseById = new Map((courses ?? []).map((c) => [c.id, c]));

  const report: TeamReport = {
    members: (memberRows ?? []).map((m) => ({
      profileId: m.profile_id,
      name: profileById.get(m.profile_id)?.full_name || "Unnamed member",
      email: profileById.get(m.profile_id)?.email ?? null,
      role: m.role as TeamMemberRole,
      joinedAt: m.joined_at,
    })),
    courses: (assignRows ?? [])
      .filter((a) => courseById.has(a.course_id))
      .map((a) => ({ id: a.course_id, title: courseById.get(a.course_id)!.title, slug: courseById.get(a.course_id)!.slug, dueDate: a.due_date })),
    progress: {},
  };
  if (!profileIds.length || !courseIds.length) return report;

  // Lessons → course
  const { data: modules } = await db.from("modules").select("id, course_id").in("course_id", courseIds);
  const moduleCourse = new Map((modules ?? []).map((m) => [m.id, m.course_id]));
  const { data: lessons } = moduleCourse.size
    ? await db.from("lessons").select("id, module_id").in("module_id", [...moduleCourse.keys()])
    : { data: [] as { id: string; module_id: string }[] };
  const lessonCourse = new Map((lessons ?? []).map((l) => [l.id, moduleCourse.get(l.module_id)!]));
  const totalLessons = new Map<string, number>();
  for (const cid of lessonCourse.values()) totalLessons.set(cid, (totalLessons.get(cid) ?? 0) + 1);
  const lessonIds = [...lessonCourse.keys()];

  const [{ data: done }, { data: enrollments }, { data: certs }, { data: quizzes }] = await Promise.all([
    lessonIds.length
      ? db.from("lesson_progress").select("user_id, lesson_id").eq("completed", true).in("user_id", profileIds).in("lesson_id", lessonIds)
      : Promise.resolve({ data: [] as { user_id: string; lesson_id: string }[] }),
    db.from("enrollments").select("user_id, course_id, status, completed_at").in("user_id", profileIds).in("course_id", courseIds),
    db.from("certificates").select("user_id, course_id").in("user_id", profileIds).in("course_id", courseIds),
    lessonIds.length
      ? db.from("quizzes").select("id, lesson_id").in("lesson_id", lessonIds)
      : Promise.resolve({ data: [] as { id: string; lesson_id: string }[] }),
  ]);
  const quizCourse = new Map((quizzes ?? []).map((q) => [q.id, lessonCourse.get(q.lesson_id)!]));
  const { data: attempts } = quizCourse.size
    ? await db.from("quiz_attempts").select("user_id, quiz_id, score").in("user_id", profileIds).in("quiz_id", [...quizCourse.keys()])
    : { data: [] as { user_id: string; quiz_id: string; score: number }[] };

  const key = (u: string, c: string) => `${u}:${c}`;
  const doneCount = new Map<string, number>();
  for (const d of done ?? []) {
    const c = lessonCourse.get(d.lesson_id);
    if (c) doneCount.set(key(d.user_id, c), (doneCount.get(key(d.user_id, c)) ?? 0) + 1);
  }
  const enr = new Map((enrollments ?? []).map((e) => [key(e.user_id, e.course_id), e]));
  const cert = new Set((certs ?? []).map((c) => key(c.user_id, c.course_id)));
  const att = new Map<string, { quiz_id: string; score: number }[]>();
  for (const a of attempts ?? []) {
    const c = quizCourse.get(a.quiz_id);
    if (!c) continue;
    const k = key(a.user_id, c);
    att.set(k, [...(att.get(k) ?? []), a]);
  }

  for (const uid of profileIds) {
    report.progress[uid] = {};
    for (const cid of courseIds) {
      const k = key(uid, cid);
      const e = enr.get(k);
      report.progress[uid][cid] = {
        enrolled: Boolean(e && e.status === "active"),
        completedLessons: doneCount.get(k) ?? 0,
        totalLessons: totalLessons.get(cid) ?? 0,
        completed: Boolean(e?.completed_at),
        certificate: cert.has(k),
        quizAverage: averageBestQuizScore(att.get(k) ?? []),
      };
    }
  }
  return report;
}
