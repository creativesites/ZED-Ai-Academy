import "server-only";
import { canInTenant } from "@/lib/authz/context-server";
import type { PersonRef, T } from "../contract";
import { must, type Db } from "../db";
import { notAllowed } from "../errors";

export async function requireStaff(academyId: string, userId: string) {
  if (!(await canInTenant("tenant.run", academyId, userId))) throw notAllowed("You don't work at this academy.");
}

export type Profile = { id: string; full_name: string | null; email: string | null; avatar_url: string | null };
export const PROFILE = "id, full_name, email, avatar_url";
export const person = (p: Profile): T<typeof PersonRef> => ({
  id: p.id, name: p.full_name?.trim() || p.email?.split("@")[0] || "No name yet", email: p.email, avatarUrl: p.avatar_url,
});

/** The academies and groups someone is in. `open` says whether something set for a group is for them. */
export async function placesOf(db: Db, userId: string) {
  const [members, groups] = await Promise.all([
    must(db.from("company_members").select("company_id, companies!inner(status)").eq("profile_id", userId).eq("status", "active")),
    must(db.from("classroom_group_members").select("group_id").eq("profile_id", userId)),
  ]);
  const mine = new Set((groups ?? []).map((g) => g.group_id as string));
  return {
    ids: (members ?? []).filter((m) => (m.companies as unknown as { status: string }).status !== "suspended").map((m) => m.company_id as string),
    open: (groupId: string | null) => !groupId || mine.has(groupId),
  };
}

/** The students something is for: a group, or everyone. In name order. */
export async function studentsOf(db: Db, academyId: string, groupId: string | null): Promise<Profile[]> {
  const learners = ((await must(db.from("company_members").select(`profiles!inner(${PROFILE})`).eq("company_id", academyId)
    .eq("role", "learner").eq("status", "active").limit(2000))) ?? []).map((m) => m.profiles as unknown as Profile);
  if (!groupId) return byName(learners);
  const inGroup = new Set(((await must(db.from("classroom_group_members").select("profile_id").eq("group_id", groupId))) ?? []).map((m) => m.profile_id as string));
  return byName(learners.filter((p) => inGroup.has(p.id)));
}
const byName = (people: Profile[]) => people.sort((a, b) => person(a).name.localeCompare(person(b).name) || a.id.localeCompare(b.id));

export async function getGroups(db: Db, userId: string, academyId: string) {
  await requireStaff(academyId, userId);
  const rows = await must(db.from("classroom_groups").select("id, name, classroom_group_members(count)").eq("company_id", academyId).order("name"));
  return { groups: (rows ?? []).map((g) => ({ id: g.id as string, name: g.name as string, count: (g.classroom_group_members as unknown as { count: number }[])[0]?.count ?? 0 })) };
}

/** A group must belong to the academy it is used in. */
export async function requireGroup(db: Db, academyId: string, groupId: string | null) {
  if (groupId && !(await must(db.from("classroom_groups").select("id").eq("id", groupId).eq("company_id", academyId).maybeSingle()))) {
    throw notAllowed("That group isn't in this academy.");
  }
}

/** Notifications never stop the thing they are about. */
export async function tellPeople(db: Db, ids: string[], note: { type: string; title: string; body: string; data: Record<string, unknown> }) {
  if (!ids.length) return;
  const { error } = await db.from("notifications").insert(ids.map((user_id) => ({ user_id, ...note })));
  if (error) console.error("[api/v1] could not notify", error.message);
}
