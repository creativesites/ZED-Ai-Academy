import "server-only";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { ZEDAI_TENANT_ID } from "@/lib/tenants/constants";
import type { CourseLevel, PriceType } from "@/types/database";
import { selectMainHomeCourses } from "./main-home-selection";

export interface MainSiteCourse {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  thumbnailUrl: string | null;
  category: string | null;
  level: CourseLevel | null;
  priceType: PriceType;
  priceAmount: number | null;
  companyId: string;
  flaggedAt: string;
  academy: { name: string; slug: string; logoUrl: string | null; primaryColor: string | null; isFlagship: boolean };
  /** Course page inside its academy — sign-up from there joins the right tenant. */
  href: string;
}

/**
 * Every published course a studio flagged "Show on CS Learn home", from active academies.
 * Newest flagged first. Used by `/courses` (all) and the homepage (fair-share subset).
 */
export const loadMainSiteCourses = cache(async (): Promise<MainSiteCourse[]> => {
  const supabase = createClient();
  const { data: courses, error } = await supabase
    .from("courses")
    .select("id, slug, title, description, thumbnail_url, category, level, price_type, price_amount, company_id, main_home_flagged_at, updated_at")
    .eq("status", "published")
    .eq("show_on_main_home", true)
    .not("company_id", "is", null)
    .order("main_home_flagged_at", { ascending: false, nullsFirst: false })
    .limit(500);
  if (error || !courses?.length) return [];

  const companyIds = [...new Set(courses.map((c) => c.company_id as string))];
  const { data: companies } = await supabase
    .from("companies")
    .select("id, name, slug, logo_url, primary_color, status")
    .in("id", companyIds)
    .eq("status", "active");
  const byId = new Map((companies ?? []).map((c) => [c.id, c]));

  const out: MainSiteCourse[] = [];
  for (const c of courses) {
    const company = byId.get(c.company_id as string);
    if (!company) continue; // suspended or missing academy
    out.push({
      id: c.id,
      slug: c.slug,
      title: c.title,
      description: c.description,
      thumbnailUrl: c.thumbnail_url,
      category: c.category,
      level: c.level,
      priceType: c.price_type,
      priceAmount: c.price_amount,
      companyId: company.id,
      flaggedAt: c.main_home_flagged_at ?? c.updated_at,
      academy: {
        name: company.name,
        slug: company.slug,
        logoUrl: company.logo_url,
        primaryColor: company.primary_color,
        isFlagship: company.id === ZEDAI_TENANT_ID,
      },
      href: `/academy/${company.slug}/courses/${c.slug}`,
    });
  }
  return out;
});

/** The fair-share homepage selection (12 slots, flagship ≥2, round-robin across academies). */
export async function loadMainHomeCourses(): Promise<MainSiteCourse[]> {
  const all = await loadMainSiteCourses();
  return selectMainHomeCourses(all, { flagshipCompanyId: ZEDAI_TENANT_ID });
}
