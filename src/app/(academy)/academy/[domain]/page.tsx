import "../../../../../public/assets/css/style.css";
import { createClient } from "@/lib/supabase/server";
import { auth } from "@clerk/nextjs/server";
import { notFound } from "next/navigation";
import { cn } from "@/lib/utils";
import { TemplateRenderer } from "@/lib/templates/home-templates";
import { TenantTracker } from "@/components/tenant/TenantTracker";
import type { CSSProperties } from "react";
import { getCurrentTenantAccess } from "@/lib/tenants/access";
import TenantHomeNavBar from "@/components/tenant/TenantHomeNavBar";
import { DEFAULT_PRIMARY_COLOR } from "@/lib/brand";
import {
  getTenantPageBySlug,
  getTenantSite,
  loadSiteLiveContext,
} from "@/lib/site-builder/server";
import { TenantSiteShell } from "@/components/site-builder/TenantSiteShell";
import { PuckPageRenderer } from "@/components/site-builder/PuckPageRenderer";

type TenantHomeContent = {
  hero_image?: string;
  hero_title?: string;
  hero_subtitle?: string;
  about_title?: string;
  about_text?: string;
  about_image?: string;
  cta_title?: string;
  cta_button?: string;
};

export default async function TenantHomePage({
  params,
  searchParams,
}: {
  params: Promise<{ domain: string }>;
  searchParams: Promise<{ preview?: string }>;
}) {
  const { domain } = await params;
  const { preview } = await searchParams;
  const supabase = createClient();
  const { userId } = await auth();

  const { data: tenant } = await supabase
    .from("companies")
    .select("*")
    .eq("slug", domain)
    .single();
  if (!tenant) notFound();

  // Check tenant-scoped membership & access
  const access = userId ? await getCurrentTenantAccess(tenant.id) : null;
  const isMember = Boolean(access?.isMember || access?.isSuperAdmin || tenant.admin_id === userId);
  const tenantRole = access?.isSuperAdmin
    ? "super_admin"
    : tenant.admin_id === userId
    ? "company_admin"
    : access?.tenantRole || null;
  const isTenantAdmin = Boolean(
    access?.isSuperAdmin || tenant.admin_id === userId || access?.tenantRole === "company_admin"
  );

  // Side-by-side Site Builder engine check (keeps legacy homepages untouched unless switched or previewed by admin)
  const { site } = await getTenantSite(tenant);
  const isAdminPreview = preview === "1" && isTenantAdmin;

  if (site.site_engine === "builder" || isAdminPreview) {
    const homePage = await getTenantPageBySlug(tenant.id, "home", {
      includeDraft: isAdminPreview,
    });
    const renderData = isAdminPreview
      ? homePage?.draft_data || homePage?.published_data
      : homePage?.published_data;

    if (renderData) {
      const liveContext = await loadSiteLiveContext(tenant, site);
      return (
        <TenantSiteShell
          tenant={tenant}
          site={site}
          userId={userId}
          role={tenantRole}
          isMember={isMember}
        >
          <TenantTracker domain={domain} />
          {isAdminPreview && (
            <div className="bg-amber-500 text-slate-950 text-xs font-bold text-center py-1.5 px-4">
              Draft Preview Mode — Only visible to academy admins
            </div>
          )}
          <PuckPageRenderer data={renderData} liveContext={liveContext} />
        </TenantSiteShell>
      );
    }
  }

  // Legacy Homepage Engine (Preserved intact)
  const { data: adminProfile } = tenant.admin_id
    ? await supabase
        .from("profiles")
        .select("full_name, avatar_url, bio, role")
        .eq("id", tenant.admin_id)
        .maybeSingle()
    : { data: null };

  const { data: courses } = await supabase
    .from("courses")
    .select("id, title, description, slug, thumbnail_url, price_type, price_amount")
    .eq("company_id", tenant.id)
    .eq("status", "published");

  const brandColor = tenant.primary_color || DEFAULT_PRIMARY_COLOR;
  const content = (tenant.home_content || {}) as TenantHomeContent;
  const template = tenant.home_template || "modern";

  const { count: studentCount } = await supabase
    .from("company_members")
    .select("*", { count: "exact", head: true })
    .eq("company_id", tenant.id)
    .eq("role", "learner");

  const { count: completionCount } = await supabase
    .from("enrollments")
    .select("*", { count: "exact", head: true })
    .eq("company_id", tenant.id)
    .not("completed_at", "is", null);

  const stats = {
    students:
      (studentCount || 0) > 100
        ? `${(studentCount || 0).toLocaleString()}+`
        : (studentCount || 0).toString(),
    rating: "4.9/5",
    success: studentCount
      ? `${Math.round(((completionCount || 0) / (studentCount || 1)) * 100)}%`
      : "95%",
  };

  return (
    <div
      className={cn(
        "min-h-screen transition-colors duration-1000",
        template === "dark_mode" ? "bg-[#0a0a0c] text-white" : "bg-white text-slate-900"
      )}
      style={{ "--primary-color": brandColor } as CSSProperties}
    >
      <TenantHomeNavBar
        tenant={tenant}
        template={template}
        userId={userId || ""}
        role={tenantRole || ""}
        isMember={isMember}
      />

      <main>
        <TenantTracker domain={domain} />
        <TemplateRenderer
          tenant={tenant}
          courses={courses || []}
          membership={isMember ? { role: tenantRole } : null}
          content={content}
          brandColor={brandColor}
          template={template}
          adminProfile={adminProfile}
          stats={stats}
        />
      </main>

      <footer className="py-20 border-t border-slate-100 text-center">
        <p className="text-slate-400 text-[10px] font-black uppercase tracking-[0.5em]">
          &copy; {new Date().getFullYear()} {tenant.name} &bull; Powered by CS Learn
        </p>
      </footer>
    </div>
  );
}
