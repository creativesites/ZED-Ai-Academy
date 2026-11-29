import test from "node:test";
import assert from "node:assert/strict";
import {
  deterministicBookingRoomName,
  deterministicLessonRoomName,
  evaluateBookingJitsiAccess,
} from "./jitsi-auth.ts";

const BASE_BOOKING = {
  id: "11111111-1111-4111-8111-111111111111",
  learner_id: "user_learner",
  instructor_id: "user_instructor",
  status: "confirmed",
  starts_at: "2026-11-29T10:00:00.000Z",
  ends_at: "2026-11-29T10:45:00.000Z",
};

test("denies missing booking (prevents arbitrary room minting)", () => {
  const res = evaluateBookingJitsiAccess({
    userId: "user_attacker",
    isSuperAdmin: false,
    booking: null,
  });
  assert.equal(res.ok, false);
});

test("denies non-participant even on confirmed booking", () => {
  const res = evaluateBookingJitsiAccess({
    userId: "user_other",
    isSuperAdmin: false,
    booking: BASE_BOOKING,
    nowMs: Date.parse("2026-11-29T10:05:00.000Z"),
  });
  assert.equal(res.ok, false);
});

test("denies unconfirmed booking for learner and instructor", () => {
  const res = evaluateBookingJitsiAccess({
    userId: "user_learner",
    isSuperAdmin: false,
    booking: { ...BASE_BOOKING, status: "requested" },
    nowMs: Date.parse("2026-11-29T10:05:00.000Z"),
  });
  assert.equal(res.ok, false);
});

test("denies joining more than 15 minutes before start", () => {
  const res = evaluateBookingJitsiAccess({
    userId: "user_learner",
    isSuperAdmin: false,
    booking: BASE_BOOKING,
    nowMs: Date.parse("2026-11-29T09:30:00.000Z"),
  });
  assert.equal(res.ok, false);
});

test("allows learner within join window as non-moderator with deterministic room", () => {
  const res = evaluateBookingJitsiAccess({
    userId: "user_learner",
    isSuperAdmin: false,
    booking: BASE_BOOKING,
    nowMs: Date.parse("2026-11-29T09:50:00.000Z"),
  });
  assert.deepEqual(res, {
    ok: true,
    isModerator: false,
    roomName: deterministicBookingRoomName(BASE_BOOKING.id),
  });
});

test("allows instructor within join window as moderator with matching deterministic room", () => {
  const res = evaluateBookingJitsiAccess({
    userId: "user_instructor",
    isSuperAdmin: false,
    booking: BASE_BOOKING,
    nowMs: Date.parse("2026-11-29T10:15:00.000Z"),
  });
  assert.deepEqual(res, {
    ok: true,
    isModerator: true,
    roomName: deterministicBookingRoomName(BASE_BOOKING.id),
  });
});

test("deterministicLessonRoomName produces clean room name", () => {
  assert.equal(
    deterministicLessonRoomName("abc-123"),
    "cs-lesson-abc-123"
  );
});
