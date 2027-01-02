import "server-only";
import { clerkClient } from "@clerk/nextjs/server";
import type { Me, Membership, NoticeList, T } from "../contract";
import { must, type Db } from "../db";
import { academyRef, iso } from "../shapes";

/** Makes sure the person has a profile. The website does this at sign-up; an app can get here first. */
export async function ensureProfile(db: Db, userId: string) {
  const columns = "id, full_name, email, avatar_url, role";
  const existing = await must(db.from("profiles").select(columns).eq("id", userId).maybeSingle());
  if (existing) return existing;
  const user = await (await clerkClient()).users.getUser(userId);
  const email = user.emailAddresses.find((e) => e.id === user.primaryEmailAddressId)?.emailAddress ?? null;
  await must(db.from("profiles").upsert(
    { id: userId, full_name: [user.firstName, user.lastName].filter(Boolean).join(" ") || null, email, avatar_url: user.imageUrl },
    { onConflict: "id", ignoreDuplicates: true },
  ));
  const made = await must(db.from("profiles").select(columns).eq("id", userId).single());
  if (!made) throw new Error("profile was not saved");
  return made;
}

const ROLE: Record<string, T<typeof Membership>["role"]> = {
  company_admin: "admin", teacher: "teacher", instructor: "teacher", learner: "student",
};
export const memberRole = (role: string, isOwner: boolean) => (isOwner ? "owner" : ROLE[role] ?? "student");

export async function getMe(db: Db, userId: string): Promise<T<typeof Me>> {
  const profile = await ensureProfile(db, userId);
  const [members, owned] = await Promise.all([
    must(db.from("company_members").select("role, company_id").eq("profile_id", userId).eq("status", "active")),
    must(db.from("companies").select("id").eq("admin_id", userId)),
  ]);
  const roles = new Map((members ?? []).map((m) => [m.company_id as string, m.role as string]));
  const mine = new Set((owned ?? []).map((c) => c.id as string));
  const ids = [...new Set([...roles.keys(), ...mine])];
  const companies = ids.length
    ? await must(db.from("companies").select("id, slug, name, logo_url, primary_color, status").in("id", ids).order("name"))
    : [];
  return {
    id: userId, name: profile.full_name, email: profile.email, avatarUrl: profile.avatar_url,
    memberships: (companies ?? []).filter((c) => c.status !== "suspended").map((c) => ({
      academy: academyRef(c), role: memberRole(roles.get(c.id) ?? "learner", mine.has(c.id)),
    })),
  };
}

export async function getNotices(db: Db, userId: string): Promise<T<typeof NoticeList>> {
  const rows = await must(db.from("notifications").select("id, type, title, body, data, read, created_at")
    .eq("user_id", userId).order("created_at", { ascending: false }).limit(50));
  return {
    notices: (rows ?? []).map((n) => ({
      id: n.id, type: n.type, title: n.title, body: n.body, read: n.read, at: iso(n.created_at),
      courseId: typeof n.data?.courseId === "string" ? n.data.courseId : null,
      classKey: typeof n.data?.classKey === "string" ? n.data.classKey : null,
      // The website writes this one.
      homeworkId: typeof n.data?.assignment_id === "string" ? n.data.assignment_id : null,
      roomId: typeof n.data?.channel_id === "string" ? n.data.channel_id : null,
    })),
  };
}

export async function readNotices(db: Db, userId: string) {
  await must(db.from("notifications").update({ read: true }).eq("user_id", userId).eq("read", false));
  return { ok: true };
}

/** Kept for a person to act on: certificates and payment records need judgement, so nothing is deleted by itself. */
export async function askToDeleteAccount(db: Db, userId: string) {
  const me = await getMe(db, userId);
  await must(db.from("account_deletion_requests").upsert(
    { profile_id: userId, company_id: me.memberships[0]?.academy.id ?? null },
    { onConflict: "profile_id", ignoreDuplicates: true },
  ));
  return { ok: true };
}
