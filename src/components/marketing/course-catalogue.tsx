"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import type { MainSiteCourse } from "@/lib/courses/main-home";
import { MainCourseCard, EmptyCatalogue } from "./main-course-card";

const LEVELS = ["beginner", "intermediate", "advanced"] as const;

export function CourseCatalogue({ courses }: { courses: MainSiteCourse[] }) {
  const [query, setQuery] = useState("");
  const [level, setLevel] = useState<string>("all");
  const [academy, setAcademy] = useState<string>("all");

  const academies = useMemo(() => {
    const map = new Map<string, { slug: string; name: string; isFlagship: boolean }>();
    for (const c of courses) map.set(c.academy.slug, c.academy);
    return [...map.values()].sort((a, b) =>
      a.isFlagship === b.isFlagship ? a.name.localeCompare(b.name) : a.isFlagship ? -1 : 1
    );
  }, [courses]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return courses.filter(
      (c) =>
        (level === "all" || c.level === level) &&
        (academy === "all" || c.academy.slug === academy) &&
        (!q ||
          c.title.toLowerCase().includes(q) ||
          (c.description ?? "").toLowerCase().includes(q) ||
          (c.category ?? "").toLowerCase().includes(q))
    );
  }, [courses, query, level, academy]);

  if (courses.length === 0) return <EmptyCatalogue />;

  const selectCls =
    "h-11 rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-semibold text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand/10";

  return (
    <div>
      <div className="mb-8 flex flex-col gap-3 sm:flex-row">
        <label className="relative flex-1">
          <span className="sr-only">Search courses</span>
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search courses"
            className={`${selectCls} w-full pl-10`}
          />
        </label>
        <select aria-label="Level" value={level} onChange={(e) => setLevel(e.target.value)} className={selectCls}>
          <option value="all">All levels</option>
          {LEVELS.map((l) => (
            <option key={l} value={l}>
              {l[0].toUpperCase() + l.slice(1)}
            </option>
          ))}
        </select>
        {academies.length > 1 && (
          <select aria-label="Academy" value={academy} onChange={(e) => setAcademy(e.target.value)} className={selectCls}>
            <option value="all">All academies</option>
            {academies.map((a) => (
              <option key={a.slug} value={a.slug}>
                {a.name}
              </option>
            ))}
          </select>
        )}
      </div>

      {filtered.length === 0 ? (
        <p className="py-16 text-center text-sm text-slate-500">No courses match those filters.</p>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((c) => (
            <MainCourseCard key={c.id} course={c} />
          ))}
        </div>
      )}
    </div>
  );
}
