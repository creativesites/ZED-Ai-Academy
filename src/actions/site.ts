"use server";

import { revalidatePath } from "next/cache";
import { clerkClient } from "@clerk/nextjs/server";
import { createServiceClient } from "@/lib/supabase/server";
import { getCurrentTenantAccess, requireTenantAdmin } from "@/lib/tenants/access";
import { ACADEMY_SUSPENDED_MESSAGE } from "@/lib/tenants/status";
import { getPublicTenant } from "@/lib/tenants/public";
import { brandKitInputSchema, normalizeHex, type BrandKit } from "@/lib/site/brand";
import { MAX_PAGE_BYTES, parsePageData, type PageData } from "@/lib/site/blocks";
import { isAllowedPageSlug, MAX_VERSIONS, parseSeo, STANDARD_PAGES, type PageSeo } from "@/lib/site/pages";
import { aboutPage, contactPage, starterPage, STARTERS, type StarterId } from "@/lib/site/starters";
import { fallbackHome } from "@/lib/site/server/pages";
import { SHARE_TTL_MS, shareSecret, signShareToken } from "@/lib/site/share-token";
import type { Json } from "@/types/database";

export type ActionResult<T = object> = ({ ok: true } & T) | { ok: false; error: string };

/** Owner, company admin or platform super admin of this academy. Teachers cannot edit the site. */
async function requireSiteAdmin(tenantSlug: string) {
  const tenant = await getPublicTenant(tenantSlug);
  if (!tenant) throw new Error("Academy not found.");
  if (tenant.status === "suspended") {
    const access = await getCurrentTenantAccess(tenant.id);
    if (!access?.isSuperAdmin) throw new Error(ACADEMY_SUSPENDED_MESSAGE);
  }
  const access = await requireTenantAdmin(tenant.id).catch(() => null);
  if (!access) throw new Error("Only academy administrators can change the website and brand.");
  return { tenant, userId: access.userId };
}

function fail(e: unknown): { ok: false; error: string } {
  const message = e instanceof Error ? e.message : "Something went wrong. Please try again.";
  return { ok: false, error: message };
}

function revalidateSite(slug: string) {
  revalidatePath(`/academy/${slug}`, "layout");
}

// ---------- brand kit -----------------------------------------------------------------------

export async function saveBrandKit(
  tenantSlug: string,
  input: { name: string; primaryColor: string; logoUrl: string; brand: BrandKit },
): Promise<ActionResult> {
  try {
    const { tenant } = await requireSiteAdmin(tenantSlug);
    const name = input.name.trim().slice(0, 60);
    if (name.length < 2) return { ok: false, error: "Academy name must be at least 2 characters." };
    if (!/^#[0-9a-fA-F]{6}$/.test(input.primaryColor)) return { ok: false, error: "Pick a brand colour." };
    const logo = input.logoUrl.trim();
    if (logo && !/^https:\/\/[^\s<>"']+$/.test(logo)) return { ok: false, error: "Logo must be an uploaded image." };

    const parsed = brandKitInputSchema.safeParse(input.brand);
    if (!parsed.success) {
      return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the highlighted fields." };
    }

    const supabase = createServiceClient();
    const { error } = await supabase
      .from("companies")
      .update({
        name,
        primary_color: normalizeHex(input.primaryColor),
        logo_url: logo || null,
        brand: parsed.data as unknown as Json,
        updated_at: new Date().toISOString(),
      })
      .eq("id", tenant.id);
    if (error) throw new Error(error.message);

    // Keep the Clerk organization in step, otherwise its next webhook would restore the old name.
    if (name !== tenant.name) {
      try {
        const clerk = await clerkClient();
        await clerk.organizations.updateOrganization(tenant.id, { name });
      } catch (e) {
        console.warn("[saveBrandKit] Clerk org rename failed:", (e as Error).message);
      }
    }

    revalidateSite(tenant.slug);
    revalidatePath("/dashboard");
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

// ---------- pages ---------------------------------------------------------------------------

function checkSize(data: PageData) {
  const bytes = JSON.stringify(data).length;
  if (bytes > MAX_PAGE_BYTES) throw new Error("This page is too large. Remove some sections or shorten long text.");
}

async function getPageRow(companyId: string, pageSlug: string) {
  const { data } = await createServiceClient()
    .from("academy_pages")
    .select("id, slug, title, draft, published, seo")
    .eq("company_id", companyId)
    .eq("slug", pageSlug)
    .maybeSingle();
  return data;
}

/** Autosave target. Creates the page row on first save. */
export async function savePageDraft(
  tenantSlug: string,
  pageSlug: string,
  draft: unknown,
  seo?: unknown,
): Promise<ActionResult<{ savedAt: string }>> {
  try {
    if (!isAllowedPageSlug(pageSlug)) return { ok: false, error: "Unknown page." };
    const { tenant, userId } = await requireSiteAdmin(tenantSlug);
    const data = parsePageData(draft);
    checkSize(data);
    const now = new Date().toISOString();
    const std = STANDARD_PAGES.find((p) => p.slug === pageSlug)!;
    const update: { draft: Json; updated_at: string; updated_by: string; seo?: Json } = {
      draft: data as unknown as Json,
      updated_at: now,
      updated_by: userId,
    };
    if (seo !== undefined) update.seo = parseSeo(seo) as unknown as Json;

    const supabase = createServiceClient();
    const existing = await getPageRow(tenant.id, pageSlug);
    const { error } = existing
      ? await supabase.from("academy_pages").update(update).eq("id", existing.id)
      : await supabase.from("academy_pages").insert({
          company_id: tenant.id,
          slug: pageSlug,
          title: std.title,
          position: std.position,
          draft: data as unknown as Json,
          seo: (seo !== undefined ? parseSeo(seo) : parseSeo({})) as unknown as Json,
          updated_by: userId,
        });
    if (error) throw new Error(error.message);
    return { ok: true, savedAt: now };
  } catch (e) {
    return fail(e);
  }
}

export async function publishPage(
  tenantSlug: string,
  pageSlug: string,
  draft: unknown,
  seo: unknown,
): Promise<ActionResult<{ publishedAt: string }>> {
  try {
    if (!isAllowedPageSlug(pageSlug)) return { ok: false, error: "Unknown page." };
    const { tenant, userId } = await requireSiteAdmin(tenantSlug);
    const data = parsePageData(draft);
    checkSize(data);
    const cleanSeo = parseSeo(seo);
    const now = new Date().toISOString();
    const supabase = createServiceClient();

    // Save the exact draft being published first, so draft and live never disagree.
    const saved = await savePageDraft(tenantSlug, pageSlug, data, cleanSeo);
    if (!saved.ok) return saved;
    const row = await getPageRow(tenant.id, pageSlug);
    if (!row) throw new Error("Could not find the page to publish.");

    const { error } = await supabase
      .from("academy_pages")
      .update({ published: data as unknown as Json, published_at: now, updated_at: now, updated_by: userId })
      .eq("id", row.id);
    if (error) throw new Error(error.message);

    await supabase.from("academy_page_versions").insert({
      page_id: row.id,
      company_id: tenant.id,
      data: data as unknown as Json,
      seo: cleanSeo as unknown as Json,
      published_by: userId,
    });

    // Keep only the latest MAX_VERSIONS.
    const { data: old } = await supabase
      .from("academy_page_versions")
      .select("id")
      .eq("page_id", row.id)
      .order("created_at", { ascending: false })
      .range(MAX_VERSIONS, MAX_VERSIONS + 100);
    if (old && old.length > 0) {
      await supabase.from("academy_page_versions").delete().in("id", old.map((v) => v.id));
    }

    revalidateSite(tenant.slug);
    return { ok: true, publishedAt: now };
  } catch (e) {
    return fail(e);
  }
}

export async function listPageVersions(
  tenantSlug: string,
  pageSlug: string,
): Promise<ActionResult<{ versions: { id: string; createdAt: string; blocks: number }[] }>> {
  try {
    const { tenant } = await requireSiteAdmin(tenantSlug);
    const row = await getPageRow(tenant.id, pageSlug);
    if (!row) return { ok: true, versions: [] };
    const { data, error } = await createServiceClient()
      .from("academy_page_versions")
      .select("id, created_at, data")
      .eq("page_id", row.id)
      .order("created_at", { ascending: false })
      .limit(MAX_VERSIONS);
    if (error) throw new Error(error.message);
    return {
      ok: true,
      versions: (data ?? []).map((v) => ({ id: v.id, createdAt: v.created_at, blocks: parsePageData(v.data).content.length })),
    };
  } catch (e) {
    return fail(e);
  }
}

/** Loads an old version into the editor. It becomes the draft; the owner publishes it when ready. */
export async function restorePageVersion(
  tenantSlug: string,
  versionId: string,
): Promise<ActionResult<{ page: PageData; seo: PageSeo }>> {
  try {
    const { tenant } = await requireSiteAdmin(tenantSlug);
    const { data: v } = await createServiceClient()
      .from("academy_page_versions")
      .select("data, seo, company_id")
      .eq("id", versionId)
      .eq("company_id", tenant.id)
      .maybeSingle();
    if (!v) return { ok: false, error: "That version no longer exists." };
    return { ok: true, page: parsePageData(v.data), seo: parseSeo(v.seo) };
  } catch (e) {
    return fail(e);
  }
}

/** Builds a starting draft for a page: a starter layout, or V1 content for the homepage. */
export async function buildStarterDraft(
  tenantSlug: string,
  pageSlug: string,
  starter: StarterId | "v1",
): Promise<ActionResult<{ page: PageData; brand?: Pick<BrandKit, "font" | "corners"> }>> {
  try {
    const { tenant } = await requireSiteAdmin(tenantSlug);
    if (pageSlug === "about") return { ok: true, page: aboutPage(tenant.name) };
    if (pageSlug === "contact") return { ok: true, page: contactPage() };
    if (starter === "v1") return { ok: true, page: fallbackHome(tenant) };
    const s = STARTERS.find((x) => x.id === starter);
    if (!s) return { ok: false, error: "Unknown starting point." };
    return { ok: true, page: starterPage(s.id, tenant.name), brand: { font: s.font, corners: s.corners } };
  } catch (e) {
    return fail(e);
  }
}

export async function setPageInNav(tenantSlug: string, pageSlug: string, show: boolean): Promise<ActionResult> {
  try {
    const { tenant } = await requireSiteAdmin(tenantSlug);
    if (pageSlug === "") return { ok: false, error: "The homepage is always reachable from your logo." };
    const { error } = await createServiceClient()
      .from("academy_pages")
      .update({ show_in_nav: show })
      .eq("company_id", tenant.id)
      .eq("slug", pageSlug);
    if (error) throw new Error(error.message);
    revalidateSite(tenant.slug);
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

/** A link that shows this page's saved draft to anyone who has it, for 7 days. */
export async function createSharePreviewLink(
  tenantSlug: string,
  pageSlug: string,
): Promise<ActionResult<{ path: string; expiresAt: string }>> {
  try {
    if (!isAllowedPageSlug(pageSlug)) return { ok: false, error: "Unknown page." };
    const { tenant } = await requireSiteAdmin(tenantSlug);
    const token = signShareToken(shareSecret(), tenant.id, pageSlug);
    const path = `/academy/${tenant.slug}${pageSlug ? `/${pageSlug}` : ""}?share=${encodeURIComponent(token)}`;
    return { ok: true, path, expiresAt: new Date(Date.now() + SHARE_TTL_MS).toISOString() };
  } catch (e) {
    return fail(e);
  }
}

/** Removes About or Contact entirely (draft, live page and history). The homepage can't be deleted. */
export async function deleteSitePage(tenantSlug: string, pageSlug: string): Promise<ActionResult> {
  try {
    const { tenant } = await requireSiteAdmin(tenantSlug);
    if (pageSlug === "" || !isAllowedPageSlug(pageSlug)) return { ok: false, error: "This page can't be deleted." };
    const { error } = await createServiceClient()
      .from("academy_pages")
      .delete()
      .eq("company_id", tenant.id)
      .eq("slug", pageSlug);
    if (error) throw new Error(error.message);
    revalidateSite(tenant.slug);
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}
