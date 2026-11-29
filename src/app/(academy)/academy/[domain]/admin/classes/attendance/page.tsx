import { requireTeacher } from "@/lib/tenants/context";
import { SessionHistoryTab } from "@/components/classroom/SessionHistoryTab";

export const metadata = {
  title: "Attendance & Session Logs — Classes Admin",
};

export default async function StaffClassesAttendancePage({
  params,
}: {
  params: Promise<{ domain: string }>;
}) {
  const { domain } = await params;
  const ctx = await requireTeacher(domain);

  return (
    <div className="rounded-2xl border border-line bg-surface overflow-hidden">
      <SessionHistoryTab companyId={ctx.company.id} />
    </div>
  );
}
