import { createClient } from "@/lib/supabase/server";
import Link from "next/link";
import { BookOpen, ArrowRight, PlusCircle } from "lucide-react";
import { DEFAULT_PRIMARY_COLOR } from "@/lib/brand";

export default async function AcademiesSection() {
  const supabase = createClient();

  const { data: companies } = await supabase
    .from("companies")
    .select("id, name, slug, logo_url, primary_color, created_at, status")
    .eq("status", "active")
    .order("created_at", { ascending: true });

  const companyIds = (companies ?? []).map((c) => c.id);

  // Count only published courses per academy
  const { data: courseRows } =
    companyIds.length > 0
      ? await supabase
          .from("courses")
          .select("company_id")
          .eq("status", "published")
          .in("company_id", companyIds)
      : { data: [] };

  const courseCountsMap = new Map<string, number>();
  (courseRows ?? []).forEach((c) => {
    if (c.company_id) {
      courseCountsMap.set(c.company_id, (courseCountsMap.get(c.company_id) ?? 0) + 1);
    }
  });

  if (!companies || companies.length === 0) return null;

  return (
    <section id="academies" className="py-12 sm:py-20 lg:py-24 bg-slate-50/80 border-t border-b border-slate-200/70">
      <div className="container max-w-7xl mx-auto px-4 sm:px-6">
        {/* Clean Editorial Header (Zero Pills) */}
        <div className="max-w-3xl mb-8 sm:mb-14 space-y-2.5 sm:space-y-3">
          <p className="text-[11px] sm:text-xs font-bold uppercase tracking-[0.18em] sm:tracking-[0.2em] text-brand-text">
            Academy Network
          </p>
          <h2 className="text-2xl sm:text-4xl lg:text-5xl font-extrabold text-ink tracking-tight leading-tight">
            Featured Academies
          </h2>
          <p className="text-slate-600 text-sm sm:text-base leading-relaxed">
            Explore independent learning portals and teaching studios running on CS Learn. Each academy has its own site, courses, instructors, and live classrooms.
          </p>
        </div>

        {/* Academies Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {companies.map((tenant) => {
            const courseCount = courseCountsMap.get(tenant.id) ?? 0;
            const brandColor = tenant.primary_color || DEFAULT_PRIMARY_COLOR;
            const isPlatform = tenant.slug === "zedai";

            return (
              <div
                key={tenant.id}
                className="bg-white rounded-xl border border-slate-200/90 p-6 shadow-2xs hover:shadow-md transition-all duration-200 flex flex-col justify-between group"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-5">
                    <div
                      className="h-12 w-12 rounded-lg flex items-center justify-center text-white font-extrabold text-lg shrink-0 overflow-hidden"
                      style={{ backgroundColor: brandColor }}
                    >
                      {tenant.logo_url ? (
                        <img
                          src={tenant.logo_url}
                          alt={tenant.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        tenant.name.charAt(0).toUpperCase()
                      )}
                    </div>

                    {isPlatform && (
                      <span className="text-[11px] font-bold uppercase tracking-wider text-amber-700 border-b border-amber-400 pb-0.5">
                        Flagship
                      </span>
                    )}
                  </div>

                  <h3 className="text-lg font-extrabold text-ink tracking-tight group-hover:text-brand-text transition-colors">
                    {tenant.name}
                  </h3>
                  <p className="text-xs text-slate-400 font-mono mt-0.5">
                    /academy/{tenant.slug}
                  </p>

                  <div className="mt-4 pt-4 border-t border-slate-100 flex items-center gap-2 text-xs text-slate-600 font-medium">
                    <BookOpen className="h-3.5 w-3.5 text-slate-400" />
                    <span>
                      {courseCount} published {courseCount === 1 ? "course" : "courses"}
                    </span>
                  </div>
                </div>

                <div className="mt-6 pt-4 border-t border-slate-100">
                  <Link
                    href={`/academy/${tenant.slug}`}
                    className="w-full flex items-center justify-center gap-2 text-white font-bold text-xs uppercase tracking-wider py-3 rounded-lg transition-opacity hover:opacity-95"
                    style={{ backgroundColor: brandColor }}
                  >
                    <span>Explore Academy</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}

          {/* Launch Your Own Academy CTA Card */}
          <div className="bg-navy text-white rounded-xl p-6 shadow-sm flex flex-col justify-between border border-slate-800">
            <div>
              <div className="h-12 w-12 rounded-lg bg-white/10 text-brand-electric flex items-center justify-center mb-5">
                <PlusCircle className="h-6 w-6" />
              </div>

              <h3 className="text-lg font-extrabold text-white tracking-tight">
                Start Your Own Academy
              </h3>
              <p className="text-xs text-slate-300 mt-2 leading-relaxed">
                Launch a branded multi-page teaching portal with drag-and-drop site templates, live classrooms, and AI tutoring — free to join.
              </p>
            </div>

            <div className="mt-6 pt-4 border-t border-white/10">
              <Link
                href="/launch-your-academy"
                className="w-full flex items-center justify-center gap-2 bg-brand hover:bg-brand-hover text-white font-bold text-xs uppercase tracking-wider py-3 rounded-lg transition-colors"
              >
                <span>Launch Free</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
