import { requireTeacher } from "@/lib/tenants/context";
import { getClassroomGroups, getCompanyCourses } from "@/actions/classroom";
import { AssignmentsTab } from "@/components/classroom/AssignmentsTab";

export const metadata = {
  title: "Assignments — Classes Admin",
};

export default async function StaffClassesAssignmentsPage({
  params,
}: {
  params: Promise<{ domain: string }>;
}) {
  const { domain } = await params;
  const ctx = await requireTeacher(domain);
  const [cohorts, courses] = await Promise.all([
    getClassroomGroups(ctx.company.id).catch(() => []),
    getCompanyCourses(ctx.company.id).catch(() => []),
  ]);

  return (
    <div className="rounded-2xl border border-line bg-surface overflow-hidden">
      <AssignmentsTab
        companyId={ctx.company.id}
        companySlug={ctx.company.slug}
        isAdminOrInstructor={true}
        cohorts={cohorts}
        courses={courses}
      />
    </div>
  );
}
