import { requireMember } from "@/lib/tenants/context";
import { loadStudentCohorts } from "@/lib/classroom/home";
import { PageHeader } from "@/components/app/page-header";
import { DiscussionsTab } from "@/components/classroom/DiscussionsTab";

export const metadata = {
  title: "Community — Classroom",
};

export default async function ClassroomCommunityPage({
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
        title="Class Discussions"
        description="Ask questions, share code or screenshots, and stay in sync with your cohort."
      />
      <div className="rounded-2xl border border-line bg-surface overflow-hidden">
        <DiscussionsTab
          companyId={ctx.company.id}
          companySlug={ctx.company.slug}
          isAdminOrInstructor={ctx.isTeacher}
          selectedCohortId={group || "all"}
          cohorts={cohorts}
        />
      </div>
    </div>
  );
}
