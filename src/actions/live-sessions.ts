"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@clerk/nextjs/server";
import { createClient } from "@/lib/supabase/server";
import { getLiveSessionSlots } from "@/lib/live-sessions/slots";
import { deterministicBookingRoomName } from "@/lib/live/jitsi-auth";
import { DEFAULT_TIMEZONE, formatDateTimeInTimezone } from "@/lib/time/weekdays";
import { BRAND } from "@/lib/brand";
import {
  buildBookingIcsContent,
  sendLiveEmailToUserId,
} from "@/lib/email/live-notifications";

function readString(formData: FormData, key: string, fallback = "") {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : fallback;
}

function readNumber(formData: FormData, key: string, fallback: number) {
  const str = readString(formData, key);
  if (!str) return fallback;
  const value = Number(str);
  return Number.isFinite(value) ? value : fallback;
}

/**
 * Authorizes any platform instructor/super_admin OR any active academy owner/company_admin/teacher.
 * Fixes the P0 bug where company_admins & tenant teachers got "Unauthorized" on /academy/[domain]/admin/live-sessions.
 */
async function requireLiveSessionStaff() {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");

  const supabase = createClient();
  const [{ data: profile }, { data: staffMembership }, { data: ownedCompany }] = await Promise.all([
    supabase.from("profiles").select("role").eq("id", userId).maybeSingle(),
    supabase
      .from("company_members")
      .select("company_id, role")
      .eq("profile_id", userId)
      .eq("status", "active")
      .in("role", ["company_admin", "teacher", "instructor"])
      .limit(1)
      .maybeSingle(),
    supabase
      .from("companies")
      .select("id")
      .eq("admin_id", userId)
      .limit(1)
      .maybeSingle(),
  ]);

  const isGlobalStaff = Boolean(profile && ["instructor", "super_admin"].includes(profile.role));
  const isTenantStaff = Boolean(staffMembership || ownedCompany);

  if (!isGlobalStaff && !isTenantStaff) {
    throw new Error("Unauthorized");
  }

  return { userId, isSuperAdmin: profile?.role === "super_admin", supabase };
}

async function requireLearner() {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");
  return { userId, supabase: createClient() };
}

async function revalidateLivePathsForCourse(
  supabase: ReturnType<typeof createClient>,
  courseId?: string | null
) {
  revalidatePath("/creator/live-sessions");
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/schedule");

  if (!courseId) return;
  const { data: courseRow } = await (supabase.from("courses") as any)
    .select("slug, companies(slug)")
    .eq("id", courseId)
    .maybeSingle();

  if (courseRow?.slug) {
    revalidatePath(`/courses/${courseRow.slug}/learn`);
  }
  const comp = Array.isArray((courseRow as any)?.companies)
    ? (courseRow as any).companies[0]
    : (courseRow as any)?.companies;
  if (comp?.slug) {
    revalidatePath(`/academy/${comp.slug}/admin/live-sessions`);
    revalidatePath(`/academy/${comp.slug}/admin/live`);
    revalidatePath(`/academy/${comp.slug}/classroom/schedule`);
  }
}

export async function getInstructorLiveSessionServices() {
  const { userId, supabase } = await requireLiveSessionStaff();
  const { data, error } = await supabase
    .from("live_session_services")
    .select("id, title, is_active")
    .eq("instructor_id", userId)
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);
  return data;
}

export async function createLiveSessionService(formData: FormData) {
  const { userId, supabase } = await requireLiveSessionStaff();
  const courseId = readString(formData, "course_id");
  const lessonId = readString(formData, "lesson_id");
  const title = readString(formData, "title");

  if (!title) throw new Error("Service title is required");

  const companyId = readString(formData, "company_id");

  const insertPayload: Record<string, any> = {
    instructor_id: userId,
    course_id: courseId || null,
    lesson_id: lessonId || null,
    title,
    description: readString(formData, "description") || null,
    duration_minutes: readNumber(formData, "duration_minutes", 30),
    buffer_before_minutes: readNumber(formData, "buffer_before_minutes", 0),
    buffer_after_minutes: readNumber(formData, "buffer_after_minutes", 0),
    min_notice_hours: readNumber(formData, "min_notice_hours", 12),
    max_booking_days: readNumber(formData, "max_booking_days", 30),
    requires_instructor_confirmation: formData.get("requires_instructor_confirmation") !== "false",
    is_active: true,
  };
  if (companyId) insertPayload.company_id = companyId;

  let { error } = await supabase.from("live_session_services").insert(insertPayload as any);
  if (error && companyId && error.message?.includes("company_id")) {
    delete insertPayload.company_id;
    const retry = await supabase.from("live_session_services").insert(insertPayload as any);
    error = retry.error;
  }

  if (error) throw new Error(error.message);
  await revalidateLivePathsForCourse(supabase, courseId || null);
}

export async function updateLiveSessionServiceStatus(serviceId: string, isActive: boolean) {
  const { userId, supabase } = await requireLiveSessionStaff();

  const { data: updated, error } = await supabase
    .from("live_session_services")
    .update({ is_active: isActive })
    .eq("id", serviceId)
    .eq("instructor_id", userId)
    .select("course_id")
    .maybeSingle();

  if (error) throw new Error(error.message);
  await revalidateLivePathsForCourse(supabase, updated?.course_id);
}

export async function createAvailabilityRule(formData: FormData) {
  const { userId, supabase } = await requireLiveSessionStaff();
  const weekday = readNumber(formData, "weekday", -1);
  const startTime = readString(formData, "start_time");
  const endTime = readString(formData, "end_time");

  if (weekday < 0 || weekday > 6) throw new Error("Choose a weekday");
  if (!startTime || !endTime) throw new Error("Start and end time are required");

  const { error } = await supabase.from("instructor_availability_rules").insert({
    instructor_id: userId,
    weekday,
    start_time: startTime,
    end_time: endTime,
    timezone: readString(formData, "timezone", DEFAULT_TIMEZONE),
    is_active: true,
  });

  if (error) throw new Error(error.message);
  revalidatePath("/creator/live-sessions");
  revalidatePath("/academy", "layout");
}

export async function deleteAvailabilityRule(ruleId: string) {
  const { userId, supabase } = await requireLiveSessionStaff();

  const { error } = await supabase
    .from("instructor_availability_rules")
    .delete()
    .eq("id", ruleId)
    .eq("instructor_id", userId);

  if (error) throw new Error(error.message);
  revalidatePath("/creator/live-sessions");
  revalidatePath("/academy", "layout");
}

export async function requestLiveSessionBooking(formData: FormData) {
  const { userId, supabase } = await requireLearner();
  const serviceId = readString(formData, "service_id");
  const startsAt = readString(formData, "starts_at");
  const endsAt = readString(formData, "ends_at");
  const timezone = readString(formData, "timezone", DEFAULT_TIMEZONE);

  if (!serviceId || !startsAt || !endsAt) throw new Error("Choose a valid slot");

  const { service, days } = await getLiveSessionSlots(supabase, serviceId, {
    from: startsAt.slice(0, 10),
    to: startsAt.slice(0, 10),
    timezone,
  });

  const stillAvailable = days
    .flatMap((day) => day.slots)
    .some((slot) => slot.starts_at === startsAt && slot.ends_at === endsAt);

  if (!stillAvailable) throw new Error("That slot is no longer available");

  const status = service.requires_instructor_confirmation ? "requested" : "confirmed";
  const now = new Date().toISOString();

  const formCourseId = readString(formData, "course_id") || null;
  const formLessonId = readString(formData, "lesson_id") || null;

  const { data: booking, error } = await supabase
    .from("live_session_bookings")
    .insert({
      service_id: serviceId,
      course_id: service.course_id ?? formCourseId,
      lesson_id: service.lesson_id ?? formLessonId,
      instructor_id: service.instructor_id,
      learner_id: userId,
      status,
      starts_at: startsAt,
      ends_at: endsAt,
      timezone,
      learner_notes: readString(formData, "learner_notes") || null,
      confirmed_at: status === "confirmed" ? now : null,
    })
    .select("id")
    .single();

  if (error) throw new Error(error.message);

  await supabase.from("live_session_events").insert({
    booking_id: booking.id,
    actor_id: userId,
    event_type: "booking_requested",
    metadata: { status, studio_provider: "jitsi_jaas", room_name: deterministicBookingRoomName(booking.id) },
  });

  // Notify instructor in-app & via transactional email if enabled
  try {
    const formattedTime = formatDateTimeInTimezone(startsAt, timezone);
    const origin = process.env.NEXT_PUBLIC_APP_URL || BRAND.url;
    await Promise.all([
      supabase.from("notifications").insert({
        user_id: service.instructor_id,
        type: "live_session_booking",
        title: `New Session Request: ${service.title}`,
        body: `Requested for ${formattedTime}. Review and confirm in Live Sessions.`,
        data: {
          booking_id: booking.id,
          url: "/creator/live-sessions",
        },
      } as any),
      sendLiveEmailToUserId({
        userId: service.instructor_id,
        subject: `New Live Session Request: ${service.title}`,
        title: `New booking request (${formattedTime})`,
        bodyText: `A learner requested "${service.title}" for ${formattedTime}. Open Live Sessions to confirm or adjust the booking.`,
        ctaLabel: "Review Booking Request",
        ctaUrl: `${origin}/creator/live-sessions`,
      }),
    ]);
  } catch (err) {
    console.warn("Booking notification failed:", err);
  }

  await revalidateLivePathsForCourse(supabase, service.course_id ?? formCourseId);
  revalidatePath(`/live-sessions/${serviceId}/book`);
}

export async function confirmLiveSessionBooking(bookingId: string) {
  const { userId, isSuperAdmin, supabase } = await requireLiveSessionStaff();
  const now = new Date().toISOString();

  let bookingQuery = supabase
    .from("live_session_bookings")
    .select("*")
    .eq("id", bookingId);
  if (!isSuperAdmin) {
    bookingQuery = bookingQuery.eq("instructor_id", userId);
  }

  const { data: booking } = await bookingQuery.maybeSingle();
  if (!booking) throw new Error("Booking not found");

  const { data: service } = await supabase
    .from("live_session_services")
    .select("title, duration_minutes")
    .eq("id", booking.service_id)
    .maybeSingle();

  const { error } = await supabase
    .from("live_session_bookings")
    .update({ status: "confirmed", confirmed_at: now, declined_at: null })
    .eq("id", bookingId);

  if (error) throw new Error(error.message);

  const canonicalRoom = deterministicBookingRoomName(booking.id);

  await supabase.from("live_session_events").insert([
    {
      booking_id: bookingId,
      actor_id: userId,
      event_type: "jitsi_studio_ready",
      metadata: { provider: "jitsi_jaas", room_name: canonicalRoom },
    },
    {
      booking_id: bookingId,
      actor_id: userId,
      event_type: "booking_confirmed",
      metadata: {},
    },
  ]);

  // Notify learner in-app & email with .ics calendar invite
  try {
    const origin = process.env.NEXT_PUBLIC_APP_URL || BRAND.url;
    const joinUrl = `${origin}/live-sessions/${bookingId}/studio`;
    const formatted = formatDateTimeInTimezone(booking.starts_at, booking.timezone);
    const ics = {
      filename: `session-${bookingId}.ics`,
      content: buildBookingIcsContent({
        uid: `booking-${bookingId}`,
        title: service?.title || "Live Session",
        description: `CS Learn Live Studio session on ${formatted}`,
        startsAt: booking.starts_at,
        endsAt: booking.ends_at,
        joinUrl,
      }),
    };

    await Promise.all([
      supabase.from("notifications").insert({
        user_id: booking.learner_id,
        type: "live_session_confirmed",
        title: `Session Confirmed: ${service?.title || "Live Session"}`,
        body: `Your live session is confirmed for ${formatted}.`,
        data: {
          booking_id: bookingId,
          url: `/live-sessions/${bookingId}/studio`,
        },
      } as any),
      sendLiveEmailToUserId({
        userId: booking.learner_id,
        subject: `Confirmed: ${service?.title || "Live Session"} (${formatted})`,
        title: `Your session is confirmed`,
        bodyText: `Your 1-on-1 live session "${service?.title || "Live Session"}" is confirmed for ${formatted}. Attach the .ics file to save it to your calendar.`,
        ctaLabel: "Open Live Studio",
        ctaUrl: joinUrl,
        icsAttachment: ics,
      }),
    ]);
  } catch (err) {
    console.warn("Confirmation notification failed:", err);
  }

  await revalidateLivePathsForCourse(supabase, booking.course_id);
  revalidatePath(`/live-sessions/${bookingId}/studio`);
}

export async function declineLiveSessionBooking(bookingId: string) {
  const { userId, isSuperAdmin, supabase } = await requireLiveSessionStaff();
  const now = new Date().toISOString();

  let q = supabase
    .from("live_session_bookings")
    .update({ status: "declined", declined_at: now })
    .eq("id", bookingId);
  if (!isSuperAdmin) {
    q = q.eq("instructor_id", userId);
  }

  const { data: updated, error } = await q.select("learner_id, course_id, starts_at, timezone").maybeSingle();
  if (error || !updated) throw new Error(error?.message || "Booking not found");

  await supabase.from("live_session_events").insert({
    booking_id: bookingId,
    actor_id: userId,
    event_type: "booking_declined",
  });

  try {
    await supabase.from("notifications").insert({
      user_id: updated.learner_id,
      type: "live_session_declined",
      title: "Live Session Request Declined",
      body: `Your requested slot on ${formatDateTimeInTimezone(updated.starts_at, updated.timezone)} was declined. Please choose another time.`,
      data: { booking_id: bookingId },
    } as any);
  } catch {}

  await revalidateLivePathsForCourse(supabase, updated.course_id);
}

export async function cancelLiveSessionBooking(bookingId: string, reason?: string) {
  const { userId, supabase } = await requireLearner();
  const now = new Date().toISOString();

  const { data: booking } = await supabase
    .from("live_session_bookings")
    .select("id, learner_id, instructor_id, course_id, starts_at, timezone")
    .eq("id", bookingId)
    .maybeSingle();

  if (!booking || (booking.learner_id !== userId && booking.instructor_id !== userId)) {
    throw new Error("Booking not found");
  }

  const nextStatus = booking.instructor_id === userId ? "cancelled_by_instructor" : "cancelled_by_learner";

  const { error } = await supabase
    .from("live_session_bookings")
    .update({ status: nextStatus, cancelled_at: now })
    .eq("id", bookingId);

  if (error) throw new Error(error.message);

  await supabase.from("live_session_events").insert({
    booking_id: bookingId,
    actor_id: userId,
    event_type: "booking_cancelled",
    metadata: { status: nextStatus, reason: reason || null },
  });

  const recipientId = booking.instructor_id === userId ? booking.learner_id : booking.instructor_id;
  try {
    await supabase.from("notifications").insert({
      user_id: recipientId,
      type: "live_session_cancelled",
      title: "Live Session Cancelled",
      body: `The session scheduled for ${formatDateTimeInTimezone(booking.starts_at, booking.timezone)} has been cancelled.`,
      data: { booking_id: bookingId },
    } as any);
  } catch {}

  await revalidateLivePathsForCourse(supabase, booking.course_id);
  revalidatePath(`/live-sessions/${bookingId}/studio`);
}

export async function rescheduleLiveSessionBooking(formData: FormData) {
  const { userId, supabase } = await requireLearner();
  const bookingId = readString(formData, "booking_id");
  const startsAt = readString(formData, "starts_at");
  const endsAt = readString(formData, "ends_at");
  const timezone = readString(formData, "timezone", DEFAULT_TIMEZONE);

  if (!bookingId || !startsAt || !endsAt) {
    throw new Error("Booking ID and new slot are required");
  }

  const { data: existingRaw } = await supabase
    .from("live_session_bookings")
    .select("id, service_id, learner_id, instructor_id, course_id, live_session_services(title, requires_instructor_confirmation)")
    .eq("id", bookingId)
    .maybeSingle();

  const existing = existingRaw as any;
  if (!existing || (existing.learner_id !== userId && existing.instructor_id !== userId)) {
    throw new Error("Booking not found");
  }

  const { service, days } = await getLiveSessionSlots(supabase, existing.service_id, {
    from: startsAt.slice(0, 10),
    to: startsAt.slice(0, 10),
    timezone,
  });

  const stillAvailable = days
    .flatMap((d) => d.slots)
    .some((s) => s.starts_at === startsAt && s.ends_at === endsAt);

  if (!stillAvailable) {
    throw new Error("That rescheduled time slot is no longer available");
  }

  const isHost = existing.instructor_id === userId;
  const nextStatus = isHost
    ? "confirmed"
    : service.requires_instructor_confirmation
    ? "reschedule_requested"
    : "confirmed";

  const updatePayload: Record<string, any> = {
    starts_at: startsAt,
    ends_at: endsAt,
    timezone,
    status: nextStatus,
    confirmed_at: nextStatus === "confirmed" ? new Date().toISOString() : null,
  };

  let { error } = await supabase
    .from("live_session_bookings")
    .update({
      ...updatePayload,
      reminder_24h_sent_at: null,
      reminder_15m_sent_at: null,
    } as any)
    .eq("id", bookingId);

  if (error && error.message?.includes("reminder_")) {
    const retry = await supabase
      .from("live_session_bookings")
      .update(updatePayload as any)
      .eq("id", bookingId);
    error = retry.error;
  }

  if (error) throw new Error(error.message);

  await supabase.from("live_session_events").insert({
    booking_id: bookingId,
    actor_id: userId,
    event_type: "booking_rescheduled",
    metadata: { starts_at: startsAt, ends_at: endsAt, status: nextStatus },
  });

  const counterpartyId = isHost ? existing.learner_id : existing.instructor_id;
  const formatted = formatDateTimeInTimezone(startsAt, timezone);
  try {
    const origin = process.env.NEXT_PUBLIC_APP_URL || BRAND.url;
    await Promise.all([
      supabase.from("notifications").insert({
        user_id: counterpartyId,
        type: "live_session_rescheduled",
        title: `Session Rescheduled: ${service.title}`,
        body: `Updated time: ${formatted}.`,
        data: { booking_id: bookingId, url: `/live-sessions/${bookingId}/studio` },
      } as any),
      sendLiveEmailToUserId({
        userId: counterpartyId,
        subject: `Session Rescheduled: ${service.title} (${formatted})`,
        title: `New session time: ${formatted}`,
        bodyText: `The booking for "${service.title}" was moved to ${formatted}.`,
        ctaLabel: "View Session Details",
        ctaUrl: `${origin}/live-sessions/${bookingId}/studio`,
      }),
    ]);
  } catch {}

  await revalidateLivePathsForCourse(supabase, existing.course_id);
  revalidatePath(`/live-sessions/${bookingId}/studio`);
}

export async function completeLiveSessionBooking(bookingId: string, outcome: "completed" | "no_show" = "completed") {
  const { userId, isSuperAdmin, supabase } = await requireLiveSessionStaff();
  const now = new Date().toISOString();

  let q = supabase
    .from("live_session_bookings")
    .update({
      status: outcome,
      completed_at: outcome === "completed" ? now : null,
    })
    .eq("id", bookingId);
  if (!isSuperAdmin) {
    q = q.eq("instructor_id", userId);
  }

  const { data: updated, error } = await q.select("course_id").maybeSingle();
  if (error || !updated) throw new Error(error?.message || "Booking not found");

  await supabase.from("live_session_events").insert({
    booking_id: bookingId,
    actor_id: userId,
    event_type: outcome === "completed" ? "session_completed" : "session_no_show",
  });

  await revalidateLivePathsForCourse(supabase, updated.course_id);
  revalidatePath(`/live-sessions/${bookingId}/studio`);
}

export async function startLiveSessionAttendance(bookingId: string) {
  const { userId, supabase } = await requireLearner();

  const { data: booking } = await supabase
    .from("live_session_bookings")
    .select("id, learner_id, instructor_id, status, starts_at, ends_at")
    .eq("id", bookingId)
    .single();

  if (!booking || (booking.learner_id !== userId && booking.instructor_id !== userId)) {
    throw new Error("Unauthorized");
  }

  const now = Date.now();
  const allowedStart = new Date(booking.starts_at).getTime() - 15 * 60_000;
  const allowedEnd = new Date(booking.ends_at).getTime() + 60 * 60_000;
  if (booking.status !== "confirmed" || now < allowedStart || now > allowedEnd) {
    throw new Error("Session is outside the attendance window");
  }

  const role = booking.instructor_id === userId ? "instructor" : "learner";
  const { data, error } = await supabase
    .from("live_session_attendance")
    .insert({
      booking_id: bookingId,
      user_id: userId,
      role,
      client_metadata: { source: "web_studio" },
    })
    .select("id")
    .single();

  if (error) throw new Error(error.message);
  return data.id;
}

export async function endLiveSessionAttendance(attendanceId: string) {
  const { userId, supabase } = await requireLearner();
  const leftAt = new Date();

  const { data: attendance } = await supabase
    .from("live_session_attendance")
    .select("joined_at")
    .eq("id", attendanceId)
    .eq("user_id", userId)
    .single();

  if (!attendance) return;

  const durationSeconds = Math.max(0, Math.round((leftAt.getTime() - new Date(attendance.joined_at).getTime()) / 1000));
  await supabase
    .from("live_session_attendance")
    .update({
      left_at: leftAt.toISOString(),
      duration_seconds: durationSeconds,
    })
    .eq("id", attendanceId)
    .eq("user_id", userId);
}
