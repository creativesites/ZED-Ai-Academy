import { auth } from "@clerk/nextjs/server";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import type { CompanyMemberRole, UserRole } from "@/types/database";

export type TenantMembership = {
  company_id: string;
  profile_id: string;
  status: "invited" | "active" | "deactivated";
  role: CompanyMemberRole;
};

export type TenantProfile = {
  role: UserRole;
  company_id: string | null;
};

export async function getCurrentTenantAccess(companyId: string) {
  const { userId } = await auth();
  if (!userId) return null;

  const supabase = createClient();
  const service = createServiceClient();

  const [{ data: profile }, { data: member }, { data: company }] = await Promise.all([
    supabase.from("profiles").select("role, company_id").eq("id", userId).maybeSingle(),
    service
      .from("company_members")
      .select("company_id, profile_id, status, role")
      .eq("company_id", companyId)
      .eq("profile_id", userId)
      .eq("status", "active")
      .maybeSingle(),
    service
      .from("companies")
      .select("admin_id, status")
      .eq("id", companyId)
      .maybeSingle(),
  ]);

  const typedProfile = profile as TenantProfile | null;
  const typedMember = member as TenantMembership | null;
  const isOwner = Boolean(company?.admin_id && company.admin_id === userId);
  const isPlatformSuperAdmin = typedProfile?.role === "super_admin";
  // Keep `isSuperAdmin` strictly for platform super-admins (fixes S4: org:admin is tenant owner, not platform super-admin)
  const isSuperAdmin = isPlatformSuperAdmin;

  // The database (company_members, synced from Clerk by the webhook) is the only source of truth.
  // The active Clerk org/role in the session is NOT trusted: it can be stale after an admin
  // demotes or removes someone, which previously let removed admins keep access.
  const effectiveRole: CompanyMemberRole | null = isOwner
    ? "company_admin"
    : (typedMember?.role ?? null);

  return {
    userId,
    profile: typedProfile,
    membership: typedMember,
    isOwner,
    isSuperAdmin,
    isPlatformSuperAdmin,
    isMember: Boolean(typedMember || isOwner),
    /** Suspended academies refuse every action except a platform super admin's. */
    isSuspended: company?.status === "suspended",
    tenantRole: effectiveRole,
  };
}

function assertNotSuspended(access: { isSuspended: boolean; isSuperAdmin: boolean }) {
  if (access.isSuspended && !access.isSuperAdmin) {
    throw new Error("This academy is currently unavailable. Please contact the academy or CS Learn support.");
  }
}

export async function requireTenantMember(companyId: string) {
  const access = await getCurrentTenantAccess(companyId);
  if (!access || (!access.isSuperAdmin && !access.isMember)) {
    throw new Error("Tenant membership required.");
  }
  assertNotSuspended(access);
  return { ...access, supabase: createClient() };
}

export async function requireTenantAdmin(companyId: string) {
  const access = await getCurrentTenantAccess(companyId);
  const isAdmin =
    access?.isSuperAdmin ||
    access?.isOwner ||
    access?.tenantRole === "company_admin";
  if (!access || !isAdmin) {
    throw new Error("Tenant admin permissions required.");
  }
  assertNotSuspended(access);
  return { ...access, supabase: createClient() };
}

export async function requireTenantTeacher(companyId: string) {
  const access = await getCurrentTenantAccess(companyId);
  const canTeach =
    access?.isSuperAdmin ||
    access?.isOwner ||
    access?.tenantRole === "company_admin" ||
    access?.tenantRole === "teacher" ||
    access?.tenantRole === "instructor";

  if (!access || !canTeach) {
    throw new Error("Teacher permissions required.");
  }
  assertNotSuspended(access);
  return { ...access, supabase: createClient() };
}

export function isTeachingRole(role: CompanyMemberRole | null | undefined) {
  return role === "company_admin" || role === "teacher" || role === "instructor";
}
