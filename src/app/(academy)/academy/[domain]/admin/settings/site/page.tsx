import { auth } from "@clerk/nextjs/server";
import { notFound, redirect } from "next/navigation";
import { getCurrentTenantAccess } from "@/lib/tenants/access";
import { DEFAULT_PRIMARY_COLOR } from "@/lib/brand";
import {
  getTenantCompanyBySlug,
  getTenantContactSubmissions,
  getTenantPages,
  getTenantSite,
} from "@/lib/site-builder/server";
import { BrandingSettingsStudio } from "@/components/creator/branding-studio/BrandingSettingsStudio";

export const metadata = { title: "Branding & Site Settings — Academy Admin" };

export default async function SettingsPage({
  params,
}: {
  params: Promise<{ domain: string }>;
}) {
  const { domain } = await params;
  const { userId } = await auth();
  if (!userId) {
    redirect(`/sign-in?redirect_url=/academy/${domain}/admin/settings/site`);
  }

  const company = await getTenantCompanyBySlug(domain);
  if (!company) notFound();

  const access = await getCurrentTenantAccess(company.id);
  const isAuthorized =
    access?.isSuperAdmin || access?.tenantRole === "company_admin" || company.admin_id === userId;

  if (!isAuthorized) {
    redirect(`/academy/${company.slug}/admin`);
  }

  const [{ site, tableMissing }, pages, inquiries] = await Promise.all([
    getTenantSite(company),
    getTenantPages(company.id, false),
    getTenantContactSubmissions(company.id),
  ]);

  return (
    <div className="min-h-screen bg-surface">
      <div className="px-4 py-6 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <BrandingSettingsStudio
          tenantSlug={company.slug}
          academyName={company.name}
          initialLogoUrl={company.logo_url || ""}
          initialPrimaryColor={company.primary_color || DEFAULT_PRIMARY_COLOR}
          legacyTemplate={company.home_template || "modern"}
          legacyContent={company.home_content || {}}
          initialSite={site}
          initialPages={pages}
          initialInquiries={inquiries}
          migrationPending={tableMissing}
        />
      </div>
    </div>
  );
}
