import { NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/server";
import { BRAND } from "@/lib/brand";
import {
  buildBookingIcsContent,
  sendLiveEmailToUserId,
} from "@/lib/email/live-notifications";
import {
  DEFAULT_TIMEZONE,
  formatDateTimeInTimezone,
  getIsoWeekdayInTimezone,
} from "@/lib/time/weekdays";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function isAuthorizedCron(req: Request): boolean {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) {
    return process.env.NODE_ENV !== "production";
  }
  const authHeader = req.headers.get("authorization") || "";
  return authHeader === `Bearer ${secret}`;
}

export async function GET(req: Request) {
  if (!isAuthorizedCron(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = createServiceClient();
  const origin = process.env.NEXT_PUBLIC_APP_URL || BRAND.url;
  const now = new Date();
  const nowMs = now.getTime();
  const in25HoursIso = new Date(nowMs + 25 * 3_600_000).toISOString();

  let booking24hSent = 0;
  let booking15mSent = 0;
  let schedule15mSent = 0;

  // 1. Confirmed 1:1 bookings in the next 25h
  const { data: bookings } = await supabase
    .from("live_session_bookings")
    .select(
      "id, learner_id, instructor_id, starts_at, ends_at, timezone, reminder_24h_sent_at, reminder_15m_sent_at, live_session_services(title)"
    )
    .eq("status", "confirmed")
    .gte("starts_at", now.toISOString())
    .lte("starts_at", in25HoursIso);

  for (const b of (bookings || []) as any[]) {
    const startMs = new Date(b.starts_at).getTime();
    const diffMins = Math.round((startMs - nowMs) / 60_000);
    const serviceTitle = b.live_session_services?.title || "Live Session";
    const tz = b.timezone || DEFAULT_TIMEZONE;
    const formatted = formatDateTimeInTimezone(b.starts_at, tz);
    const joinUrl = `${origin}/live-sessions/${b.id}/studio`;
    const ics = {
      filename: `session-${b.id}.ics`,
      content: buildBookingIcsContent({
        uid: `booking-${b.id}`,
        title: serviceTitle,
        description: `Your CS Learn 1:1 live session (${formatted})`,
        startsAt: b.starts_at,
        endsAt: b.ends_at,
        joinUrl,
      }),
    };

    // 15-minute window (0..25 mins ahead)
    if (diffMins >= 0 && diffMins <= 25 && !b.reminder_15m_sent_at) {
      await Promise.all([
        supabase.from("notifications").insert([
          {
            user_id: b.learner_id,
            type: "live_session_reminder",
            title: `Starting in ${Math.max(1, diffMins)}m: ${serviceTitle}`,
            body: `Tap to run your mic check and enter the studio.`,
            data: { booking_id: b.id, url: `/live-sessions/${b.id}/studio` },
          },
          {
            user_id: b.instructor_id,
            type: "live_session_reminder",
            title: `Starting soon: ${serviceTitle}`,
            body: `Your booked live session begins in ${Math.max(1, diffMins)} minutes.`,
            data: { booking_id: b.id, url: `/live-sessions/${b.id}/studio` },
          },
        ] as any),
        sendLiveEmailToUserId({
          userId: b.learner_id,
          subject: `Starting soon: ${serviceTitle}`,
          title: `Your session starts in ${Math.max(1, diffMins)} minutes`,
          bodyText: `Your session "${serviceTitle}" starts at ${formatted}. Run a quick device check or toggle Data Saver when joining.`,
          ctaLabel: "Enter Live Studio",
          ctaUrl: joinUrl,
          icsAttachment: ics,
        }),
      ]);

      await (supabase as any)
        .from("live_session_bookings")
        .update({ reminder_15m_sent_at: new Date().toISOString() })
        .eq("id", b.id);
      booking15mSent++;
    } else if (diffMins > 25 && diffMins <= 24 * 60 + 30 && !b.reminder_24h_sent_at) {
      await Promise.all([
        supabase.from("notifications").insert({
          user_id: b.learner_id,
          type: "live_session_reminder",
          title: `Reminder: ${serviceTitle}`,
          body: `Scheduled for ${formatted}.`,
          data: { booking_id: b.id, url: `/live-sessions/${b.id}/studio` },
        } as any),
        sendLiveEmailToUserId({
          userId: b.learner_id,
          subject: `Reminder: ${serviceTitle} (${formatted})`,
          title: `Upcoming session tomorrow`,
          bodyText: `Your session "${serviceTitle}" is scheduled for ${formatted}. Add it to your calendar with the attached .ics invite.`,
          ctaLabel: "Open Live Studio",
          ctaUrl: joinUrl,
          icsAttachment: ics,
        }),
      ]);

      await (supabase as any)
        .from("live_session_bookings")
        .update({ reminder_24h_sent_at: new Date().toISOString() })
        .eq("id", b.id);
      booking24hSent++;
    }
  }

  // 2. Cohort & Recurring Class Schedules starting in next ~15 mins (CAT)
  const todayIsoWeekday = getIsoWeekdayInTimezone(DEFAULT_TIMEZONE, now);
  const nowParts = new Intl.DateTimeFormat("en-GB", {
    timeZone: DEFAULT_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  })
    .formatToParts(now)
    .reduce<Record<string, string>>((acc, p) => {
      acc[p.type] = p.value;
      return acc;
    }, {});
  const dateStamp = `${nowParts.year}-${nowParts.month}-${nowParts.day}`;
  const nowMinutes = Number(nowParts.hour || 0) * 60 + Number(nowParts.minute || 0);

  const { data: schedules } = await supabase
    .from("class_schedules")
    .select(
      "id, company_id, cohort_id:group_id, title, is_recurring, day_of_week, start_time_only, starts_at, companies!company_id(slug, name)"
    );

  // Classes a teacher called off in the app.
  const { data: calledOff } = await (supabase as any)
    .from("live_classes")
    .select("schedule_id")
    .eq("status", "off")
    .gte("starts_at", now.toISOString())
    .lte("starts_at", new Date(nowMs + 30 * 60_000).toISOString());
  const off = new Set((calledOff || []).map((c: any) => c.schedule_id));

  for (const s of (schedules || []) as any[]) {
    if (off.has(s.id)) continue;
    let startsSoon = false;
    let timeLabel = "";

    if (s.is_recurring !== false && Number(s.day_of_week) === todayIsoWeekday && s.start_time_only) {
      const [sh, sm] = String(s.start_time_only).split(":").map(Number);
      const startMins = (sh || 0) * 60 + (sm || 0);
      const diff = startMins - nowMinutes;
      if (diff >= 0 && diff <= 20) {
        startsSoon = true;
        timeLabel = String(s.start_time_only).slice(0, 5);
      }
    } else if (s.is_recurring === false && s.starts_at) {
      const diffMins = Math.round((new Date(s.starts_at).getTime() - nowMs) / 60_000);
      if (diffMins >= 0 && diffMins <= 20) {
        startsSoon = true;
        timeLabel = formatDateTimeInTimezone(s.starts_at, DEFAULT_TIMEZONE);
      }
    }

    if (!startsSoon) continue;

    const dispatchKey = `schedule:${s.id}:${dateStamp}`;
    const { data: existingDispatch, error: dispatchErr } = await (supabase as any)
      .from("live_reminder_dispatches")
      .select("id")
      .eq("dispatch_key", dispatchKey)
      .maybeSingle();

    if (dispatchErr || existingDispatch) continue;

    let studentIds: string[] = [];
    if (s.cohort_id) {
      const { data: gm } = await supabase
        .from("classroom_group_members")
        .select("profile_id")
        .eq("group_id", s.cohort_id);
      studentIds = (gm || []).map((r: any) => r.profile_id).filter(Boolean);
    } else {
      const { data: cm } = await supabase
        .from("company_members")
        .select("profile_id")
        .eq("company_id", s.company_id)
        .eq("status", "active");
      studentIds = (cm || []).map((r: any) => r.profile_id).filter(Boolean);
    }

    const companyObj = Array.isArray(s.companies) ? s.companies[0] : s.companies;
    const companySlug = companyObj?.slug || "academy";

    if (studentIds.length > 0) {
      const rows = studentIds.map((uid) => ({
        user_id: uid,
        type: "class_schedule",
        title: `Starting Soon: ${s.title}`,
        body: `Your class starts at ${timeLabel} (CAT). Enter the live classroom when ready.`,
        data: {
          company_id: s.company_id,
          schedule_id: s.id,
          url: `/academy/${companySlug}/classroom/live?scheduleId=${s.id}`,
        },
      }));
      await supabase.from("notifications").insert(rows as any);
      schedule15mSent += rows.length;
    }

    await (supabase as any).from("live_reminder_dispatches").insert({
      dispatch_key: dispatchKey,
      company_id: s.company_id,
      schedule_id: s.id,
    });
  }

  return NextResponse.json({
    ok: true,
    booking24hSent,
    booking15mSent,
    schedule15mSent,
  });
}
