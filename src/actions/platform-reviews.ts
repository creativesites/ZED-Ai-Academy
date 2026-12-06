"use server";

import { revalidatePath } from "next/cache";
import { auth, currentUser } from "@clerk/nextjs/server";
import { createServiceClient } from "@/lib/supabase/server";

export async function submitPlatformReview(input: {
  tenantSlug?: string | null;
  rating: number;
  comment: string;
  authorRole?: string;
}) {
  const { userId } = await auth();
  if (!userId) {
    return { ok: false as const, error: "Please sign in to submit a review." };
  }

  const rating = Math.round(Number(input.rating));
  const comment = (input.comment || "").trim();
  const authorRole = (input.authorRole || "").trim().slice(0, 80) || null;

  if (!Number.isFinite(rating) || rating < 1 || rating > 5) {
    return { ok: false as const, error: "Please select a rating between 1 and 5 stars." };
  }
  if (comment.length < 10 || comment.length > 1500) {
    return { ok: false as const, error: "Review must be between 10 and 1,500 characters." };
  }

  const supabase = createServiceClient();

  let companyId: string | null = null;
  let companySlug: string | null = null;

  if (input.tenantSlug) {
    const { data: company } = await supabase
      .from("companies")
      .select("id, slug, admin_id")
      .eq("slug", input.tenantSlug)
      .maybeSingle();

    if (!company) {
      return { ok: false as const, error: "Academy not found." };
    }

    companyId = company.id;
    companySlug = company.slug;

    // Verify user belongs to this academy or has an enrollment (admins/super_admins allowed too)
    const [{ data: profile }, { data: membership }, { data: enrollment }] = await Promise.all([
      supabase.from("profiles").select("role").eq("id", userId).maybeSingle(),
      supabase
        .from("company_members")
        .select("id")
        .eq("company_id", company.id)
        .eq("profile_id", userId)
        .eq("status", "active")
        .maybeSingle(),
      supabase
        .from("enrollments")
        .select("id")
        .eq("company_id", company.id)
        .eq("user_id", userId)
        .limit(1)
        .maybeSingle(),
    ]);

    const isAllowed =
      profile?.role === "super_admin" ||
      company.admin_id === userId ||
      Boolean(membership) ||
      Boolean(enrollment);

    if (!isAllowed) {
      return {
        ok: false as const,
        error: "Join this academy or enroll in a course before leaving a review.",
      };
    }
  }

  const [{ data: profileRow }, clerkUser] = await Promise.all([
    supabase.from("profiles").select("full_name").eq("id", userId).maybeSingle(),
    currentUser().catch(() => null),
  ]);

  const authorName =
    profileRow?.full_name?.trim() ||
    [clerkUser?.firstName, clerkUser?.lastName].filter(Boolean).join(" ").trim() ||
    "CS Learn Member";

  // Check if user already has a review for this target
  let existingQuery = supabase
    .from("platform_reviews")
    .select("id")
    .eq("user_id", userId);

  existingQuery = companyId
    ? existingQuery.eq("company_id", companyId)
    : existingQuery.is("company_id", null);

  const { data: existing } = await existingQuery.maybeSingle();

  let dbError: { message: string } | null = null;
  if (existing?.id) {
    const res = await supabase
      .from("platform_reviews")
      .update({
        author_name: authorName,
        author_role: authorRole,
        rating,
        comment,
        status: "published",
      })
      .eq("id", existing.id);
    dbError = res.error;
  } else {
    const res = await supabase.from("platform_reviews").insert({
      user_id: userId,
      company_id: companyId,
      author_name: authorName,
      author_role: authorRole,
      rating,
      comment,
      status: "published",
    });
    dbError = res.error;
  }

  if (dbError) {
    return { ok: false as const, error: dbError.message };
  }

  revalidatePath("/");
  revalidatePath("/about");
  if (companySlug) {
    revalidatePath(`/academy/${companySlug}`);
    revalidatePath(`/academy/${companySlug}/about`);
  }

  return { ok: true as const };
}

export async function deletePlatformReview(reviewId: string, tenantSlug?: string | null) {
  const { userId } = await auth();
  if (!userId) {
    return { ok: false as const, error: "Unauthorized" };
  }

  const supabase = createServiceClient();
  const [{ data: review }, { data: profile }] = await Promise.all([
    supabase
      .from("platform_reviews")
      .select("id, user_id, company_id")
      .eq("id", reviewId)
      .maybeSingle(),
    supabase.from("profiles").select("role").eq("id", userId).maybeSingle(),
  ]);

  if (!review) return { ok: false as const, error: "Review not found." };

  let isTenantAdmin = false;
  if (review.company_id) {
    const [{ data: comp }, { data: member }] = await Promise.all([
      supabase.from("companies").select("admin_id").eq("id", review.company_id).maybeSingle(),
      supabase
        .from("company_members")
        .select("role")
        .eq("company_id", review.company_id)
        .eq("profile_id", userId)
        .eq("status", "active")
        .maybeSingle(),
    ]);
    isTenantAdmin = comp?.admin_id === userId || member?.role === "company_admin";
  }

  if (review.user_id !== userId && profile?.role !== "super_admin" && !isTenantAdmin) {
    return { ok: false as const, error: "You do not have permission to delete this review." };
  }

  const { error } = await supabase.from("platform_reviews").delete().eq("id", reviewId);
  if (error) return { ok: false as const, error: error.message };

  revalidatePath("/");
  revalidatePath("/about");
  if (tenantSlug) {
    revalidatePath(`/academy/${tenantSlug}`);
    revalidatePath(`/academy/${tenantSlug}/about`);
  }

  return { ok: true as const };
}
