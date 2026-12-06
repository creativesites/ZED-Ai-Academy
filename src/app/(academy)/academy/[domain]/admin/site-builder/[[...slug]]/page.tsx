import { auth } from "@clerk/nextjs/server";
import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { AlertTriangle, ArrowLeft } from "lucide-react";
import { getCurrentTenantAccess } from "@/lib/tenants/access";
import {
  getTenantCompanyBySlug,
  getTenantPages,
  getTenantSite,
  loadSiteLiveContext,
} from "@/lib/site-builder/server";
import { SiteBuilderWorkspace } from "@/components/site-builder/SiteBuilderWorkspace";
import { applySiteTemplate } from "@/actions/site-builder";

export const metadata = {
  title: "Visual Site Builder — Academy Admin",
};

export default async function TenantSiteBuilderPage({
  params,
}: {
  params: Promise<{ domain: string; slug?: string[] }>;
}) {
  const { domain, slug } = await params;
  const targetSlug = slug?.[0] || "home";

  const { userId } = await auth();
  if (!userId) {
    redirect(`/sign-in?redirect_url=/academy/${domain}/admin/site-builder/${targetSlug}`);
  }

  const company = await getTenantCompanyBySlug(domain);
  if (!company) notFound();

  const access = await getCurrentTenantAccess(company.id);
  const isAuthorized =
    access?.isSuperAdmin || access?.tenantRole === "company_admin" || company.admin_id === userId;

  if (!isAuthorized) {
    redirect(`/academy/${company.slug}/admin`);
  }

  let { site, tableMissing } = await getTenantSite(company);

  if (tableMissing) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="max-w-lg w-full bg-white rounded-3xl border border-slate-200 p-8 text-center space-y-4 shadow-sm">
          <div className="h-12 w-12 rounded-2xl bg-amber-100 text-amber-700 mx-auto flex items-center justify-center">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <h1 className="text-xl font-extrabold text-slate-900">Site Builder Database Migration Required</h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            Run <code className="px-1.5 py-0.5 rounded bg-slate-100 font-mono text-xs">supabase/migrations/20261206000000_tenant_site_builder.sql</code> in Supabase to enable the multi-page drag-and-drop Site Builder tables.
          </p>
          <Link
            href={`/academy/${company.slug}/admin/settings/site`}
            className="inline-flex items-center gap-2 h-10 px-5 rounded-xl bg-slate-900 text-white text-xs font-bold"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Branding &amp; Site Settings
          </Link>
        </div>
      </div>
    );
  }

  let pages = await getTenantPages(company.id, false);

  // Auto-initialize default 4-page starter site (Home, Courses, About, Contact) on first visit
  if (pages.length === 0) {
    await applySiteTemplate({
      tenantSlug: company.slug,
      templateId: site.template_id || "atelier",
      keepBrandColor: true,
      activateBuilder: false,
    });
    const refreshed = await getTenantSite(company);
    site = refreshed.site;
    pages = await getTenantPages(company.id, false);
  }

  const activePage = pages.find((p) => p.slug === targetSlug) || pages[0];
  if (!activePage) notFound();

  const liveContext = await loadSiteLiveContext(company, site, true);

  return (
    <SiteBuilderWorkspace
      tenantSlug={company.slug}
      academyName={company.name}
      site={site}
      pages={pages}
      activePage={activePage}
      liveContext={liveContext}
    />
  );
}
