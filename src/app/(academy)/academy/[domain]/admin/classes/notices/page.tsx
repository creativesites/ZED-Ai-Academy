import { requireTeacher } from "@/lib/tenants/context";
import { NoticeBoardTab } from "@/components/classroom/NoticeBoardTab";

export const metadata = {
  title: "Notices — Classes Admin",
};

export default async function StaffClassesNoticesPage({
  params,
}: {
  params: Promise<{ domain: string }>;
}) {
  const { domain } = await params;
  const ctx = await requireTeacher(domain);

  return (
    <div className="rounded-2xl border border-line bg-surface overflow-hidden">
      <NoticeBoardTab
        companyId={ctx.company.id}
        companySlug={ctx.company.slug}
        isAdminOrInstructor={true}
      />
    </div>
  );
}
