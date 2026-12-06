import "server-only";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import {
  normalizeTenantSite,
  type SiteLiveContext,
  type TenantContactSubmission,
  type TenantPageRecord,
  type TenantSiteRecord,
  type PuckPageData,
} from "./types";
import { DEFAULT_PRIMARY_COLOR } from "@/lib/brand";
import { getPublicReviews } from "@/lib/reviews/server";

export interface LoadedTenantCompany {
  id: string;
  name: string;
  slug: string;
  logo_url: string | null;
  primary_color: string | null;
  admin_id: string | null;
  home_template: string;
  home_content: Record<string, any>;
  status?: string | null;
}

export async function getTenantCompanyBySlug(slug: string): Promise<LoadedTenantCompany | null> {
  const supabase = createClient();
  const { data } = await supabase
    .from("companies")
    .select("id, name, slug, logo_url, primary_color, admin_id, home_template, home_content, status")
    .eq("slug", slug)
    .maybeSingle();

  if (!data) return null;
  return {
    ...data,
    home_content: (data.home_content || {}) as Record<string, any>,
  };
}

/**
 * Fetches `tenant_sites` row for a company. Gracefully returns normalized legacy
 * defaults if the row does not exist or if the migration has not been applied yet.
 */
export async function getTenantSite(
  company: Pick<LoadedTenantCompany, "id" | "name" | "primary_color">
): Promise<{ site: TenantSiteRecord; existsInDb: boolean; tableMissing: boolean }> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("tenant_sites")
    .select("*")
    .eq("company_id", company.id)
    .maybeSingle();

  if (error) {
    const isMissingTable =
      error.code === "42P01" ||
      error.code === "PGRST205" ||
      /tenant_sites/i.test(error.message || "");
    return {
      site: normalizeTenantSite(null, company),
      existsInDb: false,
      tableMissing: isMissingTable,
    };
  }

  return {
    site: normalizeTenantSite(data as unknown as Partial<TenantSiteRecord> | null, company),
    existsInDb: Boolean(data),
    tableMissing: false,
  };
}

export async function getTenantPages(companyId: string, onlyPublished = false): Promise<TenantPageRecord[]> {
  const supabase = onlyPublished ? createClient() : createServiceClient();
  let query = supabase
    .from("tenant_pages")
    .select("*")
    .eq("company_id", companyId)
    .order("nav_order", { ascending: true })
    .order("created_at", { ascending: true });

  if (onlyPublished) {
    query = query.eq("status", "published");
  }

  const { data, error } = await query;
  if (error || !data) return [];

  return data.map((row) => ({
    ...row,
    draft_data: (row.draft_data || { content: [], root: {} }) as unknown as PuckPageData,
    published_data: (row.published_data || null) as unknown as PuckPageData | null,
  })) as TenantPageRecord[];
}

export async function getTenantPageBySlug(
  companyId: string,
  slug: string,
  options?: { includeDraft?: boolean }
): Promise<TenantPageRecord | null> {
  const supabase = options?.includeDraft ? createServiceClient() : createClient();
  let query = supabase
    .from("tenant_pages")
    .select("*")
    .eq("company_id", companyId)
    .eq("slug", slug);

  if (!options?.includeDraft) {
    query = query.eq("status", "published");
  }

  const { data, error } = await query.maybeSingle();
  if (error || !data) return null;

  return {
    ...data,
    draft_data: (data.draft_data || { content: [], root: {} }) as unknown as PuckPageData,
    published_data: (data.published_data || null) as unknown as PuckPageData | null,
  } as TenantPageRecord;
}

export async function getTenantContactSubmissions(companyId: string): Promise<TenantContactSubmission[]> {
  const supabase = createServiceClient();
  const { data, error } = await supabase
    .from("tenant_contact_submissions")
    .select("*")
    .eq("company_id", companyId)
    .order("created_at", { ascending: false })
    .limit(100);

  if (error || !data) return [];
  return data as TenantContactSubmission[];
}

export async function loadSiteLiveContext(
  company: Pick<LoadedTenantCompany, "id" | "name" | "slug" | "logo_url" | "primary_color">,
  site: TenantSiteRecord,
  isEditorPreview = false
): Promise<SiteLiveContext> {
  const supabase = createClient();

  const [coursesRes, studentCountRes, completionCountRes, reviewsSummary] = await Promise.all([
    supabase
      .from("courses")
      .select("id, title, description, slug, thumbnail_url, price_type, price_amount, category, level")
      .eq("company_id", company.id)
      .eq("status", "published")
      .order("created_at", { ascending: false }),
    supabase
      .from("company_members")
      .select("*", { count: "exact", head: true })
      .eq("company_id", company.id)
      .eq("role", "learner"),
    supabase
      .from("enrollments")
      .select("*", { count: "exact", head: true })
      .eq("company_id", company.id)
      .not("completed_at", "is", null),
    getPublicReviews({ companyId: company.id, limit: 12 }),
  ]);

  const courses = coursesRes.data ?? [];
  const students = studentCountRes.count ?? 0;
  const completions = completionCountRes.count ?? 0;
  const successRate =
    students > 0 && completions > 0
      ? `${Math.min(100, Math.round((completions / students) * 100))}%`
      : "—";

  return {
    tenant: {
      id: company.id,
      name: company.name,
      slug: company.slug,
      logo_url: company.logo_url,
      primary_color: company.primary_color || site.theme.primaryColor || DEFAULT_PRIMARY_COLOR,
    },
    courses,
    stats: {
      students,
      courses: courses.length,
      completions,
      successRate,
    },
    contactInfo: site.contact_info,
    theme: site.theme,
    reviews: {
      items: reviewsSummary.reviews,
      totalCount: reviewsSummary.totalCount,
      averageRating: reviewsSummary.averageRating,
      currentUserId: reviewsSummary.currentUserId,
      currentUserReview: reviewsSummary.currentUserReview,
    },
    isEditorPreview,
  };
}
