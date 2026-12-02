import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarDays, Clock3, ShieldCheck, Users, Video, ArrowLeft } from "lucide-react";
import { requireMember } from "@/lib/tenants/context";
import { createClient } from "@/lib/supabase/server";
import { classroomPath } from "@/lib/routes";
import { DEFAULT_TIMEZONE, formatDateTimeInTimezone } from "@/lib/time/weekdays";
import { BrandProvider } from "@/components/shared/brand-provider";
import { LiveSessionStudioClient } from "@/components/live-sessions/live-session-studio-client";
import type { LiveSessionBooking } from "@/types/database";

export const metadata = { title: "Live Session Studio" };

type BookingWithRelations = LiveSessionBooking & {
  live_session_services: { title: string; description: string | null } | null;
};

export default async function AcademyLiveSessionStudioPage({
  params,
}: {
  params: Promise<{ domain: string; id: string }>;
}) {
  const { domain, id } = await params;
  const ctx = await requireMember(domain);

  const supabase = createClient();
  const { data: bookingRaw } = await supabase
    .from("live_session_bookings")
    .select("*, live_session_services(title, description)")
    .eq("id", id)
    .single();

  const booking = bookingRaw as unknown as BookingWithRelations | null;
  if (!booking) notFound();
  const isParticipant = booking.learner_id === ctx.userId || booking.instructor_id === ctx.userId;
  // Academy admins may only open bookings that belong to their own academy: the booking's course
  // is theirs or, for bookings without a course, its instructor is staff there.
  let adminOfThisBooking = false;
  if (!isParticipant && ctx.isAdmin) {
    if (booking.course_id) {
      const { data: course } = await supabase
        .from("courses")
        .select("id")
        .eq("id", booking.course_id)
        .eq("company_id", ctx.company.id)
        .maybeSingle();
      adminOfThisBooking = Boolean(course);
    } else {
      const { data: staff } = await supabase
        .from("company_members")
        .select("profile_id")
        .eq("company_id", ctx.company.id)
        .eq("profile_id", booking.instructor_id)
        .eq("status", "active")
        .in("role", ["company_admin", "teacher", "instructor"])
        .maybeSingle();
      adminOfThisBooking = Boolean(staff);
    }
  }
  if (!isParticipant && !adminOfThisBooking) {
    notFound();
  }

  const isInstructor = booking.instructor_id === ctx.userId || adminOfThisBooking;
  const nowMs = Date.now();
  const startsMs = new Date(booking.starts_at).getTime();
  const endsMs = new Date(booking.ends_at).getTime();
  const inWindow = nowMs >= startsMs - 15 * 60_000 && nowMs <= endsMs + 60 * 60_000;
  const canJoin = booking.status === "confirmed" && inWindow;

  return (
    <BrandProvider color={ctx.company.primary_color}>
      <main className="min-h-screen bg-canvas mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end border-b border-line pb-5">
          <div>
            <Link
              href={classroomPath(ctx.company.slug, "/schedule", ctx.basePath)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted hover:text-ink mb-2"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to {ctx.company.name} schedule</span>
            </Link>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-ink">
              {booking.live_session_services?.title ?? "1:1 Live Session"}
            </h1>
            {booking.live_session_services?.description && (
              <p className="mt-1.5 max-w-2xl text-sm text-muted">
                {booking.live_session_services.description}
              </p>
            )}
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-[0.75fr_1.25fr]">
          <aside className="space-y-4">
            <div className="rounded-2xl bg-ink p-6 text-white border border-white/10">
              <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-brand-text">
                <Video className="h-5 w-5" />
              </div>
              <p className="text-xs font-semibold uppercase tracking-wider text-brand-electric">
                Booking Status
              </p>
              <p className="mt-1 text-xl font-bold capitalize">
                {booking.status.replace(/_/g, " ")}
              </p>
            </div>

            <div className="rounded-2xl border border-line bg-surface p-5 space-y-3">
              <div className="flex gap-3 items-center text-sm font-medium text-ink">
                <CalendarDays className="h-4 w-4 text-brand-text shrink-0" />
                <span>
                  {formatDateTimeInTimezone(
                    booking.starts_at,
                    booking.timezone || DEFAULT_TIMEZONE
                  )}
                </span>
              </div>
              <div className="flex gap-3 items-center text-sm font-medium text-ink">
                <Clock3 className="h-4 w-4 text-brand-text shrink-0" />
                <span>{booking.timezone || DEFAULT_TIMEZONE}</span>
              </div>
              <div className="flex gap-3 items-center text-sm font-medium text-ink">
                <Users className="h-4 w-4 text-brand-text shrink-0" />
                <span>{isInstructor ? "1:1 Host" : "1:1 Private Coaching"}</span>
              </div>
            </div>

            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs text-emerald-800 space-y-1">
              <p className="font-semibold flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
                CS Learn Live Studio
              </p>
              <p className="text-emerald-700 leading-relaxed">
                Includes Data Saver mode, shared class board, Q&amp;A queue, and attendance logs.
              </p>
            </div>
          </aside>

          <section>
            <LiveSessionStudioClient
              bookingId={booking.id}
              canJoin={canJoin}
              isInstructor={isInstructor}
              startsAt={booking.starts_at}
              endsAt={booking.ends_at}
              title={booking.live_session_services?.title ?? "1:1 Live Session"}
            />
          </section>
        </div>
      </main>
    </BrandProvider>
  );
}
