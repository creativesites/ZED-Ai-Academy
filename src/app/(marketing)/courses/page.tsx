import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import Layout from "@/components/layout/Layout";
import { createServiceClient } from "@/lib/supabase/server";
import {
  MarketplaceCoursesClient,
  type MarketplaceCourseItem,
} from "@/components/marketing/MarketplaceCoursesClient";

export const metadata: Metadata = {
  title: "Public Courses Directory",
  description:
    "Explore public courses published by independent academies on CS Learn.",
};

export const dynamic = "force-dynamic";

export async function loadPublicMarketplaceCourses(limit = 100): Promise<MarketplaceCourseItem[]> {
  const supabase = createServiceClient();

  // Prefer courses explicitly opted into the public marketplace
  let { data, error } = await supabase
    .from("courses")
    .select(
      "id, title, slug, description, thumbnail_url, category, level, price_type, price_amount, is_public_marketplace, companies!inner(id, name, slug, logo_url, primary_color, status)"
    )
    .eq("status", "published")
    .eq("is_public_marketplace", true)
    .eq("companies.status", "active")
    .order("created_at", { ascending: false })
    .limit(limit);

  // Graceful fallback if the column migration has not been applied yet
  if (error && /is_public_marketplace/i.test(error.message || "")) {
    const fallback = await supabase
      .from("courses")
      .select(
        "id, title, slug, description, thumbnail_url, category, level, price_type, price_amount, companies!inner(id, name, slug, logo_url, primary_color, status)"
      )
      .eq("status", "published")
      .eq("companies.status", "active")
      .order("created_at", { ascending: false })
      .limit(limit);
    data = fallback.data as any;
  }

  return ((data ?? []) as any[])
    .map((row) => {
      const company = Array.isArray(row.companies) ? row.companies[0] : row.companies;
      if (!company?.slug) return null;
      return {
        id: row.id,
        title: row.title,
        slug: row.slug,
        description: row.description,
        thumbnail_url: row.thumbnail_url,
        category: row.category,
        level: row.level,
        price_type: row.price_type,
        price_amount: row.price_amount,
        company: {
          id: company.id,
          name: company.name,
          slug: company.slug,
          logo_url: company.logo_url,
          primary_color: company.primary_color,
        },
      } satisfies MarketplaceCourseItem;
    })
    .filter(Boolean) as MarketplaceCourseItem[];
}

export default async function PublicCoursesPage() {
  const courses = await loadPublicMarketplaceCourses(120);

  return (
    <Layout headerStyle={2} footerStyle={1} breadcrumbTitle="">
      <section className="bg-navy text-white py-10 sm:py-16 lg:py-20 border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col lg:flex-row lg:items-end justify-between gap-5 sm:gap-6">
          <div className="max-w-2xl space-y-2.5 sm:space-y-3">
            <p className="text-[11px] sm:text-xs font-bold uppercase tracking-[0.18em] sm:tracking-[0.2em] text-brand-electric">
              Public Courses Directory
            </p>
            <h1 className="text-2xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-white leading-tight">
              Learn From Independent Academies Across CS Learn
            </h1>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              Every course listed here has been published to the public directory by its academy. Enroll directly on the academy&apos;s own portal.
            </p>
          </div>
          <div className="w-full sm:w-auto shrink-0">
            <Link
              href="/launch-your-academy"
              className="inline-flex w-full sm:w-auto items-center justify-center gap-2 min-h-11 px-5 rounded-lg bg-brand hover:bg-brand-hover text-white text-xs font-bold uppercase tracking-wider transition-colors"
            >
              Launch Your Academy Free
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      <section className="py-8 sm:py-14 lg:py-20 bg-surface min-h-[60vh]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <MarketplaceCoursesClient courses={courses} />
        </div>
      </section>
    </Layout>
  );
}
