"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, Building2, Search, X } from "lucide-react";
import { formatLevelLabel, formatPrice } from "@/lib/course-experience";
import type { PriceType } from "@/types/database";
import { DEFAULT_PRIMARY_COLOR } from "@/lib/brand";
import { cn } from "@/lib/utils";

export interface MarketplaceCourseItem {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  thumbnail_url: string | null;
  category: string | null;
  level: string | null;
  price_type: string;
  price_amount: number | null;
  company: {
    id: string;
    name: string;
    slug: string;
    logo_url: string | null;
    primary_color: string | null;
  };
}

export function MarketplaceCoursesClient({
  courses,
}: {
  courses: MarketplaceCourseItem[];
}) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [academySlug, setAcademySlug] = useState("all");
  const [level, setLevel] = useState("all");

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const c of courses) {
      if (c.category?.trim()) set.add(c.category.trim());
    }
    return Array.from(set).sort();
  }, [courses]);

  const academies = useMemo(() => {
    const map = new Map<string, string>();
    for (const c of courses) {
      map.set(c.company.slug, c.company.name);
    }
    return Array.from(map.entries()).sort((a, b) => a[1].localeCompare(b[1]));
  }, [courses]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return courses.filter((c) => {
      if (q) {
        const hay = `${c.title} ${c.description || ""} ${c.category || ""} ${c.company.name}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (category !== "all" && (c.category || "") !== category) return false;
      if (academySlug !== "all" && c.company.slug !== academySlug) return false;
      if (level !== "all" && (c.level || "").toLowerCase() !== level) return false;
      return true;
    });
  }, [courses, query, category, academySlug, level]);

  const hasFilters = query.trim() !== "" || category !== "all" || academySlug !== "all" || level !== "all";

  return (
    <div className="space-y-8">
      {/* Filter Bar — mobile-first touch-friendly inputs, zero pills */}
      <div className="bg-white border border-slate-200 rounded-xl p-3.5 sm:p-5 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-12 gap-2.5 sm:gap-3 items-center">
        <div className="sm:col-span-2 md:col-span-5 relative">
          <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search courses, topics, or academies..."
            className="w-full h-11 pl-10 pr-4 rounded-lg border border-slate-200 bg-slate-50/70 text-base sm:text-sm text-ink placeholder:text-slate-400 focus:bg-white focus:border-brand outline-none transition-colors"
          />
        </div>

        <div className="md:col-span-3">
          <select
            aria-label="Filter by academy"
            value={academySlug}
            onChange={(e) => setAcademySlug(e.target.value)}
            className="w-full h-11 px-3 rounded-lg border border-slate-200 bg-white text-sm sm:text-xs font-semibold text-slate-700 outline-none focus:border-brand cursor-pointer"
          >
            <option value="all">All Academies ({academies.length})</option>
            {academies.map(([slug, name]) => (
              <option key={slug} value={slug}>
                {name}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-2">
          <select
            aria-label="Filter by category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full h-11 px-3 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 outline-none focus:border-brand cursor-pointer"
          >
            <option value="all">All Categories</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-2 flex items-center gap-2">
          <select
            aria-label="Filter by level"
            value={level}
            onChange={(e) => setLevel(e.target.value)}
            className="w-full h-11 px-3 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 outline-none focus:border-brand cursor-pointer"
          >
            <option value="all">All Levels</option>
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
          </select>
          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setCategory("all");
                setAcademySlug("all");
                setLevel("all");
              }}
              className="h-11 px-3 rounded-lg border border-slate-200 text-slate-500 hover:text-ink hover:bg-slate-50 shrink-0 cursor-pointer"
              title="Reset filters"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Results Count */}
      <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
        <span>
          Showing {filtered.length} of {courses.length} public{" "}
          {courses.length === 1 ? "course" : "courses"}
        </span>
      </div>

      {/* Course Grid */}
      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-3">
          <BookOpen className="h-9 w-9 text-slate-300 mx-auto" />
          <h3 className="text-lg font-bold text-ink">
            {courses.length === 0 ? "No public courses listed yet" : "No courses match your filters"}
          </h3>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            {courses.length === 0
              ? "Academies can opt any published course into the Public Courses Directory from their Course Settings."
              : "Try clearing your search or switching academy and category filters."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((course) => {
            const brand = course.company.primary_color || DEFAULT_PRIMARY_COLOR;
            return (
              <Link
                key={course.id}
                href={`/academy/${course.company.slug}/courses/${course.slug}`}
                className="group bg-white border border-slate-200 hover:border-slate-300 rounded-xl overflow-hidden flex flex-col transition-all hover:shadow-md"
              >
                <div className="relative h-48 bg-slate-100 overflow-hidden">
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
                      <BookOpen className="h-9 w-9" />
                    </div>
                  )}
                  <div className="absolute top-3 left-3 bg-ink/85 text-white px-2.5 py-1 rounded text-[11px] font-bold">
                    {formatPrice((course.price_type || "free") as PriceType, course.price_amount)}
                  </div>
                </div>

                <div className="p-5 flex-1 flex flex-col">
                  {/* Academy attribution row */}
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500 mb-2">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700 truncate">
                      <Building2 className="h-3.5 w-3.5 shrink-0" style={{ color: brand }} />
                      <span className="truncate">{course.company.name}</span>
                    </span>
                    {course.level && (
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 shrink-0">
                        {formatLevelLabel(course.level)}
                      </span>
                    )}
                  </div>

                  {course.category && (
                    <p
                      className="text-[11px] font-bold uppercase tracking-wider mb-1"
                      style={{ color: brand }}
                    >
                      {course.category}
                    </p>
                  )}

                  <h3 className="text-lg font-extrabold text-ink leading-snug mb-2 line-clamp-2 group-hover:text-brand-text transition-colors">
                    {course.title}
                  </h3>

                  {course.description && (
                    <p className="text-sm text-slate-600 line-clamp-2 mb-5 leading-relaxed">
                      {course.description}
                    </p>
                  )}

                  <div className="mt-auto pt-4 border-t border-slate-100 flex items-center justify-between">
                    <span className="text-sm font-extrabold text-ink">
                      {formatPrice((course.price_type || "free") as PriceType, course.price_amount)}
                    </span>
                    <span className={cn("inline-flex items-center gap-1 text-xs font-bold text-brand-text")}>
                      View Course
                      <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform" />
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
