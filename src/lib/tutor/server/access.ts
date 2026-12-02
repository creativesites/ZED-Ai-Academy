import "server-only";
import { createServiceClient } from "@/lib/supabase/server";
import type { Database } from "@/types/database";
import { ZEDAI_TENANT_ID } from "../../tenants/constants.ts";
import { DEFAULT_TEACHER_NAME } from "../course-teacher.ts";
import {
  decideTutorAccess,
  NOT_FOUND_REASONS,
  startOfMonthUtc,
  type AccessDenyReason,
  type TutorAccessFacts,
} from "../entitlements.ts";
import { loadWeakMasteryRows } from "../mastery/server.ts";
import { buildRevisionSprintScenario } from "../mastery/sprint.ts";
import type { ObjectiveRef } from "../learner/objectives.ts";
import { loadObjectiveRefsByIds } from "../learner/objectives-server.ts";
import { planRevisionForLearner } from "../learner/scheduler-server.ts";
import { legacyLevelFromP } from "../learner/knowledge.ts";
import type { Mode, SessionOrigin } from "../scenario.ts";
import { resolveDefaultPersona } from "./session-context.ts";
import { STAFF_MEMBER_ROLES } from "../../authz/policy.ts";

// Loads the facts for entitlements.ts and applies them. All DB reads use the service client;
// the authorization decision is made here, from the verified Clerk user id.

type ScenarioRow = Database["public"]["Tables"]["practice_scenarios"]["Row"];
type PersonaRow = Database["public"]["Tables"]["ai_personas"]["Row"];
type SettingsRow = Database["public"]["Tables"]["tutor_settings"]["Row"];

export type ResolvedTutorAccess =
  | {
      ok: true;
      companyId: string;
      scenario: ScenarioRow;
      persona: PersonaRow;
      allowedModes: Mode[];
      /** Free-practice minutes left this month. Only set for the practice origin. */
      liveMinutesLeft?: number;
      lessonId: string | null;
      assignmentId: string | null;
      sprint?: boolean;
      sprintContext?: {
        kind: "revision_sprint";
        courseId: string | null;
        courseTitle: string | null;
        focusObjective: string | null;
        /** Registered objectives the sprint was seeded with (P2-03). */
        objectives?: Array<{ id: string; code: string | null; text: string }>;
        /** Set when the review scheduler chose the objectives (P2-07) instead of "3 weakest". */
        plan?: {
          source: "scheduler";
          items: Array<{ key: string; id: string | null; reason: string; retentionCheckpoint: number | null; due: boolean }>;
        };
        personaId: string;
        teacherName: string;
        scenario: {
          title: string;
          goal: string;
          beats: unknown;
          target_items: unknown;
        };
      };
    }
  | { ok: false; reason: AccessDenyReason; status: 403 | 404 };

export type ResolveTutorAccessInput = {
  userId: string;
  scenarioId?: string;
  origin: SessionOrigin;
  lessonId?: string;
  assignmentId?: string;
  sprint?: boolean;
  courseId?: string;
  focusObjective?: string;
  /** Registered objective ids to seed a revision sprint with (only honoured for an enrolled course). */
  objectiveIds?: string[];
  companyId?: string;
};

const STAFF_ROLES: readonly string[] = STAFF_MEMBER_ROLES;

export const DEFAULT_TUTOR_SETTINGS = {
  practice_room_enabled: true,
  free_practice_minutes_per_month: 60,
  allowed_modes: ["live", "voice", "text"] as Mode[],
  enabled_persona_ids: null as string[] | null,
};

export async function resolveTutorAccess(input: ResolveTutorAccessInput): Promise<ResolvedTutorAccess> {
  const supabase = createServiceClient();
  const deny = (reason: AccessDenyReason): ResolvedTutorAccess => ({
    ok: false,
    reason,
    status: NOT_FOUND_REASONS.has(reason) ? 404 : 403,
  });

  // 1. Assignment and lesson context.
  const { data: assignment } = input.assignmentId
    ? await supabase
        .from("tutor_assignments")
        .select("id, company_id, scenario_id, group_id")
        .eq("id", input.assignmentId)
        .maybeSingle()
    : { data: null };

  let learnerInGroup = false;
  let targetedToLearners = false;
  let learnerTargeted = false;
  if (assignment) {
    if (assignment.group_id) {
      const { data: membership } = await supabase
        .from("classroom_group_members")
        .select("group_id")
        .eq("group_id", assignment.group_id)
        .eq("profile_id", input.userId)
        .maybeSingle();
      learnerInGroup = !!membership;
    }
    const targetRes = await (supabase as unknown as {
      from: (t: string) => {
        select: (c: string) => {
          eq: (k: string, v: unknown) => {
            limit: (n: number) => Promise<{
              data: Array<{ user_id: string }> | null;
              error: { code?: string; message?: string } | null;
            }>;
          };
        };
      };
    })
      .from("tutor_assignment_learners")
      .select("user_id")
      .eq("assignment_id", assignment.id)
      .limit(200);
    if (!targetRes.error && targetRes.data && targetRes.data.length > 0) {
      targetedToLearners = true;
      learnerTargeted = targetRes.data.some((r) => r.user_id === input.userId);
    }
  }

  let lesson: { exists: boolean; courseId: string | null } | null = null;
  if (input.lessonId) {
    const { data: lessonRow } = await supabase
      .from("lessons")
      .select("id, module_id")
      .eq("id", input.lessonId)
      .maybeSingle();
    if (!lessonRow) {
      lesson = { exists: false, courseId: null };
    } else {
      const { data: moduleRow } = await supabase
        .from("modules")
        .select("course_id")
        .eq("id", lessonRow.module_id)
        .maybeSingle();
      lesson = { exists: true, courseId: moduleRow?.course_id ?? null };
    }
  }

  // 2. Scenario: explicit, else the assignment's, else the newest published one for the lesson.
  let scenarioId = input.scenarioId ?? assignment?.scenario_id ?? null;
  if (input.origin === "practice" && input.sprint && !scenarioId) {
    const [{ data: profile }, { data: memberships }, { data: platform }, { data: courseRow }] = await Promise.all([
      supabase.from("profiles").select("company_id").eq("id", input.userId).maybeSingle(),
      supabase.from("company_members").select("company_id, role").eq("profile_id", input.userId).eq("status", "active"),
      supabase.from("companies").select("id").eq("id", ZEDAI_TENANT_ID).maybeSingle(),
      input.courseId
        ? supabase.from("courses").select("id, title, company_id").eq("id", input.courseId).maybeSingle()
        : Promise.resolve({ data: null as { id: string; title: string; company_id: string } | null }),
    ]);

    const platformId = platform?.id ?? null;
    const activeRoles = new Map((memberships ?? []).map((m) => [m.company_id, m.role as string]));

    let companyId: string | null = null;
    let fallback = false;
    if (input.companyId && activeRoles.has(input.companyId)) {
      companyId = input.companyId;
    } else if (courseRow?.company_id && activeRoles.has(courseRow.company_id)) {
      companyId = courseRow.company_id;
    } else if (profile?.company_id && activeRoles.has(profile.company_id)) {
      companyId = profile.company_id;
    } else if (memberships && memberships.length > 0) {
      companyId = memberships[0].company_id;
    } else if (platformId) {
      companyId = platformId;
      fallback = true;
    }
    if (!companyId) return deny("not_tenant_member");

    const member = fallback || activeRoles.has(companyId);
    const staff = STAFF_ROLES.includes(activeRoles.get(companyId) ?? "");
    const [{ data: company }, { data: settingsRow }, { data: sessions }] = await Promise.all([
      supabase.from("companies").select("status").eq("id", companyId).maybeSingle(),
      supabase.from("tutor_settings").select("*").eq("company_id", companyId).maybeSingle(),
      supabase
        .from("tutor_sessions")
        .select("learner_speaking_ms, teacher_speaking_ms")
        .eq("company_id", companyId)
        .eq("user_id", input.userId)
        .eq("origin", "practice")
        .gte("started_at", startOfMonthUtc(new Date())),
    ]);
    const settings = resolveSettings(settingsRow);
    const practiceUsedMs = (sessions ?? []).reduce(
      (sum, s) => sum + s.learner_speaking_ms + s.teacher_speaking_ms,
      0,
    );

    const persona = await resolveDefaultPersona(supabase, companyId);
    const teacherName = persona.display_name ?? persona.name ?? DEFAULT_TEACHER_NAME;
    const weak = await loadWeakMasteryRows({
      supabase,
      userId: input.userId,
      companyId,
      courseId: courseRow?.id ?? input.courseId ?? null,
      limit: 6,
    });
    const seeded = await loadSeededSprintObjectives(supabase, {
      userId: input.userId,
      companyId,
      courseId: courseRow?.id ?? null,
      objectiveIds: input.objectiveIds ?? [],
      staff,
    });
    // P2-07: an unseeded revision is built by the review scheduler (due items, interleaved, prerequisites
    // first). Falls back to the legacy "3 weakest" selection when the scheduler's columns are not migrated.
    const plan =
      seeded.length === 0 && !input.focusObjective
        ? await planRevisionForLearner({
            client: supabase,
            userId: input.userId,
            companyId,
            courseId: courseRow?.id ?? input.courseId ?? null,
          })
        : null;
    const planned = plan && plan.objectives.length > 0 ? plan.objectives : null;
    const plannedRegistered = (planned ?? [])
      .filter((o) => !!o.objectiveId)
      .map((o) => ({ id: o.objectiveId as string, code: null, text: o.text }));
    const built = buildRevisionSprintScenario({
      personaId: persona.id,
      teacherName,
      weakObjectives: planned
        ? planned
            .filter((o) => !o.objectiveId)
            .map((o) => ({ objectiveText: o.text, level: legacyLevelFromP(o.pEffective) }))
        : weak,
      courseTitle: courseRow?.title ?? null,
      focusObjective: input.focusObjective ?? null,
      seededObjectives: planned ? plannedRegistered : seeded,
    });

    const now = new Date().toISOString();
    const syntheticScenario: ScenarioRow = {
      id: "00000000-0000-4000-8000-000000000000",
      company_id: companyId,
      course_id: courseRow?.id ?? input.courseId ?? null,
      lesson_id: null,
      skill_pack: built.skill_pack,
      persona_id: persona.id,
      title: built.title,
      goal: built.goal,
      beats: built.beats as ScenarioRow["beats"],
      target_items: built.target_items as ScenarioRow["target_items"],
      level: null,
      exam_task: null,
      max_minutes: built.max_minutes,
      allowed_modes: built.allowed_modes,
      scene: built.scene ?? "Scene_Classroom",
      visibility: "platform",
      style: built.style,
      status: "published",
      created_by: input.userId,
      created_at: now,
      updated_at: now,
    };

    const facts: TutorAccessFacts = {
      origin: "practice",
      scenario: {
        id: syntheticScenario.id,
        exists: true,
        status: "published",
        visibility: "platform",
        courseId: syntheticScenario.course_id,
        companyId,
        allowedModes: syntheticScenario.allowed_modes,
      },
      tenant: {
        member,
        active: company?.status === "active",
        staff,
        fallback,
      },
      enrolledInCourse: null,
      lesson: null,
      assignment: null,
      persona: { exists: true, active: persona.is_active, id: persona.id },
      settings,
      practiceUsedMs,
      companyId,
    };

    const decision = decideTutorAccess(facts);
    if (!decision.ok) return deny(decision.reason);

    return {
      ok: true,
      companyId,
      scenario: syntheticScenario,
      persona,
      allowedModes: decision.allowedModes,
      liveMinutesLeft: decision.liveMinutesLeft,
      lessonId: null,
      assignmentId: null,
      sprint: true,
      sprintContext: {
        kind: "revision_sprint",
        courseId: courseRow?.id ?? input.courseId ?? null,
        courseTitle: courseRow?.title ?? null,
        focusObjective: input.focusObjective ?? null,
        objectives: planned
          ? plannedRegistered
          : seeded.map((o) => ({ id: o.id, code: o.code ?? null, text: o.text })),
        ...(planned
          ? {
              plan: {
                source: "scheduler" as const,
                items: planned.map((o) => ({
                  key: o.objectiveKey,
                  id: o.objectiveId,
                  reason: o.reason,
                  retentionCheckpoint: o.retentionCheckpoint,
                  due: o.due,
                })),
              },
            }
          : {}),
        personaId: persona.id,
        teacherName,
        scenario: {
          title: built.title,
          goal: built.goal,
          beats: built.beats,
          target_items: built.target_items,
        },
      },
    };
  }

  if (!scenarioId && input.lessonId) {
    const { data: latest } = await supabase
      .from("practice_scenarios")
      .select("id")
      .eq("lesson_id", input.lessonId)
      .eq("status", "published")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    scenarioId = latest?.id ?? null;
  }
  if (!scenarioId) return deny("scenario_not_found");

  const { data: scenario } = await supabase.from("practice_scenarios").select("*").eq("id", scenarioId).maybeSingle();
  if (!scenario) return deny("scenario_not_found");

  // 3. Tenant the session runs under.
  //  - lesson: the lesson's course tenant (learners need no membership row; staff may preview).
  //  - practice/assignment with a platform scenario: the learner's profile tenant when active, else any
  //    active membership, else (practice only) the platform tenant, on its settings.
  //  - otherwise: the scenario's own tenant, which the learner must be an active member of.
  const [{ data: profile }, { data: memberships }, { data: platform }] = await Promise.all([
    supabase.from("profiles").select("company_id").eq("id", input.userId).maybeSingle(),
    supabase.from("company_members").select("company_id, role").eq("profile_id", input.userId).eq("status", "active"),
    supabase.from("companies").select("id").eq("id", ZEDAI_TENANT_ID).maybeSingle(),
  ]);
  const platformId = platform?.id ?? null;
  const activeRoles = new Map((memberships ?? []).map((m) => [m.company_id, m.role as string]));

  let companyId: string | null;
  let fallback = false;
  if (input.origin === "lesson") {
    const { data: course } = lesson?.courseId
      ? await supabase.from("courses").select("company_id").eq("id", lesson.courseId).maybeSingle()
      : { data: null };
    companyId = course?.company_id ?? platformId;
  } else if (scenario.visibility === "platform") {
    if (profile?.company_id && activeRoles.has(profile.company_id)) companyId = profile.company_id;
    else if (memberships && memberships.length > 0) companyId = memberships[0].company_id;
    else if (input.origin === "practice") {
      companyId = platformId;
      fallback = true;
    } else companyId = profile?.company_id ?? null;
  } else {
    companyId = scenario.company_id;
  }
  if (!companyId) return deny("not_tenant_member");

  const member = fallback || activeRoles.has(companyId);
  const staff = STAFF_ROLES.includes(activeRoles.get(companyId) ?? "");
  const { data: company } = await supabase.from("companies").select("status").eq("id", companyId).maybeSingle();

  // 4. Enrollment in the course that governs this session.
  const governingCourseId =
    input.origin === "lesson" ? lesson?.courseId ?? null : input.origin === "assignment" ? scenario.course_id : null;
  let enrolledInCourse: boolean | null = null;
  if (governingCourseId) {
    const { data: enrollment } = await supabase
      .from("enrollments")
      .select("id")
      .eq("user_id", input.userId)
      .eq("course_id", governingCourseId)
      .eq("status", "active")
      .maybeSingle();
    enrolledInCourse = !!enrollment;
  }

  // 5. Persona and tenant settings.
  const { data: persona } = scenario.persona_id
    ? await supabase
        .from("ai_personas")
        .select("*")
        .eq("id", scenario.persona_id)
        .maybeSingle()
    : { data: null };

  const { data: settingsRow } = await supabase
    .from("tutor_settings")
    .select("*")
    .eq("company_id", companyId)
    .maybeSingle();
  const settings = resolveSettings(settingsRow);

  // 6. Free-practice usage this calendar month (practice origin only).
  let practiceUsedMs = 0;
  if (input.origin === "practice") {
    const { data: sessions } = await supabase
      .from("tutor_sessions")
      .select("learner_speaking_ms, teacher_speaking_ms")
      .eq("company_id", companyId)
      .eq("user_id", input.userId)
      .eq("origin", "practice")
      .gte("started_at", startOfMonthUtc(new Date()));
    practiceUsedMs = (sessions ?? []).reduce(
      (sum, s) => sum + s.learner_speaking_ms + s.teacher_speaking_ms,
      0,
    );
  }

  const facts: TutorAccessFacts = {
    origin: input.origin,
    scenario: {
      id: scenario.id,
      exists: true,
      status: scenario.status,
      visibility: scenario.visibility,
      courseId: scenario.course_id,
      companyId: scenario.company_id,
      allowedModes: scenario.allowed_modes,
    },
    tenant: {
      member,
      active: company?.status === "active",
      staff,
      fallback,
    },
    enrolledInCourse,
    lesson,
    assignment: assignment
      ? {
          exists: true,
          scenarioId: assignment.scenario_id,
          companyId: assignment.company_id,
          groupId: assignment.group_id,
          learnerInGroup,
          targetedToLearners,
          learnerTargeted,
        }
      : input.assignmentId
        ? { exists: false, scenarioId: "", companyId: "", groupId: null, learnerInGroup: false }
        : null,
    persona: persona ? { exists: true, active: persona.is_active, id: persona.id } : null,
    settings,
    practiceUsedMs,
    companyId,
  };

  const decision = decideTutorAccess(facts);
  if (!decision.ok) return deny(decision.reason);

  return {
    ok: true,
    companyId,
    scenario,
    persona: persona as PersonaRow,
    allowedModes: decision.allowedModes,
    liveMinutesLeft: decision.liveMinutesLeft,
    lessonId: input.lessonId ?? null,
    assignmentId: assignment?.id ?? null,
  };
}

/** Tenant settings with defaults applied when the tenant has no row. */
export function resolveSettings(row: SettingsRow | null): TutorAccessFacts["settings"] {
  return {
    practiceRoomEnabled: row?.practice_room_enabled ?? DEFAULT_TUTOR_SETTINGS.practice_room_enabled,
    freePracticeMinutes: row?.free_practice_minutes_per_month ?? DEFAULT_TUTOR_SETTINGS.free_practice_minutes_per_month,
    allowedModes: (row?.allowed_modes as Mode[] | undefined) ?? DEFAULT_TUTOR_SETTINGS.allowed_modes,
    enabledPersonaIds: row?.enabled_persona_ids ?? DEFAULT_TUTOR_SETTINGS.enabled_persona_ids,
  };
}

/**
 * Registered objectives a revision sprint was asked to target (quiz result CTA, P2-03). Only objectives of
 * the sprint's course in the resolved tenant, and only for learners enrolled in that course (or staff).
 */
async function loadSeededSprintObjectives(
  supabase: ReturnType<typeof createServiceClient>,
  input: { userId: string; companyId: string; courseId: string | null; objectiveIds: string[]; staff: boolean },
): Promise<ObjectiveRef[]> {
  if (!input.courseId || input.objectiveIds.length === 0) return [];
  if (!input.staff) {
    const { data: enrollment } = await supabase
      .from("enrollments")
      .select("id")
      .eq("user_id", input.userId)
      .eq("course_id", input.courseId)
      .eq("status", "active")
      .maybeSingle();
    if (!enrollment) return [];
  }
  return loadObjectiveRefsByIds({
    client: supabase,
    ids: input.objectiveIds.slice(0, 5),
    companyId: input.companyId,
    courseId: input.courseId,
  });
}
