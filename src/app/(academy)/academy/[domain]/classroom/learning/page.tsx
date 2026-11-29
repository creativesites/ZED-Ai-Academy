import Link from "next/link";
import { BookOpen, ArrowRight } from "lucide-react";
import { requireMember } from "@/lib/tenants/context";
import { loadStudentCourses } from "@/lib/classroom/student-data";
import { academyPath, learnPath } from "@/lib/routes";
import { PageHeader } from "@/components/app/page-header";
import { EmptyState } from "@/components/app/empty-state";

export const metadata = {
  title: "My Learning — Classroom",
};

export default async function ClassroomLearningPage({
  params,
}: {
  params: Promise<{ domain: string }>;
}) {
  const { domain } = await params;
  const ctx = await requireMember(domain);
  const courses = await loadStudentCourses(ctx.company.id, ctx.userId);

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      <PageHeader
        eyebrow={ctx.company.name}
        title="My Learning"
        description="Self-paced courses and modules you are enrolled in at this academy."
        actions={
          <Link
            href={academyPath(ctx.company.slug, "/courses", ctx.basePath)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-white px-4 py-2 text-xs font-semibold text-ink hover:border-brand transition-colors"
          >
            <span>Browse catalog</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        }
      />

      {courses.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="No enrolled courses yet"
          description="Enroll in an academy course to unlock structured lessons, quizzes, and certificates."
          actionLabel="Explore courses"
          actionHref={academyPath(ctx.company.slug, "/courses", ctx.basePath)}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {courses.map((course) => (
            <Link
              key={course.id}
              href={learnPath(course.slug)}
              className="group rounded-2xl border border-line bg-surface overflow-hidden hover:border-brand/40 hover:shadow-md transition-all flex flex-col"
            >
              <div className="aspect-[16/9] bg-slate-100 overflow-hidden">
                {course.thumbnail_url ? (
                  <img
                    src={course.thumbnail_url}
                    alt={course.title}
                    className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                ) : (
                  <div className="h-full w-full flex items-center justify-center bg-brand-soft text-brand-text">
                    <BookOpen className="h-8 w-8" />
                  </div>
                )}
              </div>
              <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
                <div>
                  <h2 className="text-base font-bold text-ink group-hover:text-brand-text transition-colors line-clamp-2">
                    {course.title}
                  </h2>
                  {course.description && (
                    <p className="mt-1.5 text-xs text-muted line-clamp-2">
                      {course.description}
                    </p>
                  )}
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-line text-xs font-semibold text-brand-text">
                  <span>{course.completed_at ? "Review course" : "Continue learning"}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
