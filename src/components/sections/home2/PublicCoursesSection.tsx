import Link from "next/link";
import { ArrowRight, BookOpen, Building2 } from "lucide-react";
import { loadPublicMarketplaceCourses } from "@/app/(marketing)/courses/page";
import { formatLevelLabel, formatPrice } from "@/lib/course-experience";
import { DEFAULT_PRIMARY_COLOR } from "@/lib/brand";
import type { PriceType } from "@/types/database";

export default async function PublicCoursesSection() {
  const courses = await loadPublicMarketplaceCourses(6);

  if (courses.length === 0) return null;

  return (
    <section className="py-12 sm:py-20 lg:py-24 bg-white border-b border-slate-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8 sm:mb-12">
          <div className="max-w-2xl space-y-2">
            <p className="text-[11px] sm:text-xs font-bold uppercase tracking-[0.18em] sm:tracking-[0.2em] text-brand-text">
              Public Course Directory
            </p>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-ink tracking-tight">
              Featured Public Courses
            </h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              Courses shared publicly by academies across the CS Learn network.
            </p>
          </div>

          <Link
            href="/courses"
            className="inline-flex min-h-10 items-center gap-2 text-sm font-bold text-brand-text hover:underline shrink-0"
          >
            Browse All Public Courses
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
          {courses.map((course) => {
            const brand = course.company.primary_color || DEFAULT_PRIMARY_COLOR;
            return (
              <Link
                key={course.id}
                href={`/academy/${course.company.slug}/courses/${course.slug}`}
                className="group bg-white border border-slate-200 hover:border-slate-300 rounded-xl overflow-hidden flex flex-col transition-all hover:shadow-md"
              >
                <div className="relative h-44 bg-slate-100 overflow-hidden">
                  {course.thumbnail_url ? (
                    <img
                      src={course.thumbnail_url}
                      alt={course.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  ) : (
                    <div
                      className="w-full h-full flex items-center justify-center text-white/85"
                      style={{ backgroundColor: brand }}
                    >
                      <BookOpen className="h-8 w-8" />
                    </div>
                  )}
                  <div className="absolute top-3 left-3 bg-ink/85 text-white px-2.5 py-1 rounded text-[11px] font-bold">
                    {formatPrice((course.price_type || "free") as PriceType, course.price_amount)}
                  </div>
                </div>

                <div className="p-5 flex-1 flex flex-col">
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500 mb-2">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700 truncate">
                      <Building2 className="h-3.5 w-3.5 shrink-0" style={{ color: brand }} />
                      <span className="truncate">{course.company.name}</span>
                    </span>
                    {course.level && (
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                        {formatLevelLabel(course.level)}
                      </span>
                    )}
                  </div>

                  <h3 className="text-base font-extrabold text-ink leading-snug mb-2 line-clamp-2 group-hover:text-brand-text transition-colors">
                    {course.title}
                  </h3>

                  {course.description && (
                    <p className="text-sm text-slate-600 line-clamp-2 mb-4">
                      {course.description}
                    </p>
                  )}

                  <div className="mt-auto pt-3 border-t border-slate-100 flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-500">
                      {course.category || "Course"}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-brand-text">
                      Explore <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
