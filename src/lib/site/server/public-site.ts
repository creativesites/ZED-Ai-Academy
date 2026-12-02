import "server-only";
import { cache } from "react";
import { auth } from "@clerk/nextjs/server";
import type { Metadata } from "next";
import { getPublicTenant, type PublicTenant } from "@/lib/tenants/public";
import { getCurrentTenantAccess, isTeachingRole } from "@/lib/tenants/access";
import { createClient } from "@/lib/supabase/server";
import { parsePageData, type PageData } from "@/lib/site/blocks";
import { parseBrandKit } from "@/lib/site/brand";
import { parseSeo, type PageSeo } from "@/lib/site/pages";
import type { SiteContext } from "@/lib/site/live";
import { BRAND, appUrl } from "@/lib/brand";
import { fallbackHome } from "./pages";
import { shareSecret, verifyShareToken } from "@/lib/site/share-token";
import { loadSiteContext } from "./live-data";

export type PublicSite = {
  tenant: PublicTenant;
  page: PageData;
  seo: PageSeo;
  title: string;
  ctx: SiteContext;
  /** True when a staff member (or someone with a valid share link) sees the unpublished draft. */
  isDraftPreview: boolean;
  /** The draft is being viewed through a share link rather than by staff. */
  isSharedPreview: boolean;
};

type PageRow = { slug: string; title: string; show_in_nav: boolean; published: unknown; draft: unknown; seo: unknown };

const loadPages = cache(async (companyId: string): Promise<PageRow[]> => {
  const { data } = await createClient()
    .from("academy_pages")
    .select("slug, title, show_in_nav, published, draft, seo, position")
    .eq("company_id", companyId)
    .order("position", { ascending: true });
  return (data ?? []) as PageRow[];
});

const loadViewer = cache(async (tenant: PublicTenant): Promise<SiteContext["viewer"]> => {
  const { userId } = await auth();
  if (!userId) return { signedIn: false, isMember: false, isStaff: false };
  const access = await getCurrentTenantAccess(tenant.id);
  const isStaff = Boolean(access?.isSuperAdmin || access?.isOwner || isTeachingRole(access?.tenantRole));
  return { signedIn: true, isMember: Boolean(access?.isMember || isStaff), isStaff };
});

/**
 * Loads one page of an academy's public site. Returns null when the academy or page doesn't
 * exist (or isn't published). Staff can pass preview=true to see the saved draft.
 */
export const loadPublicSite = cache(async function loadPublicSite(
  domain: string,
  slug: string,
  preview: boolean,
  shareToken?: string,
): Promise<PublicSite | null> {
  const tenant = await getPublicTenant(domain);
  if (!tenant) return null;

  const [rows, viewer] = await Promise.all([loadPages(tenant.id), loadViewer(tenant)]);
  const isSharedPreview = !viewer.isStaff && verifyShareToken(shareSecret(), shareToken, tenant.id, slug);
  const isDraftPreview = (preview && viewer.isStaff) || isSharedPreview;
  const row = rows.find((r) => r.slug === slug);

  let page: PageData | null = null;
  if (row) {
    if (isDraftPreview) page = parsePageData(row.draft);
    else if (row.published) page = parsePageData(row.published);
  }
  if (!page && slug === "") page = fallbackHome(tenant);
  if (!page) return null;

  const navPages = rows
    .filter((r) => r.slug !== "" && r.show_in_nav && (isDraftPreview || r.published))
    .map((r) => ({ slug: r.slug, title: r.title }));

  const ctx = await loadSiteContext(tenant, viewer, navPages);
  return {
    tenant,
    page,
    seo: parseSeo(row?.seo),
    title: row?.title ?? "Home",
    ctx,
    isDraftPreview,
    isSharedPreview,
  };
});

/** Per-academy metadata: title, description, share image, favicon, canonical URL. */
export async function siteMetadata(domain: string, slug: string): Promise<Metadata> {
  const tenant = await getPublicTenant(domain);
  if (!tenant || tenant.status === "suspended") return { title: "Academy not found", robots: { index: false } };
  const rows = await loadPages(tenant.id);
  const row = rows.find((r) => r.slug === slug);
  const seo = parseSeo(row?.seo);
  const kit = parseBrandKit(tenant.brand);
  const pageName = slug === "" ? "" : row?.title ?? "";
  const title = seo.title || (pageName ? `${pageName} · ${tenant.name}` : kit.tagline ? `${tenant.name} · ${kit.tagline}` : tenant.name);
  const description =
    seo.description || kit.description || kit.tagline || `Courses and live classes from ${tenant.name}, on ${BRAND.name}.`;
  const image = seo.image || tenant.logo_url || undefined;
  const icon = kit.iconUrl || tenant.logo_url || undefined;
  const url = `${appUrl()}/academy/${tenant.slug}${slug ? `/${slug}` : ""}`;
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: url },
    icons: icon ? { icon, apple: icon } : undefined,
    openGraph: {
      title,
      description,
      url,
      siteName: tenant.name,
      type: "website",
      images: image ? [{ url: image }] : undefined,
    },
    twitter: { card: image ? "summary_large_image" : "summary", title, description, images: image ? [image] : undefined },
  };
}
