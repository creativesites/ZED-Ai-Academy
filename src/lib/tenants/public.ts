import "server-only";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";

/**
 * Columns that are safe to read for a public academy page. Never add `teacher_code`
 * (staff join secret) here. `admin_id` and `suspended_reason` are server-only: never
 * pass the row as a whole to a client component, use `toClientTenant`.
 */
const PUBLIC_TENANT_COLUMNS =
  "id, name, slug, logo_url, primary_color, status, suspended_reason, admin_id, home_template, home_content, brand, site_version" as const;

export type PublicTenant = {
  id: string;
  name: string;
  slug: string;
  logo_url: string | null;
  primary_color: string | null;
  status: string | null;
  suspended_reason: string | null;
  admin_id: string | null;
  home_template: string | null;
  home_content: unknown;
  brand: unknown;
  site_version: number | null;
};

/** One query per request, shared by the academy layout and its pages. */
export const getPublicTenant = cache(async (slug: string): Promise<PublicTenant | null> => {
  const supabase = createClient();
  const { data } = await supabase
    .from("companies")
    .select(PUBLIC_TENANT_COLUMNS)
    .eq("slug", slug)
    .maybeSingle();
  return (data as PublicTenant | null) ?? null;
});

/** The only tenant shape client components may receive. */
export type ClientTenant = { name: string; slug: string; logo_url: string | null };

export function toClientTenant(t: Pick<PublicTenant, "name" | "slug" | "logo_url">): ClientTenant {
  return { name: t.name, slug: t.slug, logo_url: t.logo_url };
}
