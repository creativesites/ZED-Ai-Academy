import { requireTeacher } from "@/lib/tenants/context";
import { BrandProvider } from "@/components/shared/brand-provider";
import { StaffClassesShell } from "@/components/shell/StaffClassesShell";

export default async function StaffClassesLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ domain: string }>;
}) {
  const { domain } = await params;
  const ctx = await requireTeacher(domain);

  return (
    <BrandProvider color={ctx.company.primary_color}>
      <StaffClassesShell slug={ctx.company.slug} companyName={ctx.company.name}>
        {children}
      </StaffClassesShell>
    </BrandProvider>
  );
}
