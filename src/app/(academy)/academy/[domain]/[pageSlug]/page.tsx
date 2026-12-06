import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { getCurrentTenantAccess } from "@/lib/tenants/access";
import {
  getTenantCompanyBySlug,
  getTenantPageBySlug,
  getTenantSite,
  loadSiteLiveContext,
} from "@/lib/site-builder/server";
import { RESERVED_TENANT_PAGE_SLUGS } from "@/lib/site-builder/types";
import { TenantSiteShell } from "@/components/site-builder/TenantSiteShell";
import { PuckPageRenderer } from "@/components/site-builder/PuckPageRenderer";
import { TenantContactForm } from "@/components/site-builder/TenantContactForm";
import { TenantTracker } from "@/components/tenant/TenantTracker";
import TenantHomeNavBar from "@/components/tenant/TenantHomeNavBar";
import { DEFAULT_PRIMARY_COLOR } from "@/lib/brand";

type PageProps = {
  params: Promise<{ domain: string; pageSlug: string }>;
  searchParams: Promise<{ preview?: string }>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { domain, pageSlug } = await params;
  const company = await getTenantCompanyBySlug(domain);
  if (!company) return { title: "Page Not Found" };

  const page = await getTenantPageBySlug(company.id, pageSlug);
  if (page) {
    return {
      title: page.seo_title || `${page.title} — ${company.name}`,
      description: page.seo_description || undefined,
    };
  }

  if (pageSlug === "about") return { title: `About — ${company.name}` };
  if (pageSlug === "contact") return { title: `Contact — ${company.name}` };
  return { title: company.name };
}

export default async function TenantCustomSitePage({ params, searchParams }: PageProps) {
  const { domain, pageSlug } = await params;
  const { preview } = await searchParams;

  if (RESERVED_TENANT_PAGE_SLUGS.has(pageSlug)) {
    notFound();
  }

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

  const page = await getTenantPageBySlug(company.id, pageSlug, {
    includeDraft: isAdminPreview,
  });

  const renderData = isAdminPreview
    ? page?.draft_data || page?.published_data
    : page?.published_data;

  // Render Site Builder page whenever published (or admin previewing)
  if (page && renderData && (site.site_engine === "builder" || isAdminPreview)) {
    const liveContext = await loadSiteLiveContext(company, site);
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

  // Graceful fallback for /about and /contact even on legacy tenants so these essential site pages always work
  const brandColor = company.primary_color || DEFAULT_PRIMARY_COLOR;
  const isDark = company.home_template === "dark_mode";

  if (pageSlug === "about") {
    const aboutTitle = company.home_content?.about_title || `About ${company.name}`;
    const aboutText =
      company.home_content?.about_text ||
      `${company.name} is dedicated to delivering practical curriculum, live mentorship, and transformative learning experiences.`;

    return (
      <div
        className={isDark ? "min-h-screen bg-[#0a0d16] text-white" : "min-h-screen bg-white text-slate-900"}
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
        <main className="pt-28 pb-20 px-4 sm:px-6 max-w-4xl mx-auto space-y-8">
          <Link
            href={`/academy/${company.slug}`}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-900 dark:text-slate-400"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to {company.name}
          </Link>
          <div className="space-y-4">
            <p className="text-xs font-bold uppercase tracking-[0.2em]" style={{ color: brandColor }}>
              About Us
            </p>
            <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight">{aboutTitle}</h1>
            <p className="text-base sm:text-lg leading-relaxed text-slate-600 dark:text-slate-300 whitespace-pre-line">
              {aboutText}
            </p>
          </div>
          {company.home_content?.about_image && (
            <div className="rounded-3xl overflow-hidden border border-slate-200/80 shadow-md aspect-[16/9]">
              <img
                src={company.home_content.about_image}
                alt={aboutTitle}
                className="w-full h-full object-cover"
              />
            </div>
          )}
          <div className="pt-4 flex flex-wrap gap-3">
            <Link
              href={`/academy/${company.slug}/courses`}
              className="h-12 px-6 rounded-xl text-sm font-bold text-white inline-flex items-center gap-2"
              style={{ backgroundColor: brandColor }}
            >
              Browse All Courses <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href={`/academy/${company.slug}/contact`}
              className="h-12 px-6 rounded-xl border border-slate-300 dark:border-white/20 text-sm font-bold inline-flex items-center gap-2"
            >
              Contact Us
            </Link>
          </div>
        </main>
      </div>
    );
  }

  if (pageSlug === "contact") {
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
        <main className="pt-28 pb-20 px-4 sm:px-6 max-w-7xl mx-auto space-y-8">
          <Link
            href={`/academy/${company.slug}`}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-900 dark:text-slate-400"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to {company.name}
          </Link>
          <TenantContactForm
            tenantSlug={company.slug}
            tenantName={company.name}
            contactInfo={site.contact_info}
            brandColor={brandColor}
            surfaceMode={isDark ? "dark" : "light"}
          />
        </main>
      </div>
    );
  }

  notFound();
}
