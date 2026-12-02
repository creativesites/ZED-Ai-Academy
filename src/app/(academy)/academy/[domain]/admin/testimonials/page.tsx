import { notFound } from "next/navigation";
import Link from "next/link";
import { MessageSquareQuote } from "lucide-react";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import { requireTenantAdmin } from "@/lib/tenants/access";
import { TestimonialModeration, type ModerationRow } from "@/components/admin/testimonial-moderation";

export const dynamic = "force-dynamic";
export const metadata = { title: "Testimonials" };

export default async function AcademyTestimonialsPage({ params }: { params: Promise<{ domain: string }> }) {
  const { domain } = await params;
  const supabase = createClient();
  const { data: company } = await supabase.from("companies").select("id, name, slug").eq("slug", domain).maybeSingle();
  if (!company) notFound();

  let canModerate = true;
  try {
    await requireTenantAdmin(company.id);
  } catch {
    canModerate = false;
  }

  const db = createServiceClient();
  const { data } = canModerate
    ? await db
        .from("testimonials")
        .select("id, scope, author_name, author_title, author_role, rating, quote, status, promoted_to_platform, created_at")
        .eq("scope", "academy")
        .eq("company_id", company.id)
        .order("created_at", { ascending: false })
        .limit(300)
    : { data: [] };
  const rows = ((data ?? []) as ModerationRow[]).sort(
    (a, b) => Number(b.status === "pending") - Number(a.status === "pending")
  );

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <div className="mb-8">
        <div className="mb-1 flex items-center gap-2 text-brand-text">
          <MessageSquareQuote className="h-4 w-4" />
          <span className="text-xs font-bold uppercase tracking-wider">Reviews</span>
        </div>
        <h1 className="text-2xl font-black tracking-tight text-ink sm:text-3xl">Testimonials</h1>
        <p className="mt-1 text-sm text-slate-500">
          Approved testimonials appear on your academy&apos;s home page. Share{" "}
          <Link href={`/share-your-experience?academy=${company.slug}`} className="font-semibold text-brand-text hover:underline">
            this link
          </Link>{" "}
          with your learners to collect them.
        </p>
      </div>
      {canModerate ? (
        <TestimonialModeration rows={rows} emptyText="No testimonials yet. Ask your learners to share their experience." />
      ) : (
        <p className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          Only the academy owner can approve testimonials.
        </p>
      )}
    </div>
  );
}
