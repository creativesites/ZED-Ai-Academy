"use server";

import { auth } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";
import { toActionResult } from "@/lib/actions/result";
import { createServiceClient } from "@/lib/supabase/server";
import {
  academyAuthorRole,
  platformAuthorRole,
  validateTestimonialInput,
} from "@/lib/tenants/testimonials";
import type { TestimonialScope } from "@/types/database";

/*
 * Testimonials are written with the service client after explicit permission checks here
 * (RLS only allows reads and the author's own delete — see migration 20261202000200).
 */

interface SubmitInput {
  scope: TestimonialScope;
  /** Required for scope 'academy'. */
  academySlug?: string | null;
  rating: number;
  quote: string;
  authorTitle?: string | null;
}

async function requireUser() {
  const { userId } = await auth();
  if (!userId) throw new Error("Please sign in first.");
  return userId;
}

async function submitTestimonialImpl(input: SubmitInput) {
  const userId = await requireUser();
  const parsed = validateTestimonialInput(input);
  if (!parsed.ok) throw new Error(parsed.error);

  const db = createServiceClient();
  const { data: profile } = await db
    .from("profiles")
    .select("full_name, avatar_url, role")
    .eq("id", userId)
    .maybeSingle();
  if (!profile) throw new Error("Finish setting up your account first.");

  let companyId: string | null = null;
  let authorRole;
  if (input.scope === "academy") {
    if (!input.academySlug) throw new Error("Choose an academy.");
    const { data: company } = await db
      .from("companies")
      .select("id, admin_id, status")
      .eq("slug", input.academySlug)
      .maybeSingle();
    if (!company || company.status !== "active") throw new Error("Academy not found.");
    const { data: member } = await db
      .from("company_members")
      .select("role")
      .eq("company_id", company.id)
      .eq("profile_id", userId)
      .eq("status", "active")
      .maybeSingle();
    const isOwner = company.admin_id === userId;
    if (!member && !isOwner) throw new Error("Only members of this academy can review it.");
    companyId = company.id;
    authorRole = academyAuthorRole(member?.role, isOwner);
  } else {
    const { count: managedTeams } = await db
      .from("team_members")
      .select("team_id", { count: "exact", head: true })
      .eq("profile_id", userId)
      .eq("role", "manager");
    authorRole = platformAuthorRole(profile.role, (managedTeams ?? 0) > 0);
  }

  const row = {
    author_name: profile.full_name?.trim() || "CS Learn member",
    author_avatar_url: profile.avatar_url ?? null,
    author_role: authorRole,
    author_title: parsed.value.authorTitle,
    rating: parsed.value.rating,
    quote: parsed.value.quote,
    // Any edit goes back to the moderation queue.
    status: "pending" as const,
    promoted_to_platform: false,
    reviewed_by: null,
    reviewed_at: null,
    updated_at: new Date().toISOString(),
  };

  let existing = db
    .from("testimonials")
    .select("id")
    .eq("author_profile_id", userId)
    .eq("scope", input.scope);
  existing = companyId ? existing.eq("company_id", companyId) : existing.is("company_id", null);
  const { data: found } = await existing.maybeSingle();

  const { error } = found
    ? await db.from("testimonials").update(row).eq("id", found.id)
    : await db.from("testimonials").insert({
        ...row,
        scope: input.scope,
        company_id: companyId,
        author_profile_id: userId,
      });
  if (error) throw new Error(error.message);
}

async function loadForModeration(id: string, userId: string) {
  const db = createServiceClient();
  const [{ data: t }, { data: profile }] = await Promise.all([
    db.from("testimonials").select("id, scope, company_id, status").eq("id", id).maybeSingle(),
    db.from("profiles").select("role").eq("id", userId).maybeSingle(),
  ]);
  if (!t) throw new Error("Testimonial not found.");
  const isSuperAdmin = profile?.role === "super_admin";

  let isAcademyOwner = false;
  if (t.scope === "academy" && t.company_id) {
    const [{ data: company }, { data: member }] = await Promise.all([
      db.from("companies").select("admin_id, slug").eq("id", t.company_id).maybeSingle(),
      db
        .from("company_members")
        .select("role")
        .eq("company_id", t.company_id)
        .eq("profile_id", userId)
        .eq("status", "active")
        .maybeSingle(),
    ]);
    isAcademyOwner = company?.admin_id === userId || member?.role === "company_admin";
    return { db, t, isSuperAdmin, isAcademyOwner, academySlug: company?.slug ?? null };
  }
  return { db, t, isSuperAdmin, isAcademyOwner, academySlug: null as string | null };
}

function revalidateTestimonialPages(academySlug: string | null) {
  revalidatePath("/");
  revalidatePath("/superadmin/testimonials");
  if (academySlug) {
    revalidatePath(`/academy/${academySlug}`);
    revalidatePath(`/academy/${academySlug}/admin/testimonials`);
  }
}

async function moderateTestimonialImpl(id: string, decision: "approved" | "rejected") {
  const userId = await requireUser();
  const { db, t, isSuperAdmin, isAcademyOwner, academySlug } = await loadForModeration(id, userId);
  const allowed = t.scope === "platform" ? isSuperAdmin : isSuperAdmin || isAcademyOwner;
  if (!allowed) throw new Error("You can't moderate this testimonial.");

  const { error } = await db
    .from("testimonials")
    .update({
      status: decision,
      // Rejecting (or re-moderating) removes it from the main site too.
      ...(decision === "rejected" ? { promoted_to_platform: false } : {}),
      reviewed_by: userId,
      reviewed_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);
  if (error) throw new Error(error.message);
  revalidateTestimonialPages(academySlug);
}

async function setTestimonialPromotedImpl(id: string, promoted: boolean) {
  const userId = await requireUser();
  const { db, t, isSuperAdmin, academySlug } = await loadForModeration(id, userId);
  if (!isSuperAdmin) throw new Error("Only platform admins can feature testimonials on the main site.");
  if (promoted && (t.scope !== "academy" || t.status !== "approved")) {
    throw new Error("Only approved academy testimonials can be featured on the main site.");
  }
  const { error } = await db
    .from("testimonials")
    .update({ promoted_to_platform: promoted, updated_at: new Date().toISOString() })
    .eq("id", id);
  if (error) throw new Error(error.message);
  revalidateTestimonialPages(academySlug);
}

async function deleteTestimonialImpl(id: string) {
  const userId = await requireUser();
  const { db, t, isSuperAdmin, isAcademyOwner, academySlug } = await loadForModeration(id, userId);
  const { data: own } = await db.from("testimonials").select("author_profile_id").eq("id", id).maybeSingle();
  const allowed =
    own?.author_profile_id === userId ||
    isSuperAdmin ||
    (t.scope === "academy" && isAcademyOwner);
  if (!allowed) throw new Error("You can't delete this testimonial.");
  const { error } = await db.from("testimonials").delete().eq("id", id);
  if (error) throw new Error(error.message);
  revalidateTestimonialPages(academySlug);
}

export async function submitTestimonial(input: SubmitInput) {
  return toActionResult("submitTestimonial", () => submitTestimonialImpl(input));
}
export async function moderateTestimonial(id: string, decision: "approved" | "rejected") {
  return toActionResult("moderateTestimonial", () => moderateTestimonialImpl(id, decision));
}
export async function setTestimonialPromoted(id: string, promoted: boolean) {
  return toActionResult("setTestimonialPromoted", () => setTestimonialPromotedImpl(id, promoted));
}
export async function deleteTestimonial(id: string) {
  return toActionResult("deleteTestimonial", () => deleteTestimonialImpl(id));
}
