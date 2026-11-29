"use client";

import { useState, useEffect } from "react";
import {
  Video,
  Loader2,
  AlertCircle,
  Wifi,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  toggleClassroomSession,
  getCompanySessionState,
  getClassSchedules,
} from "@/actions/classroom";
import { getPreClassAiPulse, type PreClassPulse } from "@/actions/live-studio-tools";
import { useSupabaseRealtimeClient } from "@/hooks/use-supabase-realtime";
import { LiveStudio } from "@/components/live-studio/LiveStudio";
import {
  StudioGreenRoom,
  type StudioJoinPreferences,
} from "@/components/live-sessions/device-test-modal";

interface LiveSessionTabProps {
  companyId: string;
  isAdminOrInstructor: boolean;
  companySlug: string;
  activeCohortId?: string | null;
  cohorts?: any[];
  initialScheduleId?: string | null;
}

export function LiveSessionTab({
  companyId,
  isAdminOrInstructor,
  companySlug,
  activeCohortId = null,
  cohorts = [],
  initialScheduleId = null,
}: LiveSessionTabProps) {
  const { client: realtimeClient, ready: isRealtimeReady } = useSupabaseRealtimeClient();

  const [loading, setLoading] = useState(true);
  const [isSessionActive, setIsSessionActive] = useState(false);
  const [hasJoined, setHasJoined] = useState(false);
  const [isInitializing, setIsInitializing] = useState(false);
  const [isEnding, setIsEnding] = useState(false);
  const [roomName, setRoomName] = useState<string | null>(null);
  const [activeScheduleId, setActiveScheduleId] = useState<string | null>(
    initialScheduleId || null
  );
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [schedules, setSchedules] = useState<any[]>([]);
  const [selectedScheduleId, setSelectedScheduleId] = useState<string | null>(
    initialScheduleId || null
  );
  const [showGreenRoom, setShowGreenRoom] = useState(false);
  const [joinPrefs, setJoinPrefs] = useState<StudioJoinPreferences | null>(null);
  const [aiPulse, setAiPulse] = useState<PreClassPulse | null>(null);

  // Sync session state & schedule choices
  useEffect(() => {
    let mounted = true;

    async function loadInitialData() {
      try {
        setLoading(true);
        const state = await getCompanySessionState(companyId, activeCohortId);
        if (!mounted) return;

        setIsSessionActive(state.is_session_active);
        setRoomName(state.active_room_name);
        setActiveScheduleId(state.active_schedule_id || initialScheduleId || null);
        setActiveSessionId(state.active_session_id);

        const [schs, pulse] = await Promise.all([
          getClassSchedules(companyId),
          isAdminOrInstructor
            ? getPreClassAiPulse(companyId).catch(() => null)
            : Promise.resolve(null),
        ]);
        if (mounted) {
          setSchedules(schs || []);
          setAiPulse(pulse);
        }
      } catch (err) {
        console.error("Error loading live classroom state:", err);
      } finally {
        if (mounted) setLoading(false);
      }
    }

    void loadInitialData();

    return () => {
      mounted = false;
    };
  }, [companyId, activeCohortId, initialScheduleId]);

  // Authenticated Realtime updates for session start / end
  useEffect(() => {
    if (!realtimeClient || !isRealtimeReady) return;

    const isCohortScoped = Boolean(activeCohortId && activeCohortId !== "all");
    const targetTable = isCohortScoped ? "classroom_groups" : "companies";
    const targetFilter = isCohortScoped ? `id=eq.${activeCohortId}` : `id=eq.${companyId}`;

    const channel = realtimeClient
      .channel(`classroom-session-${activeCohortId || companyId}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: targetTable,
          filter: targetFilter,
        },
        (payload: any) => {
          const next = payload.new || {};
          setIsSessionActive(Boolean(next.is_session_active));
          setRoomName(next.active_room_name || null);
          setActiveScheduleId(next.active_schedule_id || null);
          setActiveSessionId(next.active_session_id || null);

          if (!next.is_session_active) {
            setHasJoined(false);
          }
        }
      )
      .subscribe();

    return () => {
      realtimeClient.removeChannel(channel);
    };
  }, [realtimeClient, isRealtimeReady, companyId, activeCohortId]);

  async function handleStartSession(prefs?: StudioJoinPreferences) {
    setIsInitializing(true);
    setError(null);
    if (prefs) setJoinPrefs(prefs);

    try {
      const generatedRoom = `classroom-${companySlug}-${Math.random().toString(36).slice(2, 7)}`;
      const toggleRes = await toggleClassroomSession(
        companyId,
        companySlug,
        true,
        generatedRoom,
        selectedScheduleId,
        activeCohortId
      );

      setRoomName(generatedRoom);
      setActiveScheduleId(selectedScheduleId);
      if (toggleRes?.activeSessionId) {
        setActiveSessionId(toggleRes.activeSessionId);
      }
      setIsSessionActive(true);
      setHasJoined(true);
      toast.success("Live classroom started");
    } catch (err: any) {
      setError(err.message || "Failed to start live session");
      toast.error("Failed to start live session");
      await toggleClassroomSession(
        companyId,
        companySlug,
        false,
        null,
        null,
        activeCohortId
      ).catch(() => null);
    } finally {
      setIsInitializing(false);
    }
  }

  function handleJoinSession(prefs?: StudioJoinPreferences) {
    if (!roomName && !isSessionActive) {
      toast.error("No active classroom session found");
      return;
    }
    if (prefs) setJoinPrefs(prefs);
    setHasJoined(true);
  }

  async function handleEndSession() {
    setIsEnding(true);
    try {
      await toggleClassroomSession(
        companyId,
        companySlug,
        false,
        null,
        null,
        activeCohortId
      );
      setHasJoined(false);
      setIsSessionActive(false);
      setRoomName(null);
      setActiveSessionId(null);
      toast.success("Live class ended for everyone");
    } catch {
      toast.error("Failed to end session cleanly");
    } finally {
      setIsEnding(false);
    }
  }

  const activeSchedule = schedules.find(
    (s) => s.id === (activeScheduleId || selectedScheduleId)
  );
  const activeCohort = cohorts.find((c) => c.id === activeCohortId);
  const sessionTitle =
    activeSchedule?.title ||
    (activeCohort ? `${activeCohort.name} Live Class` : "Live Academy Class");

  if (loading) {
    return (
      <div className="flex min-h-[420px] items-center justify-center p-8">
        <Loader2 className="h-8 w-8 animate-spin text-brand-text" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-[400px] flex-col items-center justify-center p-8 text-center">
        <div className="h-14 w-14 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center mb-4">
          <AlertCircle className="h-7 w-7" />
        </div>
        <h2 className="text-xl font-bold text-ink">Unable to Start Session</h2>
        <p className="mt-1.5 text-sm text-muted max-w-sm">{error}</p>
        <Button
          variant="outline"
          className="mt-5 rounded-xl border-line"
          onClick={() => setError(null)}
        >
          Try Again
        </Button>
      </div>
    );
  }

  if (!isSessionActive && !isAdminOrInstructor) {
    return (
      <div className="flex min-h-[420px] flex-col items-center justify-center p-6 text-center bg-canvas rounded-2xl border border-line">
        <div className="mb-4 h-14 w-14 rounded-2xl bg-white shadow-xs border border-line flex items-center justify-center">
          <Video className="h-6 w-6 text-slate-400" />
        </div>
        <h2 className="text-xl font-bold text-ink tracking-tight">Classroom Is Waiting</h2>
        <p className="mt-1.5 text-xs sm:text-sm text-muted max-w-sm leading-relaxed">
          Your instructor hasn&apos;t started {activeCohort ? activeCohort.name : "this class"} yet. This page updates automatically when they go live.
        </p>
      </div>
    );
  }

  if (!hasJoined) {
    return (
      <div className="flex min-h-[460px] flex-col items-center justify-center p-4 lg:p-8">
        <div className="max-w-md w-full bg-white rounded-2xl p-6 sm:p-8 shadow-sm border border-line text-center">
          <div className="mb-4 flex h-14 w-14 mx-auto items-center justify-center rounded-2xl bg-brand-soft text-brand-text">
            <Video className="h-7 w-7" />
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-ink tracking-tight">
            {isAdminOrInstructor && !isSessionActive ? "Go Live with Your Class" : "Join Live Class"}
          </h2>
          <p className="mt-1.5 text-xs sm:text-sm text-muted">
            {activeCohort ? `Cohort: ${activeCohort.name}` : "All academy members"}
          </p>

          {isAdminOrInstructor && !isSessionActive && (
            <div className="my-5 text-left">
              <label className="text-[11px] font-bold uppercase tracking-wider text-muted mb-1.5 block">
                Link to Timetable Subject
              </label>
              <select
                className="w-full h-10 px-3 rounded-xl border border-line bg-slate-50 text-xs font-medium text-ink focus:outline-none focus:ring-2 focus:ring-brand/20"
                value={selectedScheduleId || ""}
                onChange={(e) => setSelectedScheduleId(e.target.value || null)}
              >
                <option value="">Ad-hoc / Open Class Session</option>
                {schedules.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.title}
                  </option>
                ))}
              </select>
            </div>
          )}

          {isAdminOrInstructor && !isSessionActive && aiPulse && (
            <div className="mb-5 rounded-xl border border-brand/20 bg-brand-soft/60 p-3.5 text-left space-y-1.5">
              <p className="text-[11px] font-bold text-brand-text flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5" />
                Pre-Class AI Pulse
              </p>
              <p className="text-xs text-ink leading-relaxed">{aiPulse.summary}</p>
              {aiPulse.weakTopics.length > 0 && (
                <div className="flex flex-wrap gap-1 pt-0.5">
                  {aiPulse.weakTopics.map((topic) => (
                    <span
                      key={topic}
                      className="rounded-md bg-white px-2 py-0.5 text-[10px] font-semibold text-ink border border-line"
                    >
                      {topic}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="mt-5 flex flex-wrap items-center justify-center gap-3 text-[11px] font-medium text-muted">
            <span className="inline-flex items-center gap-1">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
              Role-scoped JWT
            </span>
            <span className="inline-flex items-center gap-1">
              <Wifi className="h-3.5 w-3.5 text-brand-text" />
              Data Saver available
            </span>
          </div>

          <div className="mt-6 flex flex-col gap-2.5">
            <Button
              onClick={() =>
                isAdminOrInstructor && !isSessionActive
                  ? handleStartSession()
                  : handleJoinSession()
              }
              disabled={isInitializing}
              className="w-full h-11 rounded-xl bg-brand text-white font-semibold text-sm hover:bg-brand-hover"
            >
              {isInitializing ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : isAdminOrInstructor && !isSessionActive ? (
                "Start Class Now"
              ) : (
                "Enter Live Classroom"
              )}
            </Button>

            <Button
              type="button"
              variant="outline"
              onClick={() => setShowGreenRoom(true)}
              className="w-full h-10 rounded-xl border-line text-ink hover:border-brand text-xs font-semibold"
            >
              Check Camera, Mic & Data Saver
            </Button>
          </div>

          <StudioGreenRoom
            open={showGreenRoom}
            onOpenChange={setShowGreenRoom}
            onConfirmJoin={(prefs) => {
              if (isAdminOrInstructor && !isSessionActive) {
                void handleStartSession(prefs);
              } else {
                handleJoinSession(prefs);
              }
            }}
            sessionTitle={sessionTitle}
          />
        </div>
      </div>
    );
  }

  return (
    <LiveStudio
      scope="classroom"
      companyId={companyId}
      companySlug={companySlug}
      cohortId={activeCohortId}
      sessionId={activeSessionId}
      scheduleId={activeScheduleId}
      sessionTitle={sessionTitle}
      subtitle={
        activeCohort
          ? `${activeCohort.name} • Live Classroom`
          : "Live Academy Classroom"
      }
      isInstructor={isAdminOrInstructor}
      initialPreferences={joinPrefs}
      onEndSession={isAdminOrInstructor ? handleEndSession : undefined}
      isEndingSession={isEnding}
      onLeave={() => setHasJoined(false)}
    />
  );
}
