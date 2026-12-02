import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getPublicTenant } from "@/lib/tenants/public";
import { loadPublicSite, siteMetadata } from "@/lib/site/server/public-site";
import { isAllowedPageSlug } from "@/lib/site/pages";
import { SiteRenderer } from "@/components/site/SiteRenderer";
import { DraftPreviewBar } from "@/components/site/DraftPreviewBar";

type Props = {
  params: Promise<{ domain: string; page: string }>;
  searchParams: Promise<{ preview?: string; share?: string }>;
};

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { domain, page } = await params;
  if (!isAllowedPageSlug(page)) return {};
  const { preview, share } = await searchParams;
  const meta = await siteMetadata(domain, page);
  return preview || share ? { ...meta, robots: { index: false, follow: false } } : meta;
}

/** Extra academy pages built in Site Studio (About, Contact). */
export default async function TenantSitePage({ params, searchParams }: Props) {
  const { domain, page } = await params;
  const { preview, share } = await searchParams;
  if (!isAllowedPageSlug(page) || page === "") notFound();

  const tenant = await getPublicTenant(domain);
  if (!tenant || tenant.site_version === 1) notFound();

  const site = await loadPublicSite(domain, page, preview === "1", share);
  if (!site) notFound();

  return (
    <>
      {site.isDraftPreview ? <DraftPreviewBar slug={site.tenant.slug} page={page} shared={site.isSharedPreview} /> : null}
      <SiteRenderer page={site.page} ctx={site.ctx} currentSlug={page} />
    </>
  );
}
