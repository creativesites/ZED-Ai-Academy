import { MessageSquareQuote } from "lucide-react";
import { requireSuperAdmin } from "@/lib/auth/super-admin";
import { TestimonialModeration, type ModerationRow } from "@/components/admin/testimonial-moderation";

export const dynamic = "force-dynamic";
export const metadata = { title: "Testimonials — Super Admin" };

const COLS = "id, scope, company_id, author_name, author_title, author_role, rating, quote, status, promoted_to_platform, created_at";

export default async function SuperAdminTestimonialsPage() {
  const { supabase } = await requireSuperAdmin();
  const [{ data: platform }, { data: academy }] = await Promise.all([
    supabase.from("testimonials").select(COLS).eq("scope", "platform").order("created_at", { ascending: false }).limit(200),
    supabase
      .from("testimonials")
      .select(COLS)
      .eq("scope", "academy")
      .eq("status", "approved")
      .order("created_at", { ascending: false })
      .limit(200),
  ]);
  const companyIds = [...new Set((academy ?? []).map((r) => r.company_id).filter(Boolean))] as string[];
  const { data: companies } = companyIds.length
    ? await supabase.from("companies").select("id, name").in("id", companyIds)
    : { data: [] as { id: string; name: string }[] };
  const names = new Map((companies ?? []).map((c) => [c.id, c.name]));

  const platformRows = (platform ?? []) as ModerationRow[];
  // Pending first, then newest.
  platformRows.sort((a, b) => Number(b.status === "pending") - Number(a.status === "pending"));
  const academyRows = (academy ?? []).map((r) => ({ ...r, academyName: r.company_id ? names.get(r.company_id) : null })) as ModerationRow[];

  return (
    <div className="container mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <div className="mb-8">
        <div className="mb-1 flex items-center gap-2">
          <MessageSquareQuote className="h-4 w-4 text-purple-400" />
          <span className="text-xs font-bold uppercase tracking-wider text-purple-400">Social proof</span>
        </div>
        <h1 className="text-2xl font-black tracking-tight text-white sm:text-3xl">Testimonials</h1>
        <p className="mt-1 text-sm text-slate-400">
          Approve what appears on the CS Learn homepage. Only approved testimonials are ever shown.
        </p>
      </div>

      <h2 className="mb-3 text-sm font-black uppercase tracking-wider text-slate-300">About CS Learn</h2>
      <TestimonialModeration rows={platformRows} emptyText="No platform testimonials yet." />

      <h2 className="mb-1 mt-12 text-sm font-black uppercase tracking-wider text-slate-300">Academy testimonials</h2>
      <p className="mb-3 text-xs text-slate-400">Approved by academy owners. Feature the best ones on the main site.</p>
      <TestimonialModeration rows={academyRows} canPromote emptyText="No approved academy testimonials yet." />
    </div>
  );
}
