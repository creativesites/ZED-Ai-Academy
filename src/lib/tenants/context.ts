import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCurrentTenantAccess, isTeachingRole } from "@/lib/tenants/access";
import { DEFAULT_TIMEZONE } from "@/lib/time/weekdays";
import type { CompanyMemberRole } from "@/types/database";

export type SafeCompanyInfo = {
  id: string;
  slug: string;
  name: string;
  logo_url: string | null;
  primary_color: string | null;
  status: "active" | "suspended";
  home_template: string;
  timezone: string;
};

export type TenantRole = "owner" | "company_admin" | "teacher" | "learner" | null;

export type TenantContext = {
  company: SafeCompanyInfo;
  userId: string | null;
  role: TenantRole;
  tenantRole: CompanyMemberRole | null;
  isAdmin: boolean;
  isTeacher: boolean;
  isMember: boolean;
  isPlatformSuperAdmin: boolean;
  basePath: string;
};

export const getTenantContext = cache(async (domain: string): Promise<TenantContext | null> => {
  const supabase = createClient();
  const [{ data: company }, hdrs] = await Promise.all([
    supabase
      .from("companies")
      .select("id, slug, name, logo_url, primary_color, status, home_template")
      .eq("slug", domain)
      .maybeSingle(),
    headers(),
  ]);

  if (!company) return null;

  const tenantHeader = hdrs.get("x-tenant-slug");
  const basePath = tenantHeader === company.slug ? "" : `/academy/${company.slug}`;

  const access = await getCurrentTenantAccess(company.id);

  let role: TenantRole = null;
  if (access?.isOwner) {
    role = "owner";
  } else if (access?.tenantRole === "company_admin") {
    role = "company_admin";
  } else if (access?.tenantRole === "teacher" || access?.tenantRole === "instructor") {
    role = "teacher";
  } else if (access?.isMember) {
    role = "learner";
  }

  const isPlatformSuperAdmin = Boolean(access?.isPlatformSuperAdmin);
  const isAdmin = Boolean(isPlatformSuperAdmin || role === "owner" || role === "company_admin");
  const isTeacher = Boolean(isAdmin || isTeachingRole(access?.tenantRole));
  const isMember = Boolean(isPlatformSuperAdmin || access?.isMember);

  return {
    company: {
      id: company.id,
      slug: company.slug,
      name: company.name,
      logo_url: company.logo_url,
      primary_color: company.primary_color,
      status: company.status,
      home_template: company.home_template,
      timezone: DEFAULT_TIMEZONE,
    },
    userId: access?.userId ?? null,
    role,
    tenantRole: access?.tenantRole ?? null,
    isAdmin,
    isTeacher,
    isMember,
    isPlatformSuperAdmin,
    basePath,
  };
});

export async function requireMember(domain: string): Promise<TenantContext & { userId: string }> {
  const ctx = await getTenantContext(domain);
  if (!ctx) redirect("/dashboard");

  if (!ctx.userId) {
    redirect(`/sign-in?redirect_url=${encodeURIComponent(`/academy/${ctx.company.slug}/classroom`)}`);
  }

  if (!ctx.isMember) {
    redirect(`/academy/${ctx.company.slug}?join=required`);
  }

  return ctx as TenantContext & { userId: string };
}

export async function requireTeacher(domain: string): Promise<TenantContext & { userId: string }> {
  const ctx = await getTenantContext(domain);
  if (!ctx) redirect("/dashboard");

  if (!ctx.userId) {
    redirect(`/sign-in?redirect_url=${encodeURIComponent(`/academy/${ctx.company.slug}/admin`)}`);
  }

  if (!ctx.isTeacher) {
    const dest = ctx.isMember
      ? `/academy/${ctx.company.slug}/classroom?denied=admin`
      : `/academy/${ctx.company.slug}?denied=admin`;
    redirect(dest);
  }

  return ctx as TenantContext & { userId: string };
}

export async function requireAdmin(domain: string): Promise<TenantContext & { userId: string }> {
  const ctx = await getTenantContext(domain);
  if (!ctx) redirect("/dashboard");

  if (!ctx.userId) {
    redirect(`/sign-in?redirect_url=${encodeURIComponent(`/academy/${ctx.company.slug}/admin`)}`);
  }

  if (!ctx.isAdmin) {
    const dest = ctx.isTeacher
      ? `/academy/${ctx.company.slug}/admin?denied=admin`
      : ctx.isMember
      ? `/academy/${ctx.company.slug}/classroom?denied=admin`
      : `/academy/${ctx.company.slug}?denied=admin`;
    redirect(dest);
  }

  return ctx as TenantContext & { userId: string };
}
