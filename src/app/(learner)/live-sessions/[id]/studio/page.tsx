import { auth } from "@clerk/nextjs/server";
import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { CalendarDays, Clock3, Users, Video, ShieldCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { LiveSessionStudioClient } from "@/components/live-sessions/live-session-studio-client";
import type { LiveSessionBooking } from "@/types/database";

export const metadata = { title: "Live Session Studio" };

type PageProps = {
  params: Promise<{ id: string }>;
};

type BookingWithRelations = LiveSessionBooking & {
  live_session_services: { title: string; description: string | null } | null;
};

function formatDateTime(startsAt: string, endsAt: string, timezone: string) {
  const start = new Intl.DateTimeFormat("en", {
    timeZone: timezone,
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(startsAt));
  const end = new Intl.DateTimeFormat("en", {
    timeZone: timezone,
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(endsAt));
  return `${start} - ${end}`;
}

export default async function LiveSessionStudioPage({ params }: PageProps) {
  const { userId } = await auth();
  if (!userId) redirect("/sign-in");

  const { id } = await params;
  const supabase = createClient();
  const { data: bookingRaw } = await supabase
    .from("live_session_bookings")
    .select("*, live_session_services(title, description)")
    .eq("id", id)
    .single();

  const booking = bookingRaw as unknown as BookingWithRelations | null;
  if (!booking) notFound();
  if (booking.learner_id !== userId && booking.instructor_id !== userId) notFound();

  const isInstructor = booking.instructor_id === userId;
  const nowMs = Date.now();
  const startsMs = new Date(booking.starts_at).getTime();
  const endsMs = new Date(booking.ends_at).getTime();
  const inWindow = nowMs >= startsMs - 15 * 60_000 && nowMs <= endsMs + 60 * 60_000;
  const canJoin = booking.status === "confirmed" && inWindow;

  return (
    <main className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <p className="text-xs font-semibold text-brand-text">Live Session Studio</p>
          <h1 className="mt-1.5 text-2xl sm:text-3xl font-bold tracking-tight text-ink">
            {booking.live_session_services?.title ?? "Live Session"}
          </h1>
          {booking.live_session_services?.description && (
            <p className="mt-2 max-w-2xl text-sm text-slate-600">{booking.live_session_services.description}</p>
          )}
        </div>
        <Link href="/dashboard" className="text-sm font-semibold text-ink hover:text-brand-text">
          Back to academies
        </Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-[0.75fr_1.25fr]">
        <aside className="space-y-4">
          <div className="rounded-2xl bg-ink p-6 text-white border border-white/10">
            <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 text-brand-text">
              <Video className="h-5 w-5" />
            </div>
            <p className="text-xs font-semibold uppercase tracking-wider text-brand-electric">Status</p>
            <p className="mt-1.5 text-xl font-bold capitalize">{booking.status.replace(/_/g, " ")}</p>
          </div>

          <div className="rounded-2xl border border-line bg-white p-5 space-y-3.5">
            <div className="flex gap-3 items-center">
              <CalendarDays className="h-4 w-4 text-brand-text shrink-0" />
              <p className="text-sm font-medium text-charcoal">{formatDateTime(booking.starts_at, booking.ends_at, booking.timezone)}</p>
            </div>
            <div className="flex gap-3 items-center">
              <Clock3 className="h-4 w-4 text-brand-text shrink-0" />
              <p className="text-sm font-medium text-charcoal">{booking.timezone}</p>
            </div>
            <div className="flex gap-3 items-center">
              <Users className="h-4 w-4 text-brand-text shrink-0" />
              <p className="text-sm font-medium text-charcoal">
                {isInstructor ? "1-on-1 Coaching (Host)" : "1-on-1 Private Session"}
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-5">
            <div className="flex items-center gap-2 text-emerald-800 font-semibold text-sm">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              <span>CS Learn Live Studio</span>
            </div>
            <p className="mt-1.5 text-xs text-emerald-700 leading-relaxed">
              Encrypted WebRTC classroom with data-saver audio mode, live shared notes, Q&amp;A queue, and attendance tracking.
            </p>
          </div>

          {booking.learner_notes && (
            <div className="rounded-2xl border border-line bg-white p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Learner goals</p>
              <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-slate-700">{booking.learner_notes}</p>
            </div>
          )}
        </aside>

        <section>
          <LiveSessionStudioClient
            bookingId={booking.id}
            canJoin={canJoin}
            isInstructor={isInstructor}
            startsAt={booking.starts_at}
            endsAt={booking.ends_at}
            title={booking.live_session_services?.title ?? "Live Session"}
          />
        </section>
      </div>
    </main>
  );
}
