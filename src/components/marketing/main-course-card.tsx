import Link from "next/link";
import { ArrowRight, BookOpen } from "lucide-react";
import { DEFAULT_PRIMARY_COLOR } from "@/lib/brand";
import type { MainSiteCourse } from "@/lib/courses/main-home";

const FALLBACK_THUMB =
  "https://images.unsplash.com/photo-1677442135703-1787eea5ce01?w=600&q=80&auto=format&fit=crop";

function priceLabel(course: Pick<MainSiteCourse, "priceType" | "priceAmount">) {
  if (course.priceType === "free" || !course.priceAmount) return "Free";
  return `ZMW ${Math.round(course.priceAmount)}`;
}

/** Course card for the main CS Learn site. Always links into the course's own academy. */
export function MainCourseCard({ course }: { course: MainSiteCourse }) {
  const color = course.academy.primaryColor || DEFAULT_PRIMARY_COLOR;
  return (
    <Link
      href={course.href}
      className="group flex h-full flex-col overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
    >
      <div className="relative aspect-[16/9] overflow-hidden bg-slate-100">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={course.thumbnailUrl || FALLBACK_THUMB}
          alt=""
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <span className="absolute right-3 top-3 rounded-full bg-navy/85 px-3 py-1 text-xs font-extrabold text-white backdrop-blur">
          {priceLabel(course)}
        </span>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="mb-3 flex flex-wrap gap-2">
          {course.level && (
            <span className="rounded-full bg-brand-soft px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-brand-text">
              {course.level}
            </span>
          )}
          {course.category && (
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-slate-600">
              {course.category}
            </span>
          )}
        </div>

        <h3 className="text-lg font-extrabold leading-snug text-ink group-hover:text-brand-text">
          {course.title}
        </h3>
        {course.description && (
          <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-slate-600">{course.description}</p>
        )}

        <div className="mt-auto flex items-center justify-between gap-3 border-t border-slate-100 pt-4 mt-5">
          <span className="flex min-w-0 items-center gap-2 text-xs font-semibold text-slate-600">
            <span
              className="flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-lg text-[11px] font-bold text-white"
              style={{ backgroundColor: color }}
              aria-hidden
            >
              {course.academy.logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={course.academy.logoUrl} alt="" className="h-full w-full object-cover" />
              ) : (
                course.academy.name.charAt(0)
              )}
            </span>
            <span className="truncate">{course.academy.name}</span>
          </span>
          <span className="flex shrink-0 items-center gap-1 text-xs font-bold text-brand-text">
            View <ArrowRight className="h-3.5 w-3.5" />
          </span>
        </div>
      </div>
    </Link>
  );
}

export function EmptyCatalogue() {
  return (
    <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center">
      <BookOpen className="mx-auto h-8 w-8 text-slate-400" />
      <p className="mt-3 font-bold text-ink">Courses are on their way</p>
      <p className="mt-1 text-sm text-slate-500">Academies are preparing their first courses. Check back soon.</p>
    </div>
  );
}
