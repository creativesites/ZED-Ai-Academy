"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Search,
  BookOpen,
  ArrowRight,
  SlidersHorizontal,
  X,
  GraduationCap,
} from "lucide-react";
import { formatLevelLabel, formatPrice } from "@/lib/course-experience";
import type { PriceType } from "@/types/database";
import { cn } from "@/lib/utils";
import { DEFAULT_PRIMARY_COLOR } from "@/lib/brand";

export interface CatalogCourse {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  thumbnail_url: string | null;
  price_type: string;
  price_amount: number | null;
  category?: string | null;
  level?: string | null;
}

interface TenantCoursesCatalogProps {
  tenantSlug: string;
  tenantName: string;
  courses: CatalogCourse[];
  brandColor?: string;
  surfaceMode?: "light" | "dark" | "warm";
  layout?: "grid" | "list";
  showSearch?: boolean;
  showFilters?: boolean;
  maxItems?: number;
  emptyMessage?: string;
}

export function TenantCoursesCatalog({
  tenantSlug,
  tenantName,
  courses,
  brandColor = DEFAULT_PRIMARY_COLOR,
  surfaceMode = "light",
  layout = "grid",
  showSearch = true,
  showFilters = true,
  maxItems,
  emptyMessage,
}: TenantCoursesCatalogProps) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string>("all");
  const [level, setLevel] = useState<string>("all");
  const [pricing, setPricing] = useState<"all" | "free" | "paid">("all");

  const isDark = surfaceMode === "dark";

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const c of courses) {
      if (c.category && c.category.trim()) set.add(c.category.trim());
    }
    return Array.from(set).sort();
  }, [courses]);

  const levels = useMemo(() => {
    const set = new Set<string>();
    for (const c of courses) {
      if (c.level && c.level.trim()) set.add(c.level.trim().toLowerCase());
    }
    return Array.from(set);
  }, [courses]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = courses.filter((course) => {
      if (q) {
        const hay = `${course.title} ${course.description || ""} ${course.category || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (category !== "all" && (course.category || "") !== category) return false;
      if (level !== "all" && (course.level || "").toLowerCase() !== level) return false;
      if (pricing === "free" && course.price_type !== "free") return false;
      if (pricing === "paid" && course.price_type === "free") return false;
      return true;
    });
    return maxItems && maxItems > 0 ? list.slice(0, maxItems) : list;
  }, [courses, query, category, level, pricing, maxItems]);

  const hasActiveFilters = query.trim() !== "" || category !== "all" || level !== "all" || pricing !== "all";

  const resetFilters = () => {
    setQuery("");
    setCategory("all");
    setLevel("all");
    setPricing("all");
  };

  return (
    <div className="space-y-8">
      {(showSearch || showFilters) && courses.length > 0 && (
        <div
          className={cn(
            "rounded-2xl p-4 sm:p-5 border space-y-4",
            isDark
              ? "bg-white/[0.04] border-white/10"
              : surfaceMode === "warm"
              ? "bg-white border-amber-900/10 shadow-xs"
              : "bg-white border-slate-200/80 shadow-xs"
          )}
        >
          <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
            {showSearch && (
              <div className="relative flex-1 max-w-xl">
                <Search
                  className={cn(
                    "absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4",
                    isDark ? "text-slate-400" : "text-slate-400"
                  )}
                />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={`Search courses at ${tenantName}...`}
                  className={cn(
                    "w-full h-11 pl-10 pr-4 rounded-xl text-base sm:text-sm border outline-none transition-colors",
                    isDark
                      ? "bg-white/[0.06] border-white/10 text-white placeholder:text-slate-400 focus:border-white/30"
                      : "bg-slate-50/70 border-slate-200 text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-slate-400"
                  )}
                />
              </div>
            )}

            {showFilters && (
              <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2">
                <div
                  className={cn(
                    "grid grid-cols-3 sm:inline-flex items-center p-1 rounded-xl border text-xs font-semibold",
                    isDark ? "bg-white/[0.04] border-white/10" : "bg-slate-100/80 border-slate-200/70"
                  )}
                >
                  {(["all", "free", "paid"] as const).map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setPricing(p)}
                      className={cn(
                        "min-h-9 px-3 py-1.5 rounded-lg capitalize transition-all cursor-pointer text-center",
                        pricing === p
                          ? isDark
                            ? "bg-white text-slate-950 shadow-xs"
                            : "bg-white text-slate-900 shadow-xs"
                          : isDark
                          ? "text-slate-400 hover:text-white"
                          : "text-slate-500 hover:text-slate-900"
                      )}
                    >
                      {p}
                    </button>
                  ))}
                </div>

                {levels.length > 0 && (
                  <select
                    aria-label="Filter by difficulty level"
                    value={level}
                    onChange={(e) => setLevel(e.target.value)}
                    className={cn(
                      "h-10 px-3 rounded-xl border text-xs font-semibold outline-none cursor-pointer",
                      isDark
                        ? "bg-slate-900 border-white/15 text-slate-200"
                        : "bg-white border-slate-200 text-slate-700"
                    )}
                  >
                    <option value="all">All Levels</option>
                    {levels.map((lv) => (
                      <option key={lv} value={lv}>
                        {formatLevelLabel(lv)}
                      </option>
                    ))}
                  </select>
                )}

                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className={cn(
                      "inline-flex items-center gap-1 h-10 px-3 rounded-xl text-xs font-semibold transition-colors cursor-pointer",
                      isDark
                        ? "text-slate-300 hover:bg-white/10"
                        : "text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                    )}
                  >
                    <X className="h-3.5 w-3.5" />
                    Reset
                  </button>
                )}
              </div>
            )}
          </div>

          {showFilters && categories.length > 0 && (
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              <SlidersHorizontal className="h-3.5 w-3.5 shrink-0 text-slate-400" />
              <button
                type="button"
                onClick={() => setCategory("all")}
                className={cn(
                  "px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all cursor-pointer",
                  category === "all"
                    ? "text-white shadow-xs"
                    : isDark
                    ? "bg-white/[0.06] text-slate-300 hover:bg-white/10"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                )}
                style={category === "all" ? { backgroundColor: brandColor } : undefined}
              >
                All Categories ({courses.length})
              </button>
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={cn(
                    "px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all cursor-pointer",
                    category === cat
                      ? "text-white shadow-xs"
                      : isDark
                      ? "bg-white/[0.06] text-slate-300 hover:bg-white/10"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  )}
                  style={category === cat ? { backgroundColor: brandColor } : undefined}
                >
                  {cat}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {filtered.length === 0 ? (
        <div
          className={cn(
            "rounded-2xl border p-12 text-center space-y-3",
            isDark ? "bg-white/[0.03] border-white/10" : "bg-white border-slate-200/80"
          )}
        >
          <div
            className={cn(
              "h-12 w-12 rounded-2xl mx-auto flex items-center justify-center",
              isDark ? "bg-white/10 text-white" : "bg-slate-100 text-slate-500"
            )}
          >
            <GraduationCap className="h-6 w-6" />
          </div>
          <h3 className={cn("text-lg font-bold", isDark ? "text-white" : "text-slate-900")}>
            {courses.length === 0 ? "Courses coming soon" : "No matching courses found"}
          </h3>
          <p className={cn("text-sm max-w-md mx-auto", isDark ? "text-slate-400" : "text-slate-500")}>
            {courses.length === 0
              ? emptyMessage || `${tenantName} is preparing new courses. Check back soon.`
              : "Try clearing your search or switching category filters."}
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="mt-2 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white cursor-pointer"
              style={{ backgroundColor: brandColor }}
            >
              Show All Courses
            </button>
          )}
        </div>
      ) : layout === "list" ? (
        <div className="space-y-4">
          {filtered.map((course) => (
            <Link
              key={course.id}
              href={`/academy/${tenantSlug}/courses/${course.slug}`}
              className={cn(
                "group flex flex-col sm:flex-row gap-5 p-4 rounded-2xl border transition-all duration-200",
                isDark
                  ? "bg-white/[0.04] border-white/10 hover:border-white/25 hover:bg-white/[0.06]"
                  : "bg-white border-slate-200/80 hover:border-slate-300 hover:shadow-md"
              )}
            >
              <div className="sm:w-56 h-40 rounded-xl overflow-hidden shrink-0 bg-slate-100 relative">
                {course.thumbnail_url ? (
                  <img
                    src={course.thumbnail_url}
                    alt={course.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                ) : (
                  <div
                    className="w-full h-full flex items-center justify-center text-white/80"
                    style={{ backgroundColor: brandColor }}
                  >
                    <BookOpen className="h-8 w-8" />
                  </div>
                )}
              </div>
              <div className="flex-1 flex flex-col justify-between py-1">
                <div>
                  <div className="flex flex-wrap items-center gap-2 mb-2">
                    {course.category && (
                      <span
                        className={cn(
                          "px-2.5 py-0.5 rounded-full text-[11px] font-semibold",
                          isDark ? "bg-white/10 text-slate-200" : "bg-slate-100 text-slate-700"
                        )}
                      >
                        {course.category}
                      </span>
                    )}
                    {course.level && (
                      <span
                        className={cn(
                          "px-2.5 py-0.5 rounded-full text-[11px] font-medium",
                          isDark ? "text-slate-400" : "text-slate-500"
                        )}
                      >
                        {formatLevelLabel(course.level)}
                      </span>
                    )}
                  </div>
                  <h3 className={cn("text-lg font-bold mb-1.5", isDark ? "text-white" : "text-slate-900")}>
                    {course.title}
                  </h3>
                  {course.description && (
                    <p className={cn("text-sm line-clamp-2", isDark ? "text-slate-400" : "text-slate-600")}>
                      {course.description}
                    </p>
                  )}
                </div>
                <div className="flex items-center justify-between pt-4 mt-4 border-t border-slate-200/50 dark:border-white/10">
                  <span className={cn("font-extrabold text-base", isDark ? "text-white" : "text-slate-900")}>
                    {formatPrice((course.price_type || "free") as PriceType, course.price_amount)}
                  </span>
                  <span
                    className="inline-flex items-center gap-1.5 text-xs font-bold"
                    style={{ color: isDark ? "#fff" : brandColor }}
                  >
                    View Course <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform" />
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((course) => (
            <Link
              key={course.id}
              href={`/academy/${tenantSlug}/courses/${course.slug}`}
              className={cn(
                "group rounded-2xl border overflow-hidden flex flex-col transition-all duration-300",
                isDark
                  ? "bg-white/[0.04] border-white/10 hover:border-white/25 hover:-translate-y-1"
                  : surfaceMode === "warm"
                  ? "bg-white border-amber-900/10 hover:shadow-lg hover:-translate-y-1"
                  : "bg-white border-slate-200/80 hover:border-slate-300 hover:shadow-lg hover:-translate-y-1"
              )}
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
                    style={{ backgroundColor: brandColor }}
                  >
                    <BookOpen className="h-9 w-9" />
                  </div>
                )}
                <div className="absolute top-3 left-3 flex items-center gap-1.5">
                  <span className="px-2.5 py-1 rounded-lg bg-slate-950/75 backdrop-blur-sm text-white text-[11px] font-bold">
                    {course.price_type === "free" ? "Free" : formatPrice((course.price_type || "one_time") as PriceType, course.price_amount)}
                  </span>
                </div>
                {course.level && (
                  <span className="absolute top-3 right-3 px-2.5 py-1 rounded-lg bg-white/90 backdrop-blur-sm text-slate-800 text-[10px] font-bold uppercase tracking-wider">
                    {formatLevelLabel(course.level)}
                  </span>
                )}
              </div>

              <div className="p-5 flex-1 flex flex-col">
                {course.category && (
                  <span
                    className="text-[11px] font-bold uppercase tracking-wider mb-1.5"
                    style={{ color: isDark ? "#93c5fd" : brandColor }}
                  >
                    {course.category}
                  </span>
                )}
                <h3
                  className={cn(
                    "text-lg font-bold leading-snug mb-2 line-clamp-2",
                    isDark ? "text-white" : "text-slate-900"
                  )}
                >
                  {course.title}
                </h3>
                {course.description && (
                  <p className={cn("text-sm line-clamp-2 mb-5", isDark ? "text-slate-400" : "text-slate-600")}>
                    {course.description}
                  </p>
                )}

                <div
                  className={cn(
                    "mt-auto pt-4 border-t flex items-center justify-between",
                    isDark ? "border-white/10" : "border-slate-100"
                  )}
                >
                  <span className={cn("font-extrabold text-sm", isDark ? "text-white" : "text-slate-900")}>
                    {formatPrice((course.price_type || "free") as PriceType, course.price_amount)}
                  </span>
                  <span
                    className="inline-flex items-center gap-1 text-xs font-bold"
                    style={{ color: isDark ? "#ffffff" : brandColor }}
                  >
                    Explore <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform" />
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
