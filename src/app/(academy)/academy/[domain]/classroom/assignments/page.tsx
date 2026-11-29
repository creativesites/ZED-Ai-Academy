import { requireMember } from "@/lib/tenants/context";
import { loadStudentCohorts } from "@/lib/classroom/home";
import { PageHeader } from "@/components/app/page-header";
import { AssignmentsTab } from "@/components/classroom/AssignmentsTab";

export const metadata = {
  title: "Assignments — Classroom",
};

export default async function ClassroomAssignmentsPage({
  params,
  searchParams,
}: {
  params: Promise<{ domain: string }>;
  searchParams: Promise<{ group?: string }>;
}) {
  const { domain } = await params;
  const { group } = await searchParams;
  const ctx = await requireMember(domain);
  const cohorts = await loadStudentCohorts(ctx.company.id, ctx.userId, ctx.isTeacher);

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-4">
      <PageHeader
        eyebrow={ctx.company.name}
        title="Assignments & Homework"
        description="Track due dates, submit your work, and review instructor feedback."
      />
      <div className="rounded-2xl border border-line bg-surface overflow-hidden">
        <AssignmentsTab
          companyId={ctx.company.id}
          companySlug={ctx.company.slug}
          isAdminOrInstructor={false}
          selectedCohortId={group || "all"}
          cohorts={cohorts}
        />
      </div>
    </div>
  );
}
