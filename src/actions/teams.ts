"use server";

import { auth } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";
import { toActionResult } from "@/lib/actions/result";
import { createServiceClient } from "@/lib/supabase/server";
import { ensureTenantMembership } from "@/actions/tenants";
import { generateInviteCode, isValidInviteCode, validateTeamInput } from "@/lib/tenants/teams";
import { enrollProfilesInCourses, getTeamAccess, getTeamByInviteCode } from "@/lib/tenants/teams-server";
import type { TeamMemberRole } from "@/types/database";

/*
 * Company Teams (LAUNCH_PLAN §5.6). All writes use the service client after explicit checks.
 */

async function requireUserId() {
  const { userId } = await auth();
  if (!userId) throw new Error("Please sign in first.");
  return userId;
}

async function requireManager(teamId: string) {
  const userId = await requireUserId();
  const db = createServiceClient();
  const access = await getTeamAccess(teamId, userId, db);
  if (!access) throw new Error("Team not found.");
  if (!access.canManage) throw new Error("Only team managers can do that.");
  return { userId, db, access };
}

function teamPath(slug: string, teamId: string) {
  return `/academy/${slug}/teams/${teamId}`;
}

/** Join the academy as a learner unless the user was removed/suspended there. */
async function joinAcademyIfAllowed(db: ReturnType<typeof createServiceClient>, userId: string, companyId: string) {
  const { data: existing } = await db
    .from("company_members")
    .select("status")
    .eq("company_id", companyId)
    .eq("profile_id", userId)
    .maybeSingle();
  if (existing && existing.status !== "active") {
    throw new Error("Your access to this academy has been paused. Contact the academy owner.");
  }
  await ensureTenantMembership(userId, companyId, "learner");
}

async function createTeamImpl(academySlug: string, input: { name: string; orgName?: string; sizeBand?: string }) {
  const userId = await requireUserId();
  const parsed = validateTeamInput(input);
  if (!parsed.ok) throw new Error(parsed.error);

  const db = createServiceClient();
  const { data: company } = await db.from("companies").select("id, slug, status").eq("slug", academySlug).maybeSingle();
  if (!company || company.status !== "active") throw new Error("Academy not found.");

  await joinAcademyIfAllowed(db, userId, company.id);

  const { data: team, error } = await db
    .from("teams")
    .insert({
      company_id: company.id,
      name: parsed.value.name,
      org_name: parsed.value.orgName,
      size_band: parsed.value.sizeBand,
      created_by: userId,
      invite_code: generateInviteCode(),
    })
    .select("id")
    .single();
  if (error || !team) throw new Error(error?.message ?? "Could not create the team.");

  const { error: memberError } = await db.from("team_members").insert({ team_id: team.id, profile_id: userId, role: "manager" });
  if (memberError) {
    await db.from("teams").delete().eq("id", team.id);
    throw new Error(memberError.message);
  }
  return { teamId: team.id, href: teamPath(company.slug, team.id) };
}

async function joinTeamImpl(academySlug: string, code: string) {
  const userId = await requireUserId();
  if (!isValidInviteCode(code)) throw new Error("This invite link isn't valid.");
  const db = createServiceClient();
  const team = await getTeamByInviteCode(code, db);
  const { data: company } = team
    ? await db.from("companies").select("id, slug, status").eq("id", team.company_id).maybeSingle()
    : { data: null };
  if (!team || !company || company.slug !== academySlug || company.status !== "active") {
    throw new Error("This invite link isn't valid.");
  }

  const { data: existing } = await db
    .from("team_members")
    .select("role")
    .eq("team_id", team.id)
    .eq("profile_id", userId)
    .maybeSingle();
  if (!existing) {
    if (!team.invites_enabled) throw new Error("This team isn't accepting new members right now.");
    if (team.seat_limit) {
      const { count } = await db.from("team_members").select("profile_id", { count: "exact", head: true }).eq("team_id", team.id);
      if ((count ?? 0) >= team.seat_limit) throw new Error("This team is full. Ask your manager for more seats.");
    }
    await joinAcademyIfAllowed(db, userId, company.id);
    const { error } = await db.from("team_members").insert({ team_id: team.id, profile_id: userId, role: "member" });
    if (error && !/duplicate key/i.test(error.message)) throw new Error(error.message);
  }

  const { data: assigned } = await db.from("team_course_assignments").select("course_id").eq("team_id", team.id);
  await enrollProfilesInCourses(db, company.id, [userId], (assigned ?? []).map((a) => a.course_id));
  revalidatePath(teamPath(company.slug, team.id));
  return { href: teamPath(company.slug, team.id) };
}

async function assignCourseImpl(teamId: string, courseId: string, dueDate: string | null) {
  const { userId, db, access } = await requireManager(teamId);
  const { data: course } = await db
    .from("courses")
    .select("id, company_id, status, price_type")
    .eq("id", courseId)
    .maybeSingle();
  if (!course || course.company_id !== access.academy.id || course.status !== "published") {
    throw new Error("Pick a published course from this academy.");
  }
  if (course.price_type !== "free") {
    throw new Error("Paid courses can be assigned once team billing is available. Free courses work now.");
  }
  const due = dueDate && /^\d{4}-\d{2}-\d{2}$/.test(dueDate) ? dueDate : null;

  const { error } = await db
    .from("team_course_assignments")
    .upsert({ team_id: teamId, course_id: courseId, due_date: due, assigned_by: userId }, { onConflict: "team_id,course_id" });
  if (error) throw new Error(error.message);

  const { data: members } = await db.from("team_members").select("profile_id").eq("team_id", teamId);
  await enrollProfilesInCourses(db, access.academy.id, (members ?? []).map((m) => m.profile_id), [courseId]);
  revalidatePath(teamPath(access.academy.slug, teamId));
}

async function unassignCourseImpl(teamId: string, courseId: string) {
  const { db, access } = await requireManager(teamId);
  // Learners keep their enrolment and progress; the course just stops being "assigned".
  const { error } = await db.from("team_course_assignments").delete().eq("team_id", teamId).eq("course_id", courseId);
  if (error) throw new Error(error.message);
  revalidatePath(teamPath(access.academy.slug, teamId));
}

async function managerCount(db: ReturnType<typeof createServiceClient>, teamId: string) {
  const { count } = await db
    .from("team_members")
    .select("profile_id", { count: "exact", head: true })
    .eq("team_id", teamId)
    .eq("role", "manager");
  return count ?? 0;
}

async function setMemberRoleImpl(teamId: string, profileId: string, role: TeamMemberRole) {
  const { db, access } = await requireManager(teamId);
  if (role !== "manager" && role !== "member") throw new Error("Unknown role.");
  const { data: target } = await db.from("team_members").select("role").eq("team_id", teamId).eq("profile_id", profileId).maybeSingle();
  if (!target) throw new Error("Member not found.");
  if (target.role === "manager" && role === "member" && (await managerCount(db, teamId)) <= 1) {
    throw new Error("A team needs at least one manager.");
  }
  const { error } = await db.from("team_members").update({ role }).eq("team_id", teamId).eq("profile_id", profileId);
  if (error) throw new Error(error.message);
  revalidatePath(teamPath(access.academy.slug, teamId));
}

async function removeMemberImpl(teamId: string, profileId: string) {
  const userId = await requireUserId();
  const db = createServiceClient();
  const access = await getTeamAccess(teamId, userId, db);
  if (!access) throw new Error("Team not found.");
  const leavingSelf = profileId === userId;
  if (!leavingSelf && !access.canManage) throw new Error("Only team managers can remove members.");

  const { data: target } = await db.from("team_members").select("role").eq("team_id", teamId).eq("profile_id", profileId).maybeSingle();
  if (!target) throw new Error("Member not found.");
  if (target.role === "manager" && (await managerCount(db, teamId)) <= 1) {
    throw new Error("Make someone else a manager first.");
  }
  // Removing from the team keeps academy membership and enrolments (the learner keeps their progress).
  const { error } = await db.from("team_members").delete().eq("team_id", teamId).eq("profile_id", profileId);
  if (error) throw new Error(error.message);
  revalidatePath(teamPath(access.academy.slug, teamId));
}

async function updateInvitesImpl(teamId: string, opts: { regenerate?: boolean; enabled?: boolean }) {
  const { db, access } = await requireManager(teamId);
  const patch: { invite_code?: string; invites_enabled?: boolean; updated_at: string } = { updated_at: new Date().toISOString() };
  if (opts.regenerate) patch.invite_code = generateInviteCode();
  if (typeof opts.enabled === "boolean") patch.invites_enabled = opts.enabled;
  const { error } = await db.from("teams").update(patch).eq("id", teamId);
  if (error) throw new Error(error.message);
  revalidatePath(teamPath(access.academy.slug, teamId));
}

export async function createTeam(academySlug: string, input: { name: string; orgName?: string; sizeBand?: string }) {
  return toActionResult("createTeam", () => createTeamImpl(academySlug, input));
}
export async function joinTeam(academySlug: string, code: string) {
  return toActionResult("joinTeam", () => joinTeamImpl(academySlug, code));
}
export async function assignTeamCourse(teamId: string, courseId: string, dueDate: string | null) {
  return toActionResult("assignTeamCourse", () => assignCourseImpl(teamId, courseId, dueDate));
}
export async function unassignTeamCourse(teamId: string, courseId: string) {
  return toActionResult("unassignTeamCourse", () => unassignCourseImpl(teamId, courseId));
}
export async function setTeamMemberRole(teamId: string, profileId: string, role: TeamMemberRole) {
  return toActionResult("setTeamMemberRole", () => setMemberRoleImpl(teamId, profileId, role));
}
export async function removeTeamMember(teamId: string, profileId: string) {
  return toActionResult("removeTeamMember", () => removeMemberImpl(teamId, profileId));
}
export async function updateTeamInvites(teamId: string, opts: { regenerate?: boolean; enabled?: boolean }) {
  return toActionResult("updateTeamInvites", () => updateInvitesImpl(teamId, opts));
}
