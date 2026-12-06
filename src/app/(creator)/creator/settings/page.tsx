import { auth } from "@clerk/nextjs/server";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { Building2 } from "lucide-react";
import { DEFAULT_PRIMARY_COLOR } from "@/lib/brand";
import {
  getTenantContactSubmissions,
  getTenantPages,
  getTenantSite,
} from "@/lib/site-builder/server";
import { BrandingSettingsStudio } from "@/components/creator/branding-studio/BrandingSettingsStudio";

export const metadata = { title: "Branding & Site Settings — Creator Studio" };

export default async function SettingsPage() {
  const { userId, orgId } = await auth();
  if (!userId) redirect("/sign-in");

  if (!orgId) {
    return (
      <div className="container max-w-4xl mx-auto px-4 py-8 sm:py-12">
        <Card className="rounded-2xl sm:rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden bg-brand-soft">
          <CardContent className="p-6 sm:p-12 text-center space-y-4">
            <div className="mx-auto h-16 w-16 bg-white rounded-2xl flex items-center justify-center text-brand-text shadow-sm">
              <Building2 className="h-8 w-8" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-ink">Organization Required</h1>
            <p className="text-sm sm:text-base text-slate-600 max-w-lg mx-auto leading-relaxed">
              To customize your branding and site settings, select or create your Academy Organization first.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const supabase = createClient();
  const { data: company } = await supabase
    .from("companies")
    .select("id, name, slug, logo_url, primary_color, home_template, home_content")
    .eq("id", orgId)
    .single();

  if (!company) {
    return (
      <div className="container max-w-4xl mx-auto py-12 px-4 text-center text-slate-600">
        Organization not found in database.
      </div>
    );
  }

  const [{ site, tableMissing }, pages, inquiries] = await Promise.all([
    getTenantSite(company),
    getTenantPages(company.id, false),
    getTenantContactSubmissions(company.id),
  ]);

  return (
    <div className="min-h-screen bg-surface">
      <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
        <BrandingSettingsStudio
          tenantSlug={company.slug}
          academyName={company.name}
          initialLogoUrl={company.logo_url || ""}
          initialPrimaryColor={company.primary_color || DEFAULT_PRIMARY_COLOR}
          legacyTemplate={company.home_template || "modern"}
          legacyContent={(company.home_content || {}) as Record<string, any>}
          initialSite={site}
          initialPages={pages}
          initialInquiries={inquiries}
          migrationPending={tableMissing}
        />
      </div>
    </div>
  );
}
