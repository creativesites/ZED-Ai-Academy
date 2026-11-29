import { requireTeacher } from "@/lib/tenants/context";
import { getClassSchedules } from "@/actions/classroom";
import { TimetableCalendar } from "@/components/tenant/admin/TimetableCalendar";
import { TimetableTab } from "@/components/classroom/TimetableTab";
import { WhatsAppAlertButton } from "@/components/classroom/WhatsAppAlertButton";

export const metadata = {
  title: "Schedule & Timetable — Classes Admin",
};

export default async function StaffClassesSchedulePage({
  params,
}: {
  params: Promise<{ domain: string }>;
}) {
  const { domain } = await params;
  const ctx = await requireTeacher(domain);
  const schedules = await getClassSchedules(ctx.company.id).catch(() => []);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-ink">Weekly Timetable &amp; Live Links</h2>
          <p className="text-xs text-muted">
            Create recurring subjects or one-off workshops and share schedule alerts with your cohorts.
          </p>
        </div>
        <WhatsAppAlertButton
          companyName={ctx.company.name}
          companySlug={ctx.company.slug}
          schedules={schedules}
        />
      </div>

      <TimetableCalendar schedules={schedules} companySlug={ctx.company.slug} />

      <div className="rounded-2xl border border-line bg-surface overflow-hidden">
        <TimetableTab
          companyId={ctx.company.id}
          companySlug={ctx.company.slug}
          isAdminOrInstructor={true}
        />
      </div>
    </div>
  );
}
