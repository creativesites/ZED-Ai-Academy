import { requireMember } from "@/lib/tenants/context";
import { loadStudentCohorts } from "@/lib/classroom/home";
import { PageHeader } from "@/components/app/page-header";
import { LiveSessionTab } from "@/components/classroom/LiveSessionTab";

export const metadata = {
  title: "Live Classroom — Studio",
};

export default async function ClassroomLivePage({
  params,
  searchParams,
}: {
  params: Promise<{ domain: string }>;
  searchParams: Promise<{ group?: string; scheduleId?: string }>;
}) {
  const { domain } = await params;
  const { group, scheduleId } = await searchParams;
  const ctx = await requireMember(domain);
  const cohorts = await loadStudentCohorts(ctx.company.id, ctx.userId, ctx.isTeacher);

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-4">
      <PageHeader
        eyebrow={ctx.company.name}
        title="Live Classroom Studio"
        description="Encrypted video, Data Saver audio mode, live polls, class board, and automated roll call."
      />
      <LiveSessionTab
        companyId={ctx.company.id}
        companySlug={ctx.company.slug}
        isAdminOrInstructor={ctx.isTeacher}
        activeCohortId={group || null}
        cohorts={cohorts}
        initialScheduleId={scheduleId || null}
      />
    </div>
  );
}
