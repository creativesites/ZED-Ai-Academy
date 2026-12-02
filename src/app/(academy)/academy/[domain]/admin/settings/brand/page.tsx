import { loadSiteAdmin, homeDraft } from "@/lib/site/server/admin";
import { SettingsShell } from "@/components/tenant/settings/SettingsUI";
import { BrandKitForm } from "@/components/tenant/settings/BrandKitForm";

export const metadata = { title: "Brand kit" };

export default async function BrandKitPage({ params }: { params: Promise<{ domain: string }> }) {
  const { domain } = await params;
  const data = await loadSiteAdmin(domain);
  const { tenant } = data;
  const home = data.pages.find((p) => p.slug === "");
  return (
    <SettingsShell
      wide
      backHref={`/academy/${tenant.slug}/admin/settings`}
      title="Brand kit"
      description="Your logo, colour and style. Used on your website, student portal and certificates."
    >
      <BrandKitForm
        section="brand"
        tenantSlug={tenant.slug}
        initial={{ name: tenant.name, primaryColor: data.primaryColor, logoUrl: tenant.logo_url ?? "", brand: data.brand }}
        previewPage={home?.published ?? homeDraft(data)}
        ctx={data.ctx}
      />
    </SettingsShell>
  );
}
