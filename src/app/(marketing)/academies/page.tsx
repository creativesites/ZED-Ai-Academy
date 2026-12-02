import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpen, PlusCircle, Star } from "lucide-react";
import Layout from "@/components/layout/Layout";
import { DEFAULT_PRIMARY_COLOR } from "@/lib/brand";
import { loadPublicAcademies } from "@/lib/tenants/public-academies";

export const metadata: Metadata = {
  title: "Choose an academy",
  description: "Every CS Learn learner belongs to an academy. Pick one to join for free.",
};

export default async function AcademiesPage(props: { searchParams: Promise<{ intent?: string }> }) {
  const { intent } = await props.searchParams;
  const isTeam = intent === "team";
  const academies = await loadPublicAcademies();

  return (
    <Layout headerStyle={2} footerStyle={1} breadcrumbTitle={undefined}>
      <section className="bg-slate-50/80 py-16 sm:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mx-auto mb-12 max-w-2xl text-center">
            <p className="text-xs font-black uppercase tracking-widest text-brand-text">
              {isTeam ? "Train your team" : "Get started"}
            </p>
            <h1 className="mt-3 text-3xl font-black tracking-tight text-ink sm:text-5xl">
              {isTeam ? "Pick the academy that will train your team" : "Choose your academy"}
            </h1>
            <p className="mt-4 text-sm leading-relaxed text-slate-600 sm:text-base">
              {isTeam
                ? "Your team gets its own invite link and a progress dashboard. Not sure? Start with CreativeSites Academy."
                : "On CS Learn you learn inside an academy, with its own courses, teachers and AI tutor. Joining is free. Not sure? Start with CreativeSites Academy."}
            </p>
          </div>

          <ul className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {academies.map((a) => {
              const color = a.primaryColor || DEFAULT_PRIMARY_COLOR;
              const joinHref = isTeam
                ? `/academy/${a.slug}/teams/new`
                : `/sign-up?role=student&tenant=${encodeURIComponent(a.slug)}`;
              return (
                <li
                  key={a.id}
                  className={`flex flex-col gap-5 rounded-3xl border bg-white p-6 shadow-sm sm:flex-row sm:items-center ${
                    a.isFlagship ? "border-brand/40 ring-2 ring-brand/15 md:col-span-2" : "border-slate-200/80"
                  }`}
                >
                  <div className="flex min-w-0 flex-1 items-center gap-4">
                    <span
                      className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl text-xl font-bold text-white"
                      style={{ backgroundColor: color }}
                      aria-hidden
                    >
                      {a.logoUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={a.logoUrl} alt="" className="h-full w-full object-cover" />
                      ) : (
                        a.name.charAt(0)
                      )}
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="truncate text-lg font-black text-ink">{a.name}</h2>
                        {a.isFlagship && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-brand-soft px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-brand-text">
                            <Star className="h-3 w-3" /> Recommended
                          </span>
                        )}
                      </div>
                      <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
                        <BookOpen className="h-3.5 w-3.5" />
                        {a.publishedCourses} published course{a.publishedCourses === 1 ? "" : "s"}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <Link
                      href={`/academy/${a.slug}`}
                      className="inline-flex h-11 items-center rounded-xl border border-slate-200 px-4 text-sm font-bold text-ink hover:border-brand hover:text-brand-text"
                    >
                      Visit
                    </Link>
                    <Link
                      href={joinHref}
                      className="inline-flex h-11 items-center gap-2 rounded-xl px-5 text-sm font-bold text-white shadow-sm"
                      style={{ backgroundColor: color }}
                    >
                      {isTeam ? "Set up team" : "Join free"} <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                </li>
              );
            })}
          </ul>

          <div className="mt-10 flex flex-col items-center justify-between gap-4 rounded-3xl bg-navy p-6 text-white sm:flex-row sm:p-8">
            <div className="flex items-center gap-4">
              <PlusCircle className="h-8 w-8 shrink-0 text-brand-electric" />
              <div>
                <p className="font-black">Want to teach your own courses?</p>
                <p className="text-sm text-white/60">Launch your own branded academy. It&apos;s free during launch.</p>
              </div>
            </div>
            <Link href="/sign-up?role=company_admin" className="inline-flex h-11 items-center gap-2 rounded-xl bg-brand px-5 text-sm font-bold text-white hover:bg-brand-hover">
              Launch your academy <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>
    </Layout>
  );
}
