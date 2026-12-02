import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { Testimonial } from "@/types/database";

export type PublicTestimonial = Pick<
  Testimonial,
  "id" | "author_name" | "author_title" | "author_role" | "author_avatar_url" | "rating" | "quote" | "scope" | "company_id"
> & { academyName?: string | null };

const COLUMNS = "id, author_name, author_title, author_role, author_avatar_url, rating, quote, scope, company_id";

/** Main site: approved platform testimonials + academy testimonials a super admin promoted. */
export async function loadPlatformTestimonials(limit = 9): Promise<PublicTestimonial[]> {
  const supabase = createClient();
  const { data } = await supabase
    .from("testimonials")
    .select(COLUMNS)
    .eq("status", "approved")
    .or("scope.eq.platform,promoted_to_platform.eq.true")
    .order("created_at", { ascending: false })
    .limit(limit);
  const rows = (data ?? []) as PublicTestimonial[];
  const companyIds = [...new Set(rows.map((r) => r.company_id).filter(Boolean))] as string[];
  if (companyIds.length) {
    const { data: companies } = await supabase.from("companies").select("id, name").in("id", companyIds);
    const names = new Map((companies ?? []).map((c) => [c.id, c.name]));
    for (const r of rows) r.academyName = r.company_id ? names.get(r.company_id) ?? null : null;
  }
  return rows;
}

/** One academy's approved testimonials. */
export async function loadAcademyTestimonials(companyId: string, limit = 9): Promise<PublicTestimonial[]> {
  const supabase = createClient();
  const { data } = await supabase
    .from("testimonials")
    .select(COLUMNS)
    .eq("status", "approved")
    .eq("scope", "academy")
    .eq("company_id", companyId)
    .order("created_at", { ascending: false })
    .limit(limit);
  return (data ?? []) as PublicTestimonial[];
}

export function averageRating(rows: { rating: number }[]): number | null {
  if (!rows.length) return null;
  return Math.round((rows.reduce((s, r) => s + r.rating, 0) / rows.length) * 10) / 10;
}
