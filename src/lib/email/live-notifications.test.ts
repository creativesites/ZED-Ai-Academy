import test from "node:test";
import assert from "node:assert/strict";
import { buildBookingIcsContent } from "./ics-builder.ts";

test("buildBookingIcsContent generates valid RFC 5545 VEVENT invite", () => {
  const ics = buildBookingIcsContent({
    uid: "booking-123",
    title: "Code Review, 1:1 Session",
    description: "Bring repo link\nNotes ready",
    startsAt: "2026-12-01T10:00:00.000Z",
    endsAt: "2026-12-01T10:45:00.000Z",
    joinUrl: "https://learn.creativesites.site/live-sessions/123/studio",
  });

  assert.match(ics, /^BEGIN:VCALENDAR/);
  assert.match(ics, /BEGIN:VEVENT/);
  assert.match(ics, /UID:booking-123@learn\.creativesites\.site/);
  assert.match(ics, /DTSTART:20261201T100000Z/);
  assert.match(ics, /DTEND:20261201T104500Z/);
  assert.match(ics, /SUMMARY:Code Review\\, 1:1 Session/);
  assert.match(ics, /END:VEVENT/);
  assert.match(ics, /END:VCALENDAR$/);
});
