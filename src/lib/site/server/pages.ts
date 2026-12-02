import "server-only";
import { createClient } from "@/lib/supabase/server";
import { parsePageData, type PageData } from "@/lib/site/blocks";
import { parseSeo, type PageSeo } from "@/lib/site/pages";
import { convertV1Home } from "@/lib/site/v1-to-v2";
import { starterPage } from "@/lib/site/starters";
import type { PublicTenant } from "@/lib/tenants/public";

export type SitePageRow = {
  id: string;
  slug: string;
  title: string;
  position: number;
  showInNav: boolean;
  draft: PageData;
  published: PageData | null;
  seo: PageSeo;
  publishedAt: string | null;
  updatedAt: string;
};

type Row = {
  id: string;
  slug: string;
  title: string;
  position: number;
  show_in_nav: boolean;
  draft: unknown;
  published: unknown;
  seo: unknown;
  published_at: string | null;
  updated_at: string;
};

function toPage(r: Row): SitePageRow {
  return {
    id: r.id,
    slug: r.slug,
    title: r.title,
    position: r.position,
    showInNav: r.show_in_nav,
    draft: parsePageData(r.draft),
    published: r.published ? parsePageData(r.published) : null,
    seo: parseSeo(r.seo),
    publishedAt: r.published_at,
    updatedAt: r.updated_at,
  };
}

export async function listSitePages(companyId: string): Promise<SitePageRow[]> {
  const { data } = await createClient()
    .from("academy_pages")
    .select("id, slug, title, position, show_in_nav, draft, published, seo, published_at, updated_at")
    .eq("company_id", companyId)
    .order("position", { ascending: true });
  return ((data ?? []) as Row[]).map(toPage);
}

/** Published pages only, for the public site and its navigation. */
export async function listPublishedPages(companyId: string): Promise<{ slug: string; title: string; showInNav: boolean; data: PageData; seo: PageSeo }[]> {
  const { data } = await createClient()
    .from("academy_pages")
    .select("slug, title, show_in_nav, published, seo, position")
    .eq("company_id", companyId)
    .not("published", "is", null)
    .order("position", { ascending: true });
  return (data ?? []).map((r) => ({
    slug: r.slug,
    title: r.title,
    showInNav: r.show_in_nav,
    data: parsePageData(r.published),
    seo: parseSeo(r.seo),
  }));
}

/**
 * The homepage a visitor sees when the academy has never published a V2 homepage:
 * converted from V1 content when there is any, otherwise the "Solo tutor" starter.
 */
export function fallbackHome(tenant: Pick<PublicTenant, "name" | "home_template" | "home_content">): PageData {
  const content = tenant.home_content;
  const hasV1 = Boolean(content && typeof content === "object" && Object.keys(content as object).length > 0);
  return hasV1 ? convertV1Home(tenant.name, tenant.home_template, content).page : starterPage("solo", tenant.name);
}
