import { loadSiteAdmin } from "@/lib/site/server/admin";
import { SettingsShell } from "@/components/tenant/settings/SettingsUI";
import { BrandKitForm } from "@/components/tenant/settings/BrandKitForm";

export const metadata = { title: "Academy profile" };

export default async function AcademyProfilePage({ params }: { params: Promise<{ domain: string }> }) {
  const { domain } = await params;
  const data = await loadSiteAdmin(domain);
  const { tenant } = data;
  return (
    <SettingsShell
      backHref={`/academy/${tenant.slug}/admin/settings`}
      title="Academy profile"
      description="How you describe your academy and how students can reach you."
    >
      <BrandKitForm
        section="profile"
        tenantSlug={tenant.slug}
        initial={{ name: tenant.name, primaryColor: data.primaryColor, logoUrl: tenant.logo_url ?? "", brand: data.brand }}
        ctx={data.ctx}
      />
    </SettingsShell>
  );
}
