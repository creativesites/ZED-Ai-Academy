import { requireMember } from "@/lib/tenants/context";
import { loadStudentCohorts } from "@/lib/classroom/home";
import { PageHeader } from "@/components/app/page-header";
import { MaterialsTab } from "@/components/classroom/MaterialsTab";

export const metadata = {
  title: "Materials — Classroom",
};

export default async function ClassroomMaterialsPage({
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
        title="Materials & Handouts"
        description="Class slides, recordings, worksheets, and study packs from your instructors."
      />
      <div className="rounded-2xl border border-line bg-surface overflow-hidden">
        <MaterialsTab
          companyId={ctx.company.id}
          companySlug={ctx.company.slug}
          isAdminOrInstructor={false}
          cohorts={cohorts}
          activeCohortId={group || "all"}
        />
      </div>
    </div>
  );
}
