import Link from "next/link";
import { Video, CalendarDays } from "lucide-react";
import { requireMember } from "@/lib/tenants/context";
import { createClient } from "@/lib/supabase/server";
import { academyPath } from "@/lib/routes";
import { DEFAULT_TIMEZONE, formatDateTimeInTimezone } from "@/lib/time/weekdays";
import { PageHeader } from "@/components/app/page-header";
import { StatusBadge } from "@/components/app/status-badge";
import { TimetableTab } from "@/components/classroom/TimetableTab";

export const metadata = {
  title: "Class Schedule — Classroom",
};

export default async function ClassroomSchedulePage({
  params,
}: {
  params: Promise<{ domain: string }>;
}) {
  const { domain } = await params;
  const ctx = await requireMember(domain);

  const supabase = createClient();
  const { data: myBookings } = await supabase
    .from("live_session_bookings")
    .select("id, starts_at, ends_at, timezone, status, live_session_services(title)")
    .eq("learner_id", ctx.userId)
    .in("status", ["requested", "confirmed", "reschedule_requested"])
    .gte("ends_at", new Date().toISOString())
    .order("starts_at", { ascending: true })
    .limit(6);

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      <PageHeader
        eyebrow={ctx.company.name}
        title="Class Schedule"
        description="Recurring cohort classes, upcoming workshops, and your 1:1 coaching bookings."
      />

      {myBookings && myBookings.length > 0 && (
        <section className="rounded-2xl border border-line bg-surface p-5 sm:p-6 space-y-3">
          <div className="flex items-center gap-2">
            <CalendarDays className="h-4 w-4 text-brand-text" />
            <h2 className="text-base font-bold text-ink">Your 1:1 Coaching Bookings</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {myBookings.map((b: any) => {
              const svc = Array.isArray(b.live_session_services)
                ? b.live_session_services[0]
                : b.live_session_services;
              return (
                <div
                  key={b.id}
                  className="rounded-xl border border-line bg-canvas p-4 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold text-ink truncate">
                        {svc?.title || "1:1 Live Session"}
                      </p>
                      <StatusBadge status={b.status} />
                    </div>
                    <p className="text-xs text-muted">
                      {formatDateTimeInTimezone(b.starts_at, b.timezone || DEFAULT_TIMEZONE)}
                    </p>
                  </div>
                  <Link
                    href={academyPath(ctx.company.slug, `/live/${b.id}/studio`, ctx.basePath)}
                    className="shrink-0 inline-flex items-center gap-1.5 rounded-lg bg-brand px-3 py-2 text-xs font-semibold text-white hover:bg-brand-hover"
                  >
                    <Video className="h-3.5 w-3.5" />
                    Studio
                  </Link>
                </div>
              );
            })}
          </div>
        </section>
      )}

      <div className="rounded-2xl border border-line bg-surface overflow-hidden">
        <TimetableTab
          companyId={ctx.company.id}
          companySlug={ctx.company.slug}
          isAdminOrInstructor={false}
        />
      </div>
    </div>
  );
}
