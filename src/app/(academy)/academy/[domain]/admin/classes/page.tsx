import { requireTeacher } from "@/lib/tenants/context";
import { GroupsTab } from "@/components/classroom/GroupsTab";

export const metadata = {
  title: "Cohorts & Classes — Admin",
};

export default async function StaffClassesCohortsPage({
  params,
}: {
  params: Promise<{ domain: string }>;
}) {
  const { domain } = await params;
  const ctx = await requireTeacher(domain);

  return (
    <div className="rounded-2xl border border-line bg-surface overflow-hidden">
      <GroupsTab companyId={ctx.company.id} companySlug={ctx.company.slug} />
    </div>
  );
}
