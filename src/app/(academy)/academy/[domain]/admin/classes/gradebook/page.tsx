import { requireTeacher } from "@/lib/tenants/context";
import { GradebookTab } from "@/components/classroom/GradebookTab";

export const metadata = {
  title: "Gradebook — Classes Admin",
};

export default async function StaffClassesGradebookPage({
  params,
  searchParams,
}: {
  params: Promise<{ domain: string }>;
  searchParams: Promise<{ studentId?: string }>;
}) {
  const { domain } = await params;
  const { studentId } = await searchParams;
  const ctx = await requireTeacher(domain);

  return (
    <div className="rounded-2xl border border-line bg-surface overflow-hidden">
      <GradebookTab
        companyId={ctx.company.id}
        companySlug={ctx.company.slug}
        initialSelectedStudentId={studentId}
      />
    </div>
  );
}
