"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@clerk/nextjs/server";
import { createServiceClient } from "@/lib/supabase/server";
import {
  getDefaultContactInfo,
  getDefaultSeo,
  normalizeTenantSite,
  validateCustomPageSlug,
  type PuckPageData,
  type SiteContactInfo,
  type SiteEngine,
  type SiteFooterConfig,
  type SiteHeaderConfig,
  type SiteSeoDefaults,
  type SiteThemeConfig,
} from "@/lib/site-builder/types";
import {
  buildTemplateFooterConfig,
  buildTemplateHeaderConfig,
  getSiteTemplateById,
} from "@/lib/site-builder/templates";
import type { Database, Json } from "@/types/database";

async function authorizeTenantSiteAdmin(tenantSlug: string) {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");

  const supabase = createServiceClient();
  const { data: company } = await supabase
    .from("companies")
    .select("id, name, slug, admin_id, primary_color, logo_url")
    .eq("slug", tenantSlug)
    .maybeSingle();

  if (!company) throw new Error("Academy not found");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", userId)
    .maybeSingle();

  const isSuperAdmin = profile?.role === "super_admin";
  const isOwner = company.admin_id === userId;

  let isCompanyAdmin = false;
  if (!isSuperAdmin && !isOwner) {
    const { data: member } = await supabase
      .from("company_members")
      .select("role")
      .eq("company_id", company.id)
      .eq("profile_id", userId)
      .eq("status", "active")
      .maybeSingle();

    isCompanyAdmin = member?.role === "company_admin";
  }

  if (!isSuperAdmin && !isOwner && !isCompanyAdmin) {
    throw new Error("Only academy admins can manage site and branding settings.");
  }

  return { supabase, company, userId };
}

function revalidateTenantSitePaths(slug: string, pageSlug?: string) {
  revalidatePath(`/academy/${slug}`);
  revalidatePath(`/academy/${slug}/courses`);
  revalidatePath(`/academy/${slug}/about`);
  revalidatePath(`/academy/${slug}/contact`);
  if (pageSlug && !["home", "courses", "about", "contact"].includes(pageSlug)) {
    revalidatePath(`/academy/${slug}/${pageSlug}`);
  }
  revalidatePath(`/academy/${slug}/admin/settings/site`);
  revalidatePath(`/academy/${slug}/admin/site-builder`);
  revalidatePath("/creator/settings");
}

/**
 * Ensures a tenant has a `tenant_sites` row and default starter pages if none exist.
 */
async function ensureSiteScaffolded(
  supabase: ReturnType<typeof createServiceClient>,
  company: { id: string; name: string; slug: string; primary_color: string | null },
  templateId = "atelier",
  engine: SiteEngine = "builder"
) {
  const template = getSiteTemplateById(templateId);
  const { data: existingSite } = await supabase
    .from("tenant_sites")
    .select("*")
    .eq("company_id", company.id)
    .maybeSingle();

  if (!existingSite) {
    const theme: SiteThemeConfig = {
      ...template.theme,
      primaryColor: company.primary_color || template.theme.primaryColor,
    };
    const { error } = await supabase.from("tenant_sites").insert({
      company_id: company.id,
      site_engine: engine,
      template_id: template.id,
      theme: theme as unknown as Json,
      header_config: buildTemplateHeaderConfig(template, company.name) as unknown as Json,
      footer_config: buildTemplateFooterConfig(template, company.name) as unknown as Json,
      contact_info: getDefaultContactInfo(company.name) as unknown as Json,
      seo_defaults: getDefaultSeo(company.name) as unknown as Json,
    });
    if (error) throw new Error(error.message);
  }

  const { count } = await supabase
    .from("tenant_pages")
    .select("*", { count: "exact", head: true })
    .eq("company_id", company.id);

  if (!count || count === 0) {
    const now = new Date().toISOString();
    const blueprints = template.buildPages(company.name);
    const rows = blueprints.map((bp) => ({
      company_id: company.id,
      slug: bp.slug,
      title: bp.title,
      page_type: bp.page_type,
      status: "published" as const,
      draft_data: bp.data as unknown as Json,
      published_data: bp.data as unknown as Json,
      seo_title: `${bp.title} — ${company.name}`,
      seo_description: bp.seo_description,
      show_in_nav: bp.show_in_nav,
      nav_order: bp.nav_order,
      published_at: now,
    }));
    const { error } = await supabase.from("tenant_pages").insert(rows);
    if (error) throw new Error(error.message);
  }
}

export async function updateTenantBrandAndSite(input: {
  tenantSlug: string;
  logoUrl?: string;
  primaryColor?: string;
  siteEngine?: SiteEngine;
  theme?: Partial<SiteThemeConfig>;
  headerConfig?: SiteHeaderConfig;
  footerConfig?: SiteFooterConfig;
  contactInfo?: SiteContactInfo;
  seoDefaults?: SiteSeoDefaults;
}) {
  const { supabase, company } = await authorizeTenantSiteAdmin(input.tenantSlug);

  // 1. Keep companies.logo_url & companies.primary_color synced across the whole app
  const companyUpdates: Database["public"]["Tables"]["companies"]["Update"] = {};
  if (input.logoUrl !== undefined) companyUpdates.logo_url = input.logoUrl;
  if (input.primaryColor) companyUpdates.primary_color = input.primaryColor;
  else if (input.theme?.primaryColor) companyUpdates.primary_color = input.theme.primaryColor;

  if (Object.keys(companyUpdates).length > 0) {
    const { error } = await supabase
      .from("companies")
      .update(companyUpdates)
      .eq("id", company.id);
    if (error) throw new Error(error.message);
  }

  // 2. Upsert tenant_sites
  const { data: existing } = await supabase
    .from("tenant_sites")
    .select("*")
    .eq("company_id", company.id)
    .maybeSingle();

  const current = normalizeTenantSite(existing as any, {
    ...company,
    primary_color: companyUpdates.primary_color ?? company.primary_color,
  });

  const nextTheme: SiteThemeConfig = {
    ...current.theme,
    ...(input.theme || {}),
    ...(input.primaryColor ? { primaryColor: input.primaryColor } : {}),
  };

  const nextEngine: SiteEngine = input.siteEngine ?? current.site_engine;

  const { error: siteError } = await supabase.from("tenant_sites").upsert({
    company_id: company.id,
    site_engine: nextEngine,
    template_id: current.template_id,
    theme: nextTheme as unknown as Json,
    header_config: (input.headerConfig ?? current.header_config) as unknown as Json,
    footer_config: (input.footerConfig ?? current.footer_config) as unknown as Json,
    contact_info: (input.contactInfo ?? current.contact_info) as unknown as Json,
    seo_defaults: (input.seoDefaults ?? current.seo_defaults) as unknown as Json,
  });

  if (siteError) throw new Error(siteError.message);

  // If switching to builder and no pages exist yet, auto-scaffold starter pages
  if (nextEngine === "builder") {
    await ensureSiteScaffolded(supabase, company, current.template_id, "builder");
  }

  revalidateTenantSitePaths(company.slug);
  return { ok: true };
}

export async function toggleTenantSiteEngine(tenantSlug: string, engine: SiteEngine) {
  const { supabase, company } = await authorizeTenantSiteAdmin(tenantSlug);

  if (engine === "builder") {
    await ensureSiteScaffolded(supabase, company, "atelier", "builder");
  }

  const { data: existing } = await supabase
    .from("tenant_sites")
    .select("*")
    .eq("company_id", company.id)
    .maybeSingle();

  const current = normalizeTenantSite(existing as any, company);

  const { error } = await supabase.from("tenant_sites").upsert({
    company_id: company.id,
    site_engine: engine,
    template_id: current.template_id,
    theme: current.theme as unknown as Json,
    header_config: current.header_config as unknown as Json,
    footer_config: current.footer_config as unknown as Json,
    contact_info: current.contact_info as unknown as Json,
    seo_defaults: current.seo_defaults as unknown as Json,
  });

  if (error) throw new Error(error.message);

  revalidateTenantSitePaths(company.slug);
  return { ok: true, engine };
}

export async function applySiteTemplate(input: {
  tenantSlug: string;
  templateId: string;
  keepBrandColor?: boolean;
  activateBuilder?: boolean;
}) {
  const { supabase, company } = await authorizeTenantSiteAdmin(input.tenantSlug);
  const template = getSiteTemplateById(input.templateId);

  const { data: existingSite } = await supabase
    .from("tenant_sites")
    .select("*")
    .eq("company_id", company.id)
    .maybeSingle();

  const current = normalizeTenantSite(existingSite as any, company);

  const nextTheme: SiteThemeConfig = {
    ...template.theme,
    primaryColor:
      input.keepBrandColor && company.primary_color
        ? company.primary_color
        : template.theme.primaryColor,
    logoDarkUrl: current.theme.logoDarkUrl,
    faviconUrl: current.theme.faviconUrl,
  };

  const nextHeader = buildTemplateHeaderConfig(template, company.name);
  const nextFooter = buildTemplateFooterConfig(template, company.name);
  // Preserve existing social links
  nextFooter.socials = current.footer_config.socials || {};

  const { error: siteErr } = await supabase.from("tenant_sites").upsert({
    company_id: company.id,
    site_engine: input.activateBuilder ? "builder" : current.site_engine,
    template_id: template.id,
    theme: nextTheme as unknown as Json,
    header_config: nextHeader as unknown as Json,
    footer_config: nextFooter as unknown as Json,
    contact_info: current.contact_info as unknown as Json,
    seo_defaults: current.seo_defaults as unknown as Json,
  });

  if (siteErr) throw new Error(siteErr.message);

  // Sync primary color to companies if user adopted the template palette
  if (!input.keepBrandColor) {
    await supabase
      .from("companies")
      .update({ primary_color: nextTheme.primaryColor })
      .eq("id", company.id);
  }

  // Upsert the 4 core template pages (home, courses, about, contact)
  const now = new Date().toISOString();
  const blueprints = template.buildPages(company.name);

  for (const bp of blueprints) {
    const { error: pageErr } = await supabase.from("tenant_pages").upsert(
      {
        company_id: company.id,
        slug: bp.slug,
        title: bp.title,
        page_type: bp.page_type,
        status: "published",
        draft_data: bp.data as unknown as Json,
        published_data: bp.data as unknown as Json,
        seo_title: `${bp.title} — ${company.name}`,
        seo_description: bp.seo_description,
        show_in_nav: bp.show_in_nav,
        nav_order: bp.nav_order,
        published_at: now,
      },
      { onConflict: "company_id,slug" }
    );
    if (pageErr) throw new Error(pageErr.message);
  }

  revalidateTenantSitePaths(company.slug);
  return { ok: true, templateId: template.id };
}

export async function saveTenantPageDraft(input: {
  tenantSlug: string;
  pageSlug: string;
  data: PuckPageData;
  title?: string;
  seoTitle?: string;
  seoDescription?: string;
}) {
  const { supabase, company } = await authorizeTenantSiteAdmin(input.tenantSlug);

  const updates: Database["public"]["Tables"]["tenant_pages"]["Update"] = {
    draft_data: input.data as unknown as Json,
  };
  if (input.title !== undefined) updates.title = input.title;
  if (input.seoTitle !== undefined) updates.seo_title = input.seoTitle;
  if (input.seoDescription !== undefined) updates.seo_description = input.seoDescription;

  const { error } = await supabase
    .from("tenant_pages")
    .update(updates)
    .eq("company_id", company.id)
    .eq("slug", input.pageSlug);

  if (error) throw new Error(error.message);

  revalidateTenantSitePaths(company.slug, input.pageSlug);
  return { ok: true };
}

export async function publishTenantPage(input: {
  tenantSlug: string;
  pageSlug: string;
  data: PuckPageData;
  title?: string;
  seoTitle?: string;
  seoDescription?: string;
}) {
  const { supabase, company } = await authorizeTenantSiteAdmin(input.tenantSlug);

  const updates: Database["public"]["Tables"]["tenant_pages"]["Update"] = {
    draft_data: input.data as unknown as Json,
    published_data: input.data as unknown as Json,
    status: "published",
    published_at: new Date().toISOString(),
  };
  if (input.title !== undefined) updates.title = input.title;
  if (input.seoTitle !== undefined) updates.seo_title = input.seoTitle;
  if (input.seoDescription !== undefined) updates.seo_description = input.seoDescription;

  const { error } = await supabase
    .from("tenant_pages")
    .update(updates)
    .eq("company_id", company.id)
    .eq("slug", input.pageSlug);

  if (error) throw new Error(error.message);

  revalidateTenantSitePaths(company.slug, input.pageSlug);
  return { ok: true };
}

export async function createTenantPage(input: {
  tenantSlug: string;
  title: string;
  slug: string;
  showInNav?: boolean;
}) {
  const { supabase, company } = await authorizeTenantSiteAdmin(input.tenantSlug);

  const validation = validateCustomPageSlug(input.slug);
  if (!validation.ok) {
    return { ok: false as const, error: validation.error || "Invalid page slug" };
  }

  const cleanTitle = input.title.trim();
  if (!cleanTitle) {
    return { ok: false as const, error: "Page title is required." };
  }

  // Ensure site row exists first
  await ensureSiteScaffolded(supabase, company, "atelier", "legacy");

  const starterData: PuckPageData = {
    root: { props: { title: `${cleanTitle} — ${company.name}` } },
    content: [
      {
        type: "PageHeader",
        props: {
          id: `header-${validation.slug}`,
          eyebrow: company.name,
          title: cleanTitle,
          description: "Start dragging blocks from the left panel to design this page.",
          alignment: "left",
        },
      },
      {
        type: "RichText",
        props: {
          id: `body-${validation.slug}`,
          heading: "Section Heading",
          body: "Tell your visitors about this topic. You can add course grids, images, FAQs, pricing, testimonials, or contact forms using the visual builder.",
          maxWidth: "md",
        },
      },
    ],
  };

  const { data: created, error } = await supabase
    .from("tenant_pages")
    .insert({
      company_id: company.id,
      slug: validation.slug,
      title: cleanTitle,
      page_type: "custom",
      status: "draft",
      draft_data: starterData as unknown as Json,
      published_data: null,
      seo_title: `${cleanTitle} — ${company.name}`,
      seo_description: `${cleanTitle} at ${company.name}`,
      show_in_nav: input.showInNav ?? true,
      nav_order: 10,
    })
    .select("id, slug, title")
    .single();

  if (error) {
    if (error.code === "23505") {
      return { ok: false as const, error: `A page with URL "/${validation.slug}" already exists.` };
    }
    return { ok: false as const, error: error.message };
  }

  // Optionally add link into header_config if showInNav is true
  if (input.showInNav ?? true) {
    const { data: siteRow } = await supabase
      .from("tenant_sites")
      .select("header_config")
      .eq("company_id", company.id)
      .maybeSingle();

    const hc = (siteRow?.header_config || {}) as unknown as SiteHeaderConfig;
    const links = Array.isArray(hc.links) ? [...hc.links] : [];
    const targetHref = `/${validation.slug}`;
    if (!links.some((l) => l.href === targetHref)) {
      links.push({ id: `nav-${validation.slug}`, label: cleanTitle, href: targetHref });
      await supabase
        .from("tenant_sites")
        .update({ header_config: { ...hc, links } as unknown as Json })
        .eq("company_id", company.id);
    }
  }

  revalidateTenantSitePaths(company.slug, validation.slug);
  return { ok: true as const, page: created };
}

export async function updateTenantPageMeta(input: {
  tenantSlug: string;
  pageId: string;
  title?: string;
  seoTitle?: string;
  seoDescription?: string;
  showInNav?: boolean;
  status?: "draft" | "published";
}) {
  const { supabase, company } = await authorizeTenantSiteAdmin(input.tenantSlug);

  const updates: Database["public"]["Tables"]["tenant_pages"]["Update"] = {};
  if (input.title !== undefined) updates.title = input.title;
  if (input.seoTitle !== undefined) updates.seo_title = input.seoTitle;
  if (input.seoDescription !== undefined) updates.seo_description = input.seoDescription;
  if (input.showInNav !== undefined) updates.show_in_nav = input.showInNav;
  if (input.status !== undefined) {
    updates.status = input.status;
    if (input.status === "published") {
      // If publishing from settings list and published_data is null, promote draft_data
      const { data: existing } = await supabase
        .from("tenant_pages")
        .select("draft_data, published_data")
        .eq("id", input.pageId)
        .eq("company_id", company.id)
        .single();
      if (existing && !existing.published_data) {
        updates.published_data = existing.draft_data;
      }
      updates.published_at = new Date().toISOString();
    }
  }

  const { error } = await supabase
    .from("tenant_pages")
    .update(updates)
    .eq("id", input.pageId)
    .eq("company_id", company.id);

  if (error) throw new Error(error.message);

  revalidateTenantSitePaths(company.slug);
  return { ok: true };
}

export async function deleteTenantPage(tenantSlug: string, pageId: string) {
  const { supabase, company } = await authorizeTenantSiteAdmin(tenantSlug);

  const { data: page } = await supabase
    .from("tenant_pages")
    .select("slug, page_type")
    .eq("id", pageId)
    .eq("company_id", company.id)
    .maybeSingle();

  if (!page) throw new Error("Page not found");
  if (page.slug === "home" || page.page_type === "home") {
    throw new Error("The Home page cannot be deleted.");
  }

  const { error } = await supabase
    .from("tenant_pages")
    .delete()
    .eq("id", pageId)
    .eq("company_id", company.id);

  if (error) throw new Error(error.message);

  revalidateTenantSitePaths(company.slug, page.slug);
  return { ok: true };
}

/**
 * Public action: submits an inquiry from a tenant's public Contact Us page.
 */
export async function submitTenantContactForm(input: {
  tenantSlug: string;
  name: string;
  email: string;
  phone?: string;
  subject?: string;
  message: string;
}) {
  const name = (input.name || "").trim();
  const email = (input.email || "").trim();
  const message = (input.message || "").trim();

  if (!name || name.length < 2 || name.length > 120) {
    return { ok: false as const, error: "Please enter a valid name." };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200) {
    return { ok: false as const, error: "Please enter a valid email address." };
  }
  if (!message || message.length < 5 || message.length > 4000) {
    return { ok: false as const, error: "Please write a message (at least 5 characters)." };
  }

  const supabase = createServiceClient();
  const { data: company } = await supabase
    .from("companies")
    .select("id")
    .eq("slug", input.tenantSlug)
    .maybeSingle();

  if (!company) {
    return { ok: false as const, error: "Academy not found." };
  }

  const { error } = await supabase.from("tenant_contact_submissions").insert({
    company_id: company.id,
    name,
    email,
    phone: input.phone?.trim().slice(0, 40) || null,
    subject: input.subject?.trim().slice(0, 160) || null,
    message,
    status: "new",
  });

  if (error) {
    return { ok: false as const, error: "Could not submit your inquiry right now. Please try again." };
  }

  revalidatePath(`/academy/${input.tenantSlug}/admin/settings/site`);
  return { ok: true as const };
}

export async function updateContactSubmissionStatus(
  tenantSlug: string,
  submissionId: string,
  status: "new" | "read" | "replied" | "archived"
) {
  const { supabase, company } = await authorizeTenantSiteAdmin(tenantSlug);
  const { error } = await supabase
    .from("tenant_contact_submissions")
    .update({ status })
    .eq("id", submissionId)
    .eq("company_id", company.id);

  if (error) throw new Error(error.message);
  revalidatePath(`/academy/${company.slug}/admin/settings/site`);
  return { ok: true };
}
