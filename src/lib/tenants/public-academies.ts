import "server-only";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { ZEDAI_TENANT_ID } from "@/lib/tenants/constants";

export interface PublicAcademy {
  id: string;
  name: string;
  slug: string;
  logoUrl: string | null;
  primaryColor: string | null;
  publishedCourses: number;
  isFlagship: boolean;
}

/** Active academies, flagship first, then by number of published courses, then oldest. */
export const loadPublicAcademies = cache(async (): Promise<PublicAcademy[]> => {
  const supabase = createClient();
  const { data: companies } = await supabase
    .from("companies")
    .select("id, name, slug, logo_url, primary_color, created_at")
    .eq("status", "active")
    .order("created_at", { ascending: true });
  if (!companies?.length) return [];

  const { data: courseRows } = await supabase
    .from("courses")
    .select("company_id")
    .eq("status", "published")
    .in("company_id", companies.map((c) => c.id));
  const counts = new Map<string, number>();
  for (const r of courseRows ?? []) {
    if (r.company_id) counts.set(r.company_id, (counts.get(r.company_id) ?? 0) + 1);
  }

  return companies
    .map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      logoUrl: c.logo_url,
      primaryColor: c.primary_color,
      publishedCourses: counts.get(c.id) ?? 0,
      isFlagship: c.id === ZEDAI_TENANT_ID,
    }))
    .sort((a, b) =>
      a.isFlagship !== b.isFlagship ? (a.isFlagship ? -1 : 1) : b.publishedCourses - a.publishedCourses
    );
});
