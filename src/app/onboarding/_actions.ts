"use server";

import { FLAGSHIP_TENANT_SLUG } from "@/lib/tenants/constants";
import { auth, clerkClient } from "@clerk/nextjs/server";
import { cookies } from "next/headers";
import { createServiceClient } from "@/lib/supabase/server";
import type { CompanyMemberRole, UserRole } from "@/types/database";
import { generateUniqueSlug } from "@/lib/utils";
import { isUsableStaffCode, staffCodeMatches } from "@/lib/tenants/staff-code";

function normalizeSignupRole(rawRole: string | null): UserRole {
  if (rawRole === "company_admin" || rawRole === "tutor") return "company_admin";
  if (rawRole === "teacher") return "teacher";
  return "learner";
}

function membershipRoleForProfileRole(role: UserRole): CompanyMemberRole {
  if (role === "company_admin") return "company_admin";
  if (role === "teacher" || role === "instructor") return "teacher";
  return "learner";
}

export async function completeOnboarding(formData: FormData) {
  const { userId, orgId, sessionClaims } = await auth();

  if (!userId) {
    return { error: "No signed-in user" };
  }

  const fullName = formData.get("fullName") as string;
  const claims = sessionClaims as Record<string, unknown> | null;
  const platform = typeof claims?.source_platform === "string" ? claims.source_platform : "web";

  if (!fullName) {
    return { error: "Full name is required" };
  }

  const client = await clerkClient();
  const supabase = createServiceClient();

  try {
    const rawRole = formData.get("role") as string | null;
    const finalRole = normalizeSignupRole(rawRole);
    
    // Check form data first, then cookies
    const cookieStore = await cookies();
    // Learners always belong to an academy: fall back to the flagship if none was given.
    const tenantSlug =
      (formData.get("tenantSlug") as string) ||
      cookieStore.get("last_visited_tenant")?.value ||
      (finalRole === "learner" && !formData.get("enrollCourse") ? FLAGSHIP_TENANT_SLUG : undefined);
    
    const teacherCode = formData.get("teacherCode") as string;

    if (finalRole === "company_admin" && !orgId) {
      return { error: "Please create your academy before continuing." };
    }

    // Validate a staff (teacher) sign-up BEFORE writing anything, so a wrong or missing code
    // can't leave the user marked as an onboarded teacher.
    if (finalRole === "teacher") {
      if (!tenantSlug) {
        return { error: "Staff accounts must join through their academy's staff link." };
      }
      const { data: staffTenant } = await supabase
        .from("companies")
        .select("teacher_code")
        .eq("slug", tenantSlug)
        .maybeSingle();
      if (!staffTenant) {
        return { error: "Academy not found. Please use your academy's staff link." };
      }
      if (!isUsableStaffCode(staffTenant.teacher_code)) {
        return { error: "This academy hasn't enabled staff sign-up yet. Ask the owner to set a staff access code." };
      }
      if (!staffCodeMatches(staffTenant.teacher_code, teacherCode)) {
        return { error: "Invalid staff access code for this academy." };
      }
    }

    // 1. Update Profiles table FIRST to satisfy FK constraints
    const { error: profileError } = await supabase
      .from("profiles")
      .upsert({
        id: userId,
        full_name: fullName,
        role: finalRole,
        onboarding_completed: true,
        updated_at: new Date().toISOString(),
      }, { onConflict: "id" });
    if (profileError) throw new Error(`Could not save your profile: ${profileError.message}`);

    // Mark onboarding complete in Clerk only after the DB profile exists, so the two can't
    // disagree (Clerk says done, DB says not done → /after-sign-in ↔ /onboarding loop).
    await client.users.updateUser(userId, {
      publicMetadata: {
        onboardingComplete: true,
        role: finalRole,
      },
    });

    let joinedCompanyId: string | null = null;
    let joinedCompanySlug: string | null = null;

    // 2. Handle Company Admin Setup
    if (orgId && finalRole === "company_admin") {
      const org = await client.organizations.getOrganization({ organizationId: orgId });
      joinedCompanyId = org.id;
      joinedCompanySlug = await generateUniqueSlug(supabase, org.name, "companies", org.id);

      const { error: companyError } = await supabase.from("companies").upsert({
        id: org.id,
        name: org.name,
        slug: joinedCompanySlug,
        logo_url: org.imageUrl,
        admin_id: userId,
      }, { onConflict: "id" });
      if (companyError) throw new Error(`Could not create your academy: ${companyError.message}`);

      const { error: memberError } = await supabase.from("company_members").upsert({
        company_id: org.id,
        profile_id: userId,
        status: "active",
        role: "company_admin",
        joined_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }, { onConflict: "company_id, profile_id" });
      if (memberError) throw new Error(`Could not add you to your academy: ${memberError.message}`);
    }

    // 3. Handle Tenant Join (Learner or Teacher)
    if (tenantSlug && finalRole !== "company_admin") {
      const { data: tenant } = await supabase
        .from("companies")
        .select("id, slug, teacher_code")
        .eq("slug", tenantSlug)
        .maybeSingle();

      if (tenant) {
        if (finalRole === "teacher") {
          // Already validated above; re-check defensively.
          if (!staffCodeMatches(tenant.teacher_code, teacherCode)) {
            return { error: "Invalid staff access code for this academy." };
          }
        }

        joinedCompanyId = tenant.id;
        joinedCompanySlug = tenant.slug;

        const { data: existingM } = await supabase
          .from("company_members")
          .select("role, joined_at, status")
          .eq("company_id", tenant.id)
          .eq("profile_id", userId)
          .maybeSingle();

        // A removed/suspended member can't re-admit themselves through onboarding.
        if (existingM && existingM.status && existingM.status !== "active") {
          return { error: "Your access to this academy is inactive. Please ask the academy administrator to re-invite you." };
        }

        const requestedMemberRole = membershipRoleForProfileRole(finalRole);
        const rank: Record<string, number> = { learner: 1, teacher: 2, instructor: 2, company_admin: 3 };
        const effectiveRole =
          existingM?.role && (rank[existingM.role] ?? 0) >= (rank[requestedMemberRole] ?? 0)
            ? existingM.role
            : requestedMemberRole;

        await supabase.from("company_members").upsert({
          company_id: tenant.id,
          profile_id: userId,
          status: "active",
          role: effectiveRole,
          joined_at: existingM?.joined_at ?? new Date().toISOString(),
          updated_at: new Date().toISOString(),
        }, { onConflict: "company_id, profile_id" });
      }
    }

    // 4. Update Profile with company context now that it's established
    if (joinedCompanyId) {
      await supabase
        .from("profiles")
        .update({
          company_id: joinedCompanyId,
        })
        .eq("id", userId);
    }

    // 4. Track Platform
    await supabase
      .from("user_platforms")
      .upsert({
        user_id: userId,
        platform: platform,
        last_seen_at: new Date().toISOString(),
      });

    const enrollCourseSlug = formData.get("enrollCourse") as string;
    let redirectUrl = "/dashboard";

    // 5. Handle Specific Course Auto-Enrollment
    if (enrollCourseSlug) {
      const { data: requestedCourse } = await supabase
        .from("courses")
        .select("id, slug, price_type, company_id")
        .eq("slug", enrollCourseSlug)
        .eq("status", "published")
        .maybeSingle();

      if (requestedCourse) {
        if (requestedCourse.price_type === "free") {
          // Insert only: never re-activate an enrollment an admin revoked.
          const { data: existingEnrollment } = await supabase
            .from("enrollments")
            .select("id")
            .eq("user_id", userId)
            .eq("course_id", requestedCourse.id)
            .maybeSingle();
          if (!existingEnrollment) {
            await supabase.from("enrollments").insert({
              user_id: userId,
              course_id: requestedCourse.id,
              company_id: requestedCourse.company_id,
              status: "active",
              source: "individual_purchase",
            });
          }

          if (requestedCourse.company_id) {
            const { data: existingM } = await supabase
              .from("company_members")
              .select("role")
              .eq("company_id", requestedCourse.company_id)
              .eq("profile_id", userId)
              .maybeSingle();

            if (!existingM) {
              await supabase.from("company_members").insert({
                company_id: requestedCourse.company_id,
                profile_id: userId,
                status: "active",
                role: "learner",
                joined_at: new Date().toISOString(),
                updated_at: new Date().toISOString(),
              });
            }
          }
          redirectUrl = `/courses/${requestedCourse.slug}/learn`;
        } else {
          redirectUrl = `/courses/${requestedCourse.slug}?action=enroll`;
        }
      }
    } else {
      // Fallback: Enroll in Global Onboarding Course if configured
      const { data: setting } = await supabase
        .from("site_settings")
        .select("value")
        .eq("key", "onboarding_course_id")
        .single();

      const globalCourseId = setting?.value as string;
      if (globalCourseId && globalCourseId !== "00000000-0000-0000-0000-000000000000") {
        const { data: globalCourse } = await supabase
          .from("courses")
          .select("id, company_id")
          .eq("id", globalCourseId)
          .maybeSingle();

        if (globalCourse) {
          await supabase.from("enrollments").upsert({
            user_id: userId,
            course_id: globalCourse.id,
            company_id: globalCourse.company_id,
            status: "active",
            source: "manual_admin",
          }, { onConflict: "user_id,course_id" });

          if (globalCourse.company_id) {
            const { data: existingM } = await supabase
              .from("company_members")
              .select("role")
              .eq("company_id", globalCourse.company_id)
              .eq("profile_id", userId)
              .maybeSingle();

            if (!existingM) {
              await supabase.from("company_members").insert({
                company_id: globalCourse.company_id,
                profile_id: userId,
                status: "active",
                role: "learner",
                joined_at: new Date().toISOString(),
                updated_at: new Date().toISOString(),
              });
            }
          }
        }
      }
    }

    // 6. Role-based Redirection
    if (!enrollCourseSlug && joinedCompanySlug) {
      if (finalRole === "company_admin" || finalRole === "teacher") {
        redirectUrl = `/academy/${joinedCompanySlug}/admin`;
      } else {
        redirectUrl = `/academy/${joinedCompanySlug}/classroom`;
      }
    }

    return { success: true, redirectUrl };
  } catch (err: unknown) {
    console.error("Onboarding Error:", err);
    return { error: err instanceof Error ? err.message : "There was an error updating your profile." };
  }
}
