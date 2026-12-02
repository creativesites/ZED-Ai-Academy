import type { Metadata } from "next";
import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import Layout from "@/components/layout/Layout";
import { createServiceClient } from "@/lib/supabase/server";
import { TestimonialForm, type TestimonialTarget } from "@/components/marketing/testimonial-form";

export const metadata: Metadata = { title: "Share your experience", robots: { index: false } };

export default async function ShareYourExperiencePage(props: { searchParams: Promise<{ academy?: string }> }) {
  const { academy } = await props.searchParams;
  const { userId } = await auth();
  if (!userId) {
    const back = `/share-your-experience${academy ? `?academy=${encodeURIComponent(academy)}` : ""}`;
    redirect(`/sign-in?redirect_url=${encodeURIComponent(back)}`);
  }

  const db = createServiceClient();
  const [{ data: memberships }, { data: owned }, { data: mine }] = await Promise.all([
    db.from("company_members").select("company_id").eq("profile_id", userId).eq("status", "active"),
    db.from("companies").select("id").eq("admin_id", userId),
    db
      .from("testimonials")
      .select("scope, company_id, rating, quote, author_title, status")
      .eq("author_profile_id", userId),
  ]);
  const ids = [...new Set([...(memberships ?? []).map((m) => m.company_id), ...(owned ?? []).map((c) => c.id)])];
  const { data: companies } = ids.length
    ? await db.from("companies").select("id, slug, name").in("id", ids).eq("status", "active").order("name")
    : { data: [] as { id: string; slug: string; name: string }[] };

  const existingFor = (scope: "platform" | "academy", companyId: string | null) =>
    (mine ?? []).find((t) => t.scope === scope && (t.company_id ?? null) === companyId) ?? null;

  const targets: TestimonialTarget[] = [
    { key: "platform", label: "CS Learn (main website)", scope: "platform", academySlug: null, existing: existingFor("platform", null) },
    ...(companies ?? []).map((c) => ({
      key: c.slug,
      label: c.name,
      scope: "academy" as const,
      academySlug: c.slug,
      existing: existingFor("academy", c.id),
    })),
  ];
  const initialKey = targets.find((t) => t.key === academy)?.key ?? (academy ? "platform" : targets[1]?.key ?? "platform");

  return (
    <Layout headerStyle={2} footerStyle={1} breadcrumbTitle={undefined}>
      <section className="bg-slate-50/80 py-16 sm:py-24">
        <div className="mx-auto max-w-2xl px-4 sm:px-6">
          <h1 className="text-3xl font-black tracking-tight text-ink sm:text-4xl">Share your experience</h1>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">
            Your words help others decide. Every testimonial is checked before it goes live: academy owners
            approve reviews of their academy, and the CS Learn team approves reviews of the platform.
          </p>
          <div className="mt-8">
            <TestimonialForm targets={targets} initialKey={initialKey} />
          </div>
        </div>
      </section>
    </Layout>
  );
}
