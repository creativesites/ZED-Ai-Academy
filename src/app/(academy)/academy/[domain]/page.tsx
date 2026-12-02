import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getPublicTenant } from "@/lib/tenants/public";
import { loadPublicSite, siteMetadata } from "@/lib/site/server/public-site";
import { SiteRenderer } from "@/components/site/SiteRenderer";
import { DraftPreviewBar } from "@/components/site/DraftPreviewBar";
import { TenantTracker } from "@/components/tenant/TenantTracker";
import { LegacyTenantHome } from "@/components/tenant/LegacyTenantHome";

type Props = {
  params: Promise<{ domain: string }>;
  searchParams: Promise<{ preview?: string; share?: string }>;
};

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { domain } = await params;
  const { preview, share } = await searchParams;
  const meta = await siteMetadata(domain, "");
  return preview || share ? { ...meta, robots: { index: false, follow: false } } : meta;
}

export default async function TenantHomePage({ params, searchParams }: Props) {
  const { domain } = await params;
  const { preview, share } = await searchParams;

  const tenant = await getPublicTenant(domain);
  if (!tenant) notFound();

  // Rollback switch: companies.site_version = 1 renders the V1 template homepage.
  if (tenant.site_version === 1) {
    return <LegacyTenantHome tenant={tenant} domain={domain} />;
  }

  const site = await loadPublicSite(domain, "", preview === "1", share);
  if (!site) notFound();

  return (
    <>
      <TenantTracker domain={domain} />
      {site.isDraftPreview ? <DraftPreviewBar slug={site.tenant.slug} shared={site.isSharedPreview} /> : null}
      <SiteRenderer page={site.page} ctx={site.ctx} currentSlug="" />
    </>
  );
}
