import { requireMember } from "@/lib/tenants/context";
import { loadStudentCohorts } from "@/lib/classroom/home";
import { BrandProvider } from "@/components/shared/brand-provider";
import { StudentClassroomShell } from "@/components/shell/StudentClassroomShell";

export default async function TenantClassroomLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ domain: string }>;
}) {
  const { domain } = await params;
  const ctx = await requireMember(domain);
  const cohorts = await loadStudentCohorts(
    ctx.company.id,
    ctx.userId,
    ctx.isTeacher
  );

  return (
    <BrandProvider color={ctx.company.primary_color}>
      <StudentClassroomShell
        company={ctx.company}
        basePath={ctx.basePath}
        isTeacher={ctx.isTeacher}
        cohorts={cohorts.map((c) => ({ id: c.id, name: c.name }))}
      >
        {children}
      </StudentClassroomShell>
    </BrandProvider>
  );
}
