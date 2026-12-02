import type { Metadata } from "next";
import Layout from "@/components/layout/Layout";
import { CourseCatalogue } from "@/components/marketing/course-catalogue";
import { loadMainSiteCourses } from "@/lib/courses/main-home";

export const metadata: Metadata = {
  title: "Courses",
  description: "Practical AI courses from academies on CS Learn. Pick a course and join its academy for free.",
};

export default async function CoursesPage() {
  const courses = await loadMainSiteCourses();
  return (
    <Layout headerStyle={2} footerStyle={1} breadcrumbTitle={undefined}>
      <section className="bg-slate-50/80 py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mx-auto mb-12 max-w-3xl text-center">
            <p className="text-xs font-black uppercase tracking-widest text-brand-text">Course catalogue</p>
            <h1 className="mt-3 text-3xl font-black tracking-tight text-ink sm:text-5xl">
              Courses from academies on CS Learn
            </h1>
            <p className="mt-4 text-sm leading-relaxed text-slate-600 sm:text-base">
              Every course belongs to an academy. When you sign up for a course you join that academy,
              with its teachers, AI tutor and classmates.
            </p>
          </div>
          <CourseCatalogue courses={courses} />
        </div>
      </section>
    </Layout>
  );
}
