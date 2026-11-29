export const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function sanitizeRoomName(raw: string): string {
  const cleaned = raw.trim().replace(/[^a-zA-Z0-9_-]/g, "");
  if (!cleaned) {
    throw new Error("Invalid room name.");
  }
  return cleaned;
}

export function deterministicBookingRoomName(bookingId: string): string {
  return sanitizeRoomName(`cs-booking-${bookingId}`);
}

export function deterministicLessonRoomName(lessonId: string): string {
  return sanitizeRoomName(`cs-lesson-${lessonId}`);
}

export type BookingAuthInput = {
  userId: string;
  isSuperAdmin: boolean;
  booking: {
    id: string;
    learner_id: string;
    instructor_id: string;
    status: string;
    starts_at: string;
    ends_at: string;
  } | null;
  nowMs?: number;
};

export type BookingAuthResult =
  | { ok: true; isModerator: boolean; roomName: string }
  | { ok: false; error: string };

/**
 * Pure authorization check for booking-scoped Jitsi tokens.
 * Enforces participant membership, `confirmed` status, join window, and deterministic room name.
 */
export function evaluateBookingJitsiAccess(input: BookingAuthInput): BookingAuthResult {
  const { userId, isSuperAdmin, booking, nowMs = Date.now() } = input;

  if (!booking) {
    return { ok: false, error: "Live session booking not found." };
  }

  const isParticipant =
    booking.learner_id === userId ||
    booking.instructor_id === userId ||
    isSuperAdmin;

  if (!isParticipant) {
    return { ok: false, error: "You are not a participant in this live session." };
  }

  if (booking.status !== "confirmed" && !isSuperAdmin) {
    return { ok: false, error: "This session must be confirmed before joining the studio." };
  }

  const startsAtMs = new Date(booking.starts_at).getTime();
  const endsAtMs = new Date(booking.ends_at).getTime();
  const allowedStart = startsAtMs - 15 * 60_000;
  const allowedEnd = endsAtMs + 60 * 60_000;

  if (!isSuperAdmin && (!Number.isFinite(startsAtMs) || !Number.isFinite(endsAtMs) || nowMs < allowedStart || nowMs > allowedEnd)) {
    return { ok: false, error: "Studio opens 15 minutes before your scheduled session time." };
  }

  const isModerator = booking.instructor_id === userId || isSuperAdmin;
  return {
    ok: true,
    isModerator,
    roomName: deterministicBookingRoomName(booking.id),
  };
}
