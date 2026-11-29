import { requireMember } from "@/lib/tenants/context";
import { PageHeader } from "@/components/app/page-header";
import { StudentProgressTab } from "@/components/classroom/StudentProgressTab";

export const metadata = {
  title: "My Progress — Classroom",
};

export default async function ClassroomProgressPage({
  params,
  searchParams,
}: {
  params: Promise<{ domain: string }>;
  searchParams: Promise<{ group?: string }>;
}) {
  const { domain } = await params;
  const { group } = await searchParams;
  const ctx = await requireMember(domain);

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-4">
      <PageHeader
        eyebrow={ctx.company.name}
        title="My Progress & Attendance"
        description="Your course completion, assignment marks, AI speaking scores, and class attendance."
      />
      <div className="rounded-2xl border border-line bg-surface overflow-hidden">
        <StudentProgressTab
          companyId={ctx.company.id}
          companySlug={ctx.company.slug}
          selectedCohortId={group || "all"}
        />
      </div>
    </div>
  );
}
