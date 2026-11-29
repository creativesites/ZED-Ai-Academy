"use client";

import { LiveStudio } from "@/components/live-studio/LiveStudio";

type LiveSessionRoomProps = {
  bookingId: string;
  roomName?: string;
  isInstructor?: boolean;
  sessionTitle?: string;
  learnerName?: string | null;
  onLeave?: () => void;
};

/**
 * Compatibility wrapper around unified `<LiveStudio scope="booking" />`.
 */
export function LiveSessionRoom({
  bookingId,
  isInstructor = false,
  sessionTitle = "Live Session Studio",
  learnerName,
  onLeave,
}: LiveSessionRoomProps) {
  return (
    <LiveStudio
      scope="booking"
      bookingId={bookingId}
      isInstructor={isInstructor}
      sessionTitle={sessionTitle}
      learnerName={learnerName}
      onLeave={onLeave}
    />
  );
}
