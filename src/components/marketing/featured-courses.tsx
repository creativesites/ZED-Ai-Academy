import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { loadMainHomeCourses } from "@/lib/courses/main-home";
import { MainCourseCard } from "./main-course-card";

/** Homepage: up to 12 studio-flagged courses, fairly shared between academies. */
export default async function FeaturedCourses() {
  const courses = await loadMainHomeCourses();
  if (courses.length === 0) return null;

  return (
    <section id="courses" className="bg-white py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="mb-12 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
          <div className="max-w-2xl">
            <p className="text-xs font-black uppercase tracking-widest text-brand-text">Courses on CS Learn</p>
            <h2 className="mt-3 text-3xl font-black tracking-tight text-ink sm:text-4xl">
              Practical AI courses from our academies
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
              Built with the CS Learn course studio: video, hands-on exercises, quizzes and an AI tutor in every course.
            </p>
          </div>
          <Link
            href="/courses"
            className="inline-flex shrink-0 items-center gap-2 rounded-full border border-slate-200 px-5 py-2.5 text-sm font-bold text-ink hover:border-brand hover:text-brand-text"
          >
            All courses <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {courses.map((c) => (
            <MainCourseCard key={c.id} course={c} />
          ))}
        </div>
      </div>
    </section>
  );
}
