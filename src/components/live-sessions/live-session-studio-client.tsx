"use client";

import { useState } from "react";
import { Video, Sparkles, ShieldCheck, Calendar, Download, Wifi } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LiveStudio } from "@/components/live-studio/LiveStudio";
import {
  StudioGreenRoom,
  type StudioJoinPreferences,
} from "@/components/live-sessions/device-test-modal";
import { downloadIcsFile, getGoogleCalendarUrl } from "@/lib/calendar/calendar-export";

type LiveSessionStudioClientProps = {
  bookingId: string;
  canJoin: boolean;
  isInstructor?: boolean;
  startsAt?: string;
  endsAt?: string;
  title?: string;
};

export function LiveSessionStudioClient({
  bookingId,
  canJoin,
  isInstructor = false,
  startsAt,
  endsAt,
  title = "Live Session Studio",
}: LiveSessionStudioClientProps) {
  const [inStudio, setInStudio] = useState(false);
  const [showGreenRoom, setShowGreenRoom] = useState(false);
  const [joinPrefs, setJoinPrefs] = useState<StudioJoinPreferences | null>(null);

  function handleConfirmGreenRoom(prefs: StudioJoinPreferences) {
    setJoinPrefs(prefs);
    setInStudio(true);
  }

  const handleGoogleCalendar = () => {
    if (!startsAt || !endsAt) return;
    const url = getGoogleCalendarUrl({
      title,
      startsAt,
      endsAt,
      description: "CS Learn Live Interactive Studio Session",
    });
    window.open(url, "_blank");
  };

  const handleDownloadIcs = () => {
    if (!startsAt || !endsAt) return;
    downloadIcsFile({
      title,
      startsAt,
      endsAt,
      description: "CS Learn Live Interactive Studio Session",
    });
  };

  if (inStudio) {
    return (
      <LiveStudio
        scope="booking"
        bookingId={bookingId}
        isInstructor={isInstructor}
        sessionTitle={title}
        initialPreferences={joinPrefs}
        onLeave={() => setInStudio(false)}
      />
    );
  }

  return (
    <div className="rounded-2xl border border-line bg-white p-8 lg:p-10 text-center shadow-sm">
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-soft text-brand-text mb-5">
        <Video className="h-8 w-8" />
      </div>

      <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-soft text-brand-text text-xs font-semibold mb-3">
        <Sparkles className="h-3.5 w-3.5" />
        CS Learn Live Studio
      </div>

      <h2 className="text-2xl sm:text-3xl font-bold text-ink tracking-tight">
        Ready for Your Session
      </h2>
      <p className="mx-auto mt-2.5 max-w-xl text-slate-600 leading-relaxed text-sm sm:text-base">
        Check your camera and microphone, or enable Data Saver mode for low-bandwidth networks before entering the live room.
      </p>

      <div className="my-7 grid grid-cols-1 sm:grid-cols-3 gap-3 max-w-lg mx-auto">
        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 text-xs font-semibold text-ink flex flex-col items-center gap-1.5">
          <ShieldCheck className="h-5 w-5 text-emerald-600" />
          <span>Encrypted WebRTC</span>
        </div>
        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 text-xs font-semibold text-ink flex flex-col items-center gap-1.5">
          <Wifi className="h-5 w-5 text-brand-text" />
          <span>Data Saver Ready</span>
        </div>
        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 text-xs font-semibold text-ink flex flex-col items-center gap-1.5">
          <Sparkles className="h-5 w-5 text-amber-500" />
          <span>Notes, Q&A & Roll Call</span>
        </div>
      </div>

      {startsAt && endsAt && (
        <div className="mb-7 flex flex-wrap items-center justify-center gap-2.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleGoogleCalendar}
            className="rounded-xl border-slate-200 text-slate-700 hover:border-brand text-xs font-semibold gap-2"
          >
            <Calendar className="h-4 w-4 text-brand-text" />
            Add to Google Calendar
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleDownloadIcs}
            className="rounded-xl border-slate-200 text-slate-700 hover:border-brand text-xs font-semibold gap-2"
          >
            <Download className="h-4 w-4 text-brand-text" />
            Download .ics Calendar File
          </Button>
        </div>
      )}

      <Button
        onClick={() => setShowGreenRoom(true)}
        disabled={!canJoin}
        className="rounded-xl bg-brand hover:bg-brand-hover px-8 py-6 text-white font-bold text-base shadow-sm transition-all"
      >
        {canJoin ? "Test Devices & Enter Studio" : "Studio Opens Near Session Time"}
      </Button>

      {!canJoin && (
        <p className="mt-3.5 text-xs font-medium text-slate-500">
          Sessions open 15 minutes before the scheduled start time.
        </p>
      )}

      <StudioGreenRoom
        open={showGreenRoom}
        onOpenChange={setShowGreenRoom}
        onConfirmJoin={handleConfirmGreenRoom}
        sessionTitle={title}
      />
    </div>
  );
}
