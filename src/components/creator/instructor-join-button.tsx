"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Video, Copy, Check } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { LiveStudio } from "@/components/live-studio/LiveStudio";
import { deterministicBookingRoomName } from "@/lib/live/jitsi-auth";

type Props = {
  bookingId: string;
  roomName?: string | null;
  sessionTitle: string;
  learnerName?: string | null;
  startsAt?: string | null;
  status?: string;
};

export function InstructorJoinButton({
  bookingId,
  sessionTitle,
  learnerName,
  status = "confirmed",
}: Props) {
  const [joined, setJoined] = useState(false);
  const [copied, setCopied] = useState(false);

  const canonicalRoomName = deterministicBookingRoomName(bookingId);
  const isConfirmed = status === "confirmed";

  function copyStudioLink() {
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    const url = `${origin}/live-sessions/${bookingId}/studio`;
    navigator.clipboard.writeText(url).then(() => {
      setCopied(true);
      toast.success("Session studio link copied");
      setTimeout(() => setCopied(false), 2000);
    });
  }

  if (joined) {
    return (
      <div className="fixed inset-0 z-50 flex flex-col bg-ink p-2 sm:p-4">
        <LiveStudio
          scope="booking"
          bookingId={bookingId}
          isInstructor={true}
          sessionTitle={sessionTitle}
          learnerName={learnerName}
          onLeave={() => setJoined(false)}
          className="h-full max-h-none"
        />
      </div>
    );
  }

  return (
    <div className="mt-3 flex flex-wrap items-center gap-2">
      <Button
        size="sm"
        disabled={!isConfirmed}
        onClick={() => setJoined(true)}
        className={cn(
          "rounded-xl gap-2 h-auto px-4 py-2 text-xs font-semibold text-white transition-all",
          isConfirmed
            ? "bg-brand hover:bg-brand-hover"
            : "bg-slate-400 cursor-not-allowed"
        )}
        title={
          isConfirmed
            ? `Open Live Studio (${canonicalRoomName})`
            : "Confirm the booking before opening the live studio"
        }
      >
        <Video className="h-3.5 w-3.5" />
        {isConfirmed ? "Join Live Studio" : "Confirm booking to join"}
      </Button>

      <button
        type="button"
        onClick={copyStudioLink}
        title="Copy studio link for learner"
        className="flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs text-slate-600 hover:text-ink hover:border-slate-300 transition-all h-auto"
      >
        {copied ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
        Copy Studio Link
      </button>
    </div>
  );
}
