import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { auth } from "@clerk/nextjs/server";
import { ArrowLeft, BookOpen } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getCurrentTenantAccess } from "@/lib/tenants/access";
import { DEFAULT_PRIMARY_COLOR } from "@/lib/brand";
import TenantHomeNavBar from "@/components/tenant/TenantHomeNavBar";
import { TenantCoursesCatalog } from "@/components/tenant/TenantCoursesCatalog";
import { TenantTracker } from "@/components/tenant/TenantTracker";
import {
  getTenantCompanyBySlug,
  getTenantPageBySlug,
  getTenantSite,
  loadSiteLiveContext,
} from "@/lib/site-builder/server";
import { TenantSiteShell } from "@/components/site-builder/TenantSiteShell";
import { PuckPageRenderer } from "@/components/site-builder/PuckPageRenderer";

type PageProps = {
  params: Promise<{ domain: string }>;
  searchParams: Promise<{ preview?: string }>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { domain } = await params;
  const company = await getTenantCompanyBySlug(domain);
  if (!company) return { title: "Courses" };
  return {
    title: `All Courses — ${company.name}`,
    description: `Explore all courses and programs offered by ${company.name}.`,
  };
}

export default async function TenantAllCoursesPage({ params, searchParams }: PageProps) {
  const { domain } = await params;
  const { preview } = await searchParams;
  const company = await getTenantCompanyBySlug(domain);
  if (!company) notFound();

  const { userId } = await auth();
  const access = userId ? await getCurrentTenantAccess(company.id) : null;
  const isMember = Boolean(access?.isMember || access?.isSuperAdmin || company.admin_id === userId);
  const tenantRole = access?.isSuperAdmin
    ? "super_admin"
    : company.admin_id === userId
    ? "company_admin"
    : access?.tenantRole || null;
  const isTenantAdmin = Boolean(
    access?.isSuperAdmin || company.admin_id === userId || access?.tenantRole === "company_admin"
  );
  const isAdminPreview = preview === "1" && isTenantAdmin;

  const { site } = await getTenantSite(company);

  // If the new Site Builder is enabled (or admin previewing), render inside the Site Shell
  if (site.site_engine === "builder" || isAdminPreview) {
    const coursesPage = await getTenantPageBySlug(company.id, "courses", {
      includeDraft: isAdminPreview,
    });
    const renderData = isAdminPreview
      ? coursesPage?.draft_data || coursesPage?.published_data
      : coursesPage?.published_data;
    const liveContext = await loadSiteLiveContext(company, site);

    if (renderData) {
      return (
        <TenantSiteShell
          tenant={company}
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

    // Builder is active, fallback cleanly to Site Shell + Live Catalog
    return (
      <TenantSiteShell
        tenant={company}
        site={site}
        userId={userId}
        role={tenantRole}
        isMember={isMember}
      >
        <TenantTracker domain={domain} />
        <section className="py-14 sm:py-20 px-4 sm:px-6 max-w-7xl mx-auto space-y-10">
          <div className="space-y-3 max-w-2xl">
            <p
              className="text-xs font-bold uppercase tracking-[0.2em]"
              style={{ color: site.theme.primaryColor }}
            >
              Course Catalog
            </p>
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight">
              All Courses at {company.name}
            </h1>
            <p className="text-base opacity-75">
              Browse practical courses, live workshops, and verified certification tracks.
            </p>
          </div>
          <TenantCoursesCatalog
            tenantSlug={company.slug}
            tenantName={company.name}
            courses={liveContext.courses}
            brandColor={site.theme.primaryColor}
            surfaceMode={site.theme.surfaceMode}
          />
        </section>
      </TenantSiteShell>
    );
  }

  // Legacy engine: render branded All Courses catalog with TenantHomeNavBar
  const supabase = createClient();
  const { data: courses } = await supabase
    .from("courses")
    .select("id, title, description, slug, thumbnail_url, price_type, price_amount, category, level")
    .eq("company_id", company.id)
    .eq("status", "published")
    .order("created_at", { ascending: false });

  const brandColor = company.primary_color || DEFAULT_PRIMARY_COLOR;
  const isDark = company.home_template === "dark_mode";

  return (
    <div
      className={isDark ? "min-h-screen bg-[#0a0d16] text-white" : "min-h-screen bg-slate-50 text-slate-900"}
      style={{ "--primary-color": brandColor } as React.CSSProperties}
    >
      <TenantTracker domain={domain} />
      <TenantHomeNavBar
        tenant={company}
        template={company.home_template || "modern"}
        userId={userId || ""}
        role={tenantRole || ""}
        isMember={isMember}
      />

      <main className="pt-24 pb-20 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200/70 dark:border-white/10 pb-8">
            <div className="space-y-3">
              <Link
                href={`/academy/${company.slug}`}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white transition-colors"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to {company.name}
              </Link>
              <div className="flex items-center gap-2.5">
                <span
                  className="h-9 w-9 rounded-xl flex items-center justify-center text-white shrink-0"
                  style={{ backgroundColor: brandColor }}
                >
                  <BookOpen className="h-4 w-4" />
                </span>
                <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
                  All Courses
                </h1>
              </div>
              <p className="text-sm sm:text-base text-slate-500 dark:text-slate-400 max-w-2xl">
                Explore every published course at {company.name}. Filter by category, level, or pricing to find your next program.
              </p>
            </div>
            <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
              {(courses || []).length} {(courses || []).length === 1 ? "Course" : "Courses"} Available
            </div>
          </div>

          <TenantCoursesCatalog
            tenantSlug={company.slug}
            tenantName={company.name}
            courses={courses || []}
            brandColor={brandColor}
            surfaceMode={isDark ? "dark" : "light"}
          />
        </div>
      </main>

      <footer className="py-12 border-t border-slate-200/60 dark:border-white/10 text-center">
        <p className="text-slate-400 text-[11px] font-bold uppercase tracking-[0.3em]">
          &copy; {new Date().getFullYear()} {company.name} &bull; Powered by CS Learn
        </p>
      </footer>
    </div>
  );
}
