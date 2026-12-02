import "server-only";
import { notFound } from "next/navigation";
import { requireTenantAdminPage } from "@/lib/tenants/admin-guard";
import { getPublicTenant, type PublicTenant } from "@/lib/tenants/public";
import { parseBrandKit, normalizeHex, type BrandKit } from "@/lib/site/brand";
import type { SiteContext } from "@/lib/site/live";
import { listSitePages, fallbackHome, type SitePageRow } from "./pages";
import { loadSiteContext } from "./live-data";

export type SiteAdminData = {
  tenant: PublicTenant;
  brand: BrandKit;
  primaryColor: string;
  pages: SitePageRow[];
  /** Live data for previews, rendered as a signed-out visitor would see it. */
  ctx: SiteContext;
};

/**
 * For /admin/settings/** pages that change the brand or website. Owner, company admin or
 * super admin only (teachers are sent back to the admin hub).
 */
export async function loadSiteAdmin(domain: string): Promise<SiteAdminData> {
  await requireTenantAdminPage(domain, { adminOnly: true, fallbackRedirect: `/academy/${domain}/admin` });
  const tenant = await getPublicTenant(domain);
  if (!tenant) notFound();
  const pages = await listSitePages(tenant.id);
  const navPages = pages.filter((p) => p.slug && p.showInNav).map((p) => ({ slug: p.slug, title: p.title }));
  const ctx = await loadSiteContext(tenant, { signedIn: false, isMember: false, isStaff: false }, navPages);
  return { tenant, brand: parseBrandKit(tenant.brand), primaryColor: normalizeHex(tenant.primary_color), pages, ctx };
}

export type SiteStatus = "live" | "changes" | "unpublished";

export function homeStatus(pages: SitePageRow[]): SiteStatus {
  const home = pages.find((p) => p.slug === "");
  if (!home || !home.published) return "unpublished";
  return JSON.stringify(home.draft) === JSON.stringify(home.published) ? "live" : "changes";
}

/** Draft of the homepage the editor starts from (saved draft, else converted V1 or a starter). */
export function homeDraft(data: SiteAdminData) {
  const home = data.pages.find((p) => p.slug === "");
  return home?.draft && home.draft.content.length > 0 ? home.draft : fallbackHome(data.tenant);
}
