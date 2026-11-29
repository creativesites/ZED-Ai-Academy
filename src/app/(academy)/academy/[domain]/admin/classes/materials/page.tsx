import { requireTeacher } from "@/lib/tenants/context";
import { getClassroomGroups, getCompanyCourses } from "@/actions/classroom";
import { MaterialsTab } from "@/components/classroom/MaterialsTab";

export const metadata = {
  title: "Materials — Classes Admin",
};

export default async function StaffClassesMaterialsPage({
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
      <MaterialsTab
        companyId={ctx.company.id}
        companySlug={ctx.company.slug}
        isAdminOrInstructor={true}
        cohorts={cohorts}
        courses={courses}
      />
    </div>
  );
}
