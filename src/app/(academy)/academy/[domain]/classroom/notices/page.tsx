import { requireMember } from "@/lib/tenants/context";
import { PageHeader } from "@/components/app/page-header";
import { NoticeBoardTab } from "@/components/classroom/NoticeBoardTab";

export const metadata = {
  title: "Notices — Classroom",
};

export default async function ClassroomNoticesPage({
  params,
}: {
  params: Promise<{ domain: string }>;
}) {
  const { domain } = await params;
  const ctx = await requireMember(domain);

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-4">
      <PageHeader
        eyebrow={ctx.company.name}
        title="Notice Board"
        description="Important announcements, exam dates, and class updates."
      />
      <div className="rounded-2xl border border-line bg-surface overflow-hidden">
        <NoticeBoardTab
          companyId={ctx.company.id}
          companySlug={ctx.company.slug}
          isAdminOrInstructor={false}
        />
      </div>
    </div>
  );
}
