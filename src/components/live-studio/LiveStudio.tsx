"use client";

import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { JaaSMeeting } from "@jitsi/react-sdk";
import { useAuth, useUser } from "@clerk/nextjs";
import {
  Loader2,
  LogOut,
  Video,
  Copy,
  Check,
  ShieldCheck,
  Clock,
  FileText,
  HelpCircle,
  Hand,
  Settings2,
  X,
  Send,
  BarChart3,
  UserCheck,
  Wifi,
  ThumbsUp,
  CheckCircle2,
  Plus,
  Power,
  Users,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import { generateJitsiToken, type JitsiTokenRequest } from "@/actions/jitsi";
import { startLiveSessionAttendance, endLiveSessionAttendance } from "@/actions/live-sessions";
import {
  getCompanyStudents,
  getGroupMembers,
  getSessionAttendance,
  markAttendance,
  markAutoAttendance,
} from "@/actions/classroom";
import {
  askSessionQuestion,
  closeClassroomPoll,
  createClassroomPoll,
  generateAiPollsFromWeakSpots,
  getStudioToolsState,
  markSessionQuestionAnswered,
  saveSessionSharedNotes,
  toggleUpvoteSessionQuestion,
  voteClassroomPoll,
  type StudioPoll,
  type StudioQuestion,
} from "@/actions/live-studio-tools";
import { useSupabaseRealtimeClient } from "@/hooks/use-supabase-realtime";
import { BRAND_COLORS } from "@/lib/brand";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import {
  StudioGreenRoom,
  type StudioJoinPreferences,
} from "@/components/live-sessions/device-test-modal";

export type LiveStudioProps = {
  scope: "classroom" | "booking" | "lesson";
  companyId?: string;
  companySlug?: string;
  cohortId?: string | null;
  sessionId?: string | null;
  scheduleId?: string | null;
  bookingId?: string;
  courseId?: string;
  lessonId?: string;
  sessionTitle: string;
  subtitle?: string;
  isInstructor?: boolean;
  learnerName?: string | null;
  onEndSession?: () => Promise<void> | void;
  isEndingSession?: boolean;
  onLeave?: () => void;
  initialPreferences?: StudioJoinPreferences | null;
  className?: string;
};

type StudioPanel = "none" | "notes" | "qa" | "polls" | "attendance";

type PresenceParticipant = {
  userId: string;
  userName: string;
  isInstructor: boolean;
  handRaised: boolean;
};

const DEFAULT_PREFS: StudioJoinPreferences = {
  audioDeviceId: "",
  videoDeviceId: "",
  startAudioMuted: false,
  startVideoMuted: false,
  dataSaverMode: false,
};

function formatDuration(totalSecs: number): string {
  const mins = Math.floor(totalSecs / 60);
  const secs = totalSecs % 60;
  return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
}

export function LiveStudio({
  scope,
  companyId,
  companySlug = "academy",
  cohortId,
  sessionId,
  scheduleId,
  bookingId,
  courseId,
  lessonId,
  sessionTitle,
  subtitle,
  isInstructor = false,
  learnerName,
  onEndSession,
  isEndingSession = false,
  onLeave,
  initialPreferences,
  className,
}: LiveStudioProps) {
  const { userId } = useAuth();
  const { user } = useUser();
  const { client: realtimeClient, ready: isRealtimeReady } = useSupabaseRealtimeClient();

  const [prefs, setPrefs] = useState<StudioJoinPreferences>(
    initialPreferences || DEFAULT_PREFS
  );
  const [jwt, setJwt] = useState<string | null>(null);
  const [appId, setAppId] = useState<string | null>(null);
  const [resolvedRoomName, setResolvedRoomName] = useState<string>("");
  const [serverIsModerator, setServerIsModerator] = useState<boolean>(isInstructor);
  const [attendanceId, setAttendanceId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [sessionSeconds, setSessionSeconds] = useState(0);

  // Interactive panels & synced tools state
  const [activePanel, setActivePanel] = useState<StudioPanel>("none");
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const [showGreenRoom, setShowGreenRoom] = useState(false);

  const [sharedNotes, setSharedNotes] = useState<string>("");
  const [savingNotes, setSavingNotes] = useState(false);
  const [polls, setPolls] = useState<StudioPoll[]>([]);
  const [questions, setQuestions] = useState<StudioQuestion[]>([]);
  const [newQuestionInput, setNewQuestionInput] = useState("");
  const [submittingQuestion, setSubmittingQuestion] = useState(false);

  // Poll composer (staff)
  const [showNewPoll, setShowNewPoll] = useState(false);
  const [pollQuestion, setPollQuestion] = useState("");
  const [pollOptionsText, setPollOptionsText] = useState("Yes\nNo");
  const [creatingPoll, setCreatingPoll] = useState(false);
  const [generatingAiPolls, setGeneratingAiPolls] = useState(false);

  // Hand raise & Presence
  const [handRaised, setHandRaised] = useState(false);
  const [presenceList, setPresenceList] = useState<PresenceParticipant[]>([]);

  // Classroom attendance roster (staff only when scope === "classroom")
  const [roster, setRoster] = useState<any[]>([]);
  const [attendanceRows, setAttendanceRows] = useState<any[]>([]);
  const [markingStudentId, setMarkingStudentId] = useState<string | null>(null);

  const jitsiApiRef = useRef<any>(null);
  const channelRef = useRef<any>(null);
  const attendanceEndedRef = useRef(false);
  const attendanceIdRef = useRef<string | null>(null);

  const displayName = useMemo(() => {
    if (learnerName) return learnerName;
    if (user?.fullName) return user.fullName;
    if (user?.firstName) return user.firstName;
    return serverIsModerator ? "Instructor" : "Learner";
  }, [learnerName, user, serverIsModerator]);

  const effectiveModerator = isInstructor || serverIsModerator;

  const refreshToolsState = useCallback(
    async (roomKeyOverride?: string) => {
      const targetRoom = roomKeyOverride || resolvedRoomName;
      if (!targetRoom) return;
      try {
        const state = await getStudioToolsState({
          roomKey: targetRoom,
          companyId,
          sessionId,
          bookingId,
          courseId,
        });
        setSharedNotes((prev) => state.sharedNotes || prev);
        setPolls(state.polls);
        setQuestions(state.questions);
      } catch (err) {
        console.warn("Studio tools refresh notice:", err);
      }
    },
    [resolvedRoomName, companyId, sessionId, bookingId, courseId]
  );

  // Duration timer
  useEffect(() => {
    const interval = setInterval(() => {
      setSessionSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  // Initialize Jitsi token, attendance & initial tools state
  useEffect(() => {
    let mounted = true;

    async function initSession() {
      try {
        setLoading(true);
        setError(null);

        let tokenReq: JitsiTokenRequest;
        if (scope === "classroom") {
          if (!companyId) throw new Error("Missing academy ID for classroom session");
          tokenReq = {
            scope: "classroom",
            companyId,
            cohortId: cohortId || null,
          };
        } else if (scope === "booking") {
          if (!bookingId) throw new Error("Missing booking ID for studio session");
          tokenReq = { scope: "booking", bookingId };
        } else {
          if (!courseId || !lessonId) {
            throw new Error("Missing course or lesson context for live block");
          }
          tokenReq = { scope: "lesson", courseId, lessonId };
        }

        const result = await generateJitsiToken(tokenReq);
        if (!result.success) {
          throw new Error(result.error || "Failed to generate secure room token");
        }

        if (!mounted) return;
        setJwt(result.token);
        setAppId(result.appId);
        setResolvedRoomName(result.roomName);
        setServerIsModerator(result.isModerator);

        // Booking 1:1 attendance
        if (scope === "booking" && bookingId) {
          try {
            const attId = await startLiveSessionAttendance(bookingId);
            if (mounted && attId) {
              setAttendanceId(attId);
              attendanceIdRef.current = attId;
              attendanceEndedRef.current = false;
            }
          } catch (attErr) {
            console.warn("Booking attendance notice:", attErr);
          }
        }

        // Classroom cohort auto-attendance for students
        if (scope === "classroom" && companyId && sessionId && !result.isModerator) {
          try {
            await markAutoAttendance(
              companyId,
              sessionId,
              scheduleId || null
            );
          } catch (attErr) {
            console.warn("Classroom attendance notice:", attErr);
          }
        }

        // Classroom roster for staff
        if (scope === "classroom" && companyId && result.isModerator) {
          try {
            const isCohortScoped = Boolean(cohortId && cohortId !== "all");
            const [studentsData, attData] = await Promise.all([
              isCohortScoped ? getGroupMembers(cohortId!, companyId) : getCompanyStudents(companyId),
              getSessionAttendance(
                companyId,
                scheduleId || null,
                sessionId || undefined
              ),
            ]);
            const normalizedRoster = isCohortScoped
              ? (studentsData || []).map((m: any) => ({
                  id: m.profile_id || m.id,
                  full_name: m.profiles?.full_name || m.full_name || "Student",
                  email: m.profiles?.email || "",
                }))
              : studentsData || [];
            if (mounted) {
              setRoster(normalizedRoster);
              setAttendanceRows(attData || []);
            }
          } catch (rosterErr) {
            console.warn("Roster load notice:", rosterErr);
          }
        }

        // Initial tools state
        try {
          const tools = await getStudioToolsState({
            roomKey: result.roomName,
            companyId,
            sessionId,
            bookingId,
            courseId,
          });
          if (mounted) {
            setSharedNotes(
              tools.sharedNotes ||
                "// Shared Class Board\n// Formulas, code snippets, links, and key takeaways appear here.\n"
            );
            setPolls(tools.polls);
            setQuestions(tools.questions);
          }
        } catch (toolsErr) {
          console.warn("Tools load notice:", toolsErr);
        }
      } catch (err) {
        if (mounted) {
          setError(err instanceof Error ? err.message : "Failed to connect to live studio");
        }
      } finally {
        if (mounted) setLoading(false);
      }
    }

    initSession();

    return () => {
      mounted = false;
    };
  }, [scope, companyId, cohortId, sessionId, scheduleId, bookingId, courseId, lessonId]);

  const finishBookingAttendance = useCallback(async () => {
    const id = attendanceIdRef.current || attendanceId;
    if (!id || attendanceEndedRef.current) return;
    attendanceEndedRef.current = true;
    try {
      await endLiveSessionAttendance(id);
    } catch (e) {
      console.warn("Error closing booking attendance:", e);
    }
  }, [attendanceId]);

  // Close 1:1 attendance cleanly on tab close / unmount
  useEffect(() => {
    const onPageHide = () => {
      void finishBookingAttendance();
    };
    window.addEventListener("pagehide", onPageHide);
    return () => {
      window.removeEventListener("pagehide", onPageHide);
      void finishBookingAttendance();
    };
  }, [finishBookingAttendance]);

  // Authenticated Supabase Realtime channel (Presence + Broadcast + postgres_changes)
  useEffect(() => {
    if (!realtimeClient || !isRealtimeReady || !resolvedRoomName) return;

    const topic = `live-studio:${resolvedRoomName}`;
    const channel = realtimeClient.channel(topic, {
      config: {
        presence: { key: userId || displayName },
      },
    });
    channelRef.current = channel;

    const syncPresenceState = () => {
      const state = channel.presenceState() as Record<string, PresenceParticipant[]>;
      const list: PresenceParticipant[] = [];
      Object.values(state).forEach((entries) => {
        if (Array.isArray(entries) && entries[0]) {
          list.push(entries[0]);
        }
      });
      setPresenceList(list);
    };

    channel
      .on("presence", { event: "sync" }, syncPresenceState)
      .on("broadcast", { event: "notes_update" }, ({ payload }) => {
        if (typeof payload?.sharedNotes === "string") {
          setSharedNotes(payload.sharedNotes);
        }
      })
      .on("broadcast", { event: "tools_refresh" }, () => {
        void refreshToolsState();
      });

    if (companyId) {
      channel
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "classroom_polls",
            filter: `company_id=eq.${companyId}`,
          },
          () => void refreshToolsState()
        )
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "classroom_poll_votes",
          },
          () => void refreshToolsState()
        )
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "classroom_session_questions",
            filter: `room_key=eq.${resolvedRoomName}`,
          },
          () => void refreshToolsState()
        );
    }

    channel.subscribe(async (status) => {
      if (status === "SUBSCRIBED" && userId) {
        await channel.track({
          userId,
          userName: displayName,
          isInstructor: effectiveModerator,
          handRaised,
        });
      }
    });

    return () => {
      channelRef.current = null;
      realtimeClient.removeChannel(channel);
    };
  }, [
    realtimeClient,
    isRealtimeReady,
    resolvedRoomName,
    companyId,
    userId,
    displayName,
    effectiveModerator,
    refreshToolsState,
  ]);

  // Keep presence updated when handRaised changes
  useEffect(() => {
    if (!channelRef.current || !userId) return;
    channelRef.current
      .track({
        userId,
        userName: displayName,
        isInstructor: effectiveModerator,
        handRaised,
      })
      .catch(() => {});
  }, [handRaised, userId, displayName, effectiveModerator]);

  const handleLeave = async () => {
    await finishBookingAttendance();
    if (onLeave) onLeave();
  };

  const broadcastToolsRefresh = () => {
    channelRef.current
      ?.send({
        type: "broadcast",
        event: "tools_refresh",
        payload: {},
      })
      .catch(() => {});
  };

  const copyRoomLink = () => {
    navigator.clipboard.writeText(window.location.href).then(() => {
      setCopied(true);
      toast.success("Classroom link copied to clipboard");
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const toggleHandRaise = () => {
    const next = !handRaised;
    setHandRaised(next);
    try {
      jitsiApiRef.current?.executeCommand?.("toggleRaiseHand");
    } catch {
      // ignore if external API not yet ready
    }
    if (next) toast.info("Hand raised — instructor notified");
  };

  const handleToggleDataSaverRuntime = () => {
    const next = !prefs.dataSaverMode;
    setPrefs((prev) => ({
      ...prev,
      dataSaverMode: next,
      startVideoMuted: next ? true : prev.startVideoMuted,
    }));
    try {
      jitsiApiRef.current?.executeCommand?.("setVideoQuality", next ? 240 : 720);
      if (next) {
        jitsiApiRef.current?.executeCommand?.("toggleVideo");
      }
    } catch {
      // safe fallback
    }
    toast.success(next ? "Data Saver enabled (low bandwidth mode)" : "Standard HD video restored");
  };

  const handleApplyGreenRoomPrefs = (nextPrefs: StudioJoinPreferences) => {
    setPrefs(nextPrefs);
    try {
      if (nextPrefs.audioDeviceId) {
        jitsiApiRef.current?.setAudioInputDevice?.(undefined, nextPrefs.audioDeviceId);
      }
      if (nextPrefs.videoDeviceId && !nextPrefs.dataSaverMode) {
        jitsiApiRef.current?.setVideoInputDevice?.(undefined, nextPrefs.videoDeviceId);
      }
      jitsiApiRef.current?.executeCommand?.(
        "setVideoQuality",
        nextPrefs.dataSaverMode ? 240 : 720
      );
    } catch {
      // ignore device switch warnings
    }
    toast.success("Audio, video & bandwidth settings updated");
  };

  const handleNotesChange = (value: string) => {
    setSharedNotes(value);
    channelRef.current
      ?.send({
        type: "broadcast",
        event: "notes_update",
        payload: { sharedNotes: value },
      })
      .catch(() => {});
  };

  const handleSaveNotes = async () => {
    if (!companyId || !sessionId) {
      toast.success("Notes synced live with participants");
      return;
    }
    setSavingNotes(true);
    try {
      const res = await saveSessionSharedNotes({
        companyId,
        sessionId,
        sharedNotes,
      });
      toast.success(res.saved ? "Class board saved to session" : "Synced live to room");
    } catch (err: any) {
      toast.error(err.message || "Could not save class board");
    } finally {
      setSavingNotes(false);
    }
  };

  const handleCreatePoll = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyId) return;
    const options = pollOptionsText
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);
    if (!pollQuestion.trim() || options.length < 2) {
      toast.error("Enter a question and at least 2 options (one per line)");
      return;
    }
    setCreatingPoll(true);
    try {
      const created = await createClassroomPoll({
        companyId,
        cohortId: cohortId && cohortId !== "all" ? cohortId : null,
        sessionId,
        question: pollQuestion.trim(),
        options,
      });
      setPolls((prev) => [created, ...prev]);
      setPollQuestion("");
      setPollOptionsText("Yes\nNo");
      setShowNewPoll(false);
      broadcastToolsRefresh();
      toast.success("Live poll launched");
    } catch (err: any) {
      toast.error(err.message || "Failed to launch poll");
    } finally {
      setCreatingPoll(false);
    }
  };

  const handleGenerateAiPolls = async () => {
    if (!companyId) return;
    setGeneratingAiPolls(true);
    try {
      const created = await generateAiPollsFromWeakSpots({
        companyId,
        cohortId,
        sessionId,
        topicHint: sessionTitle,
      });
      if (created.length > 0) {
        setPolls((prev) => [...created, ...prev]);
        broadcastToolsRefresh();
        toast.success(`Generated ${created.length} AI comprehension polls`);
      } else {
        toast.error("Could not generate polls for this topic");
      }
    } catch (err: any) {
      toast.error(err.message || "AI poll generation failed");
    } finally {
      setGeneratingAiPolls(false);
    }
  };

  const handleVotePoll = async (pollId: string, option: string) => {
    if (!companyId) return;
    try {
      await voteClassroomPoll({ companyId, pollId, selectedOption: option });
      await refreshToolsState();
      broadcastToolsRefresh();
      toast.success("Vote recorded");
    } catch (err: any) {
      toast.error(err.message || "Could not submit vote");
    }
  };

  const handleClosePoll = async (pollId: string) => {
    if (!companyId) return;
    try {
      await closeClassroomPoll({ companyId, pollId });
      await refreshToolsState();
      broadcastToolsRefresh();
    } catch (err: any) {
      toast.error(err.message || "Could not close poll");
    }
  };

  const handleAskQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = newQuestionInput.trim();
    if (!text || !resolvedRoomName) return;
    setSubmittingQuestion(true);
    try {
      const saved = await askSessionQuestion({
        roomKey: resolvedRoomName,
        companyId,
        bookingId,
        courseId,
        question: text,
      });
      if (saved) {
        setQuestions((prev) => [saved, ...prev]);
        broadcastToolsRefresh();
      } else {
        // Fallback when migration table hasn't been created yet
        setQuestions((prev) => [
          {
            id: `local-${Date.now()}`,
            room_key: resolvedRoomName,
            company_id: companyId || null,
            author_id: userId || "me",
            author_name: displayName,
            question: text,
            upvoter_ids: userId ? [userId] : [],
            is_answered: false,
            created_at: new Date().toISOString(),
          },
          ...prev,
        ]);
      }
      setNewQuestionInput("");
    } catch (err: any) {
      toast.error(err.message || "Failed to post question");
    } finally {
      setSubmittingQuestion(false);
    }
  };

  const handleToggleUpvote = async (qId: string) => {
    if (qId.startsWith("local-")) return;
    try {
      await toggleUpvoteSessionQuestion({
        questionId: qId,
        companyId,
        bookingId,
        courseId,
      });
      await refreshToolsState();
      broadcastToolsRefresh();
    } catch (err: any) {
      toast.error(err.message || "Could not upvote");
    }
  };

  const handleMarkQuestionAnswered = async (qId: string, isAnswered: boolean) => {
    if (qId.startsWith("local-")) {
      setQuestions((prev) =>
        prev.map((q) => (q.id === qId ? { ...q, is_answered: isAnswered } : q))
      );
      return;
    }
    try {
      await markSessionQuestionAnswered({
        questionId: qId,
        companyId,
        bookingId,
        courseId,
        isAnswered,
      });
      await refreshToolsState();
      broadcastToolsRefresh();
    } catch (err: any) {
      toast.error(err.message || "Failed to update question");
    }
  };

  const handleMarkStudentAttendance = async (
    studentId: string,
    status: "present" | "late" | "absent"
  ) => {
    if (!companyId) return;
    setMarkingStudentId(studentId);
    try {
      await markAttendance(
        companyId,
        scheduleId || null,
        studentId,
        status,
        companySlug,
        sessionId || undefined
      );
      const updated = await getSessionAttendance(
        companyId,
        scheduleId || null,
        sessionId || undefined
      );
      setAttendanceRows(updated || []);
      toast.success(`Marked ${status}`);
    } catch (err: any) {
      toast.error(err.message || "Failed to mark attendance");
    } finally {
      setMarkingStudentId(null);
    }
  };

  const togglePanel = (panel: Exclude<StudioPanel, "none">) => {
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      setActivePanel(panel);
      setMobileSheetOpen(true);
      return;
    }
    setActivePanel((prev) => (prev === panel ? "none" : panel));
  };

  const raisedHands = useMemo(
    () => presenceList.filter((p) => p.handRaised),
    [presenceList]
  );
  const openQuestionsCount = useMemo(
    () => questions.filter((q) => !q.is_answered).length,
    [questions]
  );
  const activePollsCount = useMemo(
    () => polls.filter((p) => p.is_active).length,
    [polls]
  );

  if (loading) {
    return (
      <div
        className={cn(
          "flex h-[540px] w-full flex-col items-center justify-center rounded-2xl bg-ink text-white p-8 shadow-xl border border-white/10",
          className
        )}
      >
        <div className="relative mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-brand/20 text-brand-electric">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
        <h3 className="text-lg font-bold tracking-tight">Preparing Live Studio</h3>
        <p className="mt-1.5 text-sm text-slate-300 text-center max-w-sm">
          Verifying access and setting up your encrypted WebRTC classroom.
        </p>
      </div>
    );
  }

  if (error || !jwt || !appId || !resolvedRoomName) {
    return (
      <div
        className={cn(
          "flex h-[460px] w-full flex-col items-center justify-center rounded-2xl bg-white p-8 text-center shadow-sm border border-line",
          className
        )}
      >
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-red-600">
          <Video className="h-7 w-7" />
        </div>
        <h3 className="text-xl font-bold text-ink">Unable to Join Live Room</h3>
        <p className="mt-2 max-w-md text-sm text-muted">
          {error || "Room credentials could not be initialized."}
        </p>
        <div className="mt-6 flex items-center gap-3">
          <Button
            onClick={() => window.location.reload()}
            className="rounded-xl bg-brand px-5 text-white hover:bg-brand-hover"
          >
            Retry Connection
          </Button>
          {onLeave && (
            <Button variant="outline" onClick={onLeave} className="rounded-xl">
              Go Back
            </Button>
          )}
        </div>
      </div>
    );
  }

  const renderPanelBody = () => {
    if (activePanel === "notes") {
      return (
        <div className="flex flex-1 flex-col p-4 gap-3 overflow-y-auto">
          <p className="text-xs text-slate-300">
            {effectiveModerator
              ? "Write notes, formulas, or links — learners see updates live as you type."
              : "Live instructor notes & class board synced in real time."}
          </p>
          <Textarea
            value={sharedNotes}
            onChange={(e) => handleNotesChange(e.target.value)}
            readOnly={!effectiveModerator}
            placeholder="Write class notes here..."
            className="flex-1 min-h-[280px] resize-none rounded-xl bg-black/30 border-white/10 font-mono text-xs text-slate-100 leading-relaxed focus:border-brand"
          />
          <div className="flex items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => {
                navigator.clipboard.writeText(sharedNotes);
                toast.success("Notes copied");
              }}
              className="flex-1 h-9 rounded-lg border-white/15 bg-white/5 text-white hover:bg-white/10 text-xs"
            >
              <Copy className="mr-1.5 h-3.5 w-3.5" />
              Copy Notes
            </Button>
            {effectiveModerator && (
              <Button
                type="button"
                size="sm"
                onClick={handleSaveNotes}
                disabled={savingNotes}
                className="flex-1 h-9 rounded-lg bg-brand hover:bg-brand-hover text-white text-xs font-semibold"
              >
                {savingNotes ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : null}
                Save to Session
              </Button>
            )}
          </div>
        </div>
      );
    }

    if (activePanel === "polls") {
      return (
        <div className="flex flex-1 flex-col p-4 gap-3 overflow-y-auto">
          {effectiveModerator && companyId && (
            <div className="space-y-2">
              {!showNewPoll ? (
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => setShowNewPoll(true)}
                    className="h-9 rounded-lg bg-brand hover:bg-brand-hover text-white text-xs font-semibold"
                  >
                    <Plus className="mr-1 h-3.5 w-3.5" />
                    New Poll
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={generatingAiPolls}
                    onClick={handleGenerateAiPolls}
                    className="h-9 rounded-lg border-white/15 bg-white/5 text-white hover:bg-white/10 text-xs font-semibold"
                  >
                    {generatingAiPolls ? (
                      <Loader2 className="mr-1 h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="mr-1 h-3.5 w-3.5 text-brand-electric" />
                    )}
                    AI Pulse Polls
                  </Button>
                </div>
              ) : (
                <form
                  onSubmit={handleCreatePoll}
                  className="rounded-xl bg-white/5 border border-white/10 p-3 space-y-2.5"
                >
                  <Input
                    value={pollQuestion}
                    onChange={(e) => setPollQuestion(e.target.value)}
                    placeholder="Ask your class a quick check question..."
                    className="h-9 rounded-lg bg-black/30 border-white/15 text-xs text-white"
                  />
                  <Textarea
                    value={pollOptionsText}
                    onChange={(e) => setPollOptionsText(e.target.value)}
                    rows={3}
                    placeholder="One option per line..."
                    className="rounded-lg bg-black/30 border-white/15 text-xs text-white"
                  />
                  <div className="flex items-center gap-2">
                    <Button
                      type="submit"
                      size="sm"
                      disabled={creatingPoll}
                      className="flex-1 h-8 rounded-lg bg-brand hover:bg-brand-hover text-white text-xs"
                    >
                      {creatingPoll ? "Launching..." : "Start Poll"}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => setShowNewPoll(false)}
                      className="h-8 rounded-lg text-slate-300 hover:text-white"
                    >
                      Cancel
                    </Button>
                  </div>
                </form>
              )}
            </div>
          )}

          {polls.length === 0 ? (
            <div className="py-12 text-center text-slate-400 text-xs">
              No polls launched in this academy yet.
            </div>
          ) : (
            <div className="space-y-3">
              {polls.map((poll) => (
                <div
                  key={poll.id}
                  className="rounded-xl bg-white/5 border border-white/10 p-3 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-bold text-white leading-snug">{poll.question}</p>
                    <span
                      className={cn(
                        "shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold",
                        poll.is_active
                          ? "bg-emerald-500/20 text-emerald-300"
                          : "bg-slate-600/40 text-slate-300"
                      )}
                    >
                      {poll.is_active ? "Live" : "Closed"}
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    {poll.options.map((option) => {
                      const count = poll.counts[option] || 0;
                      const pct =
                        poll.totalVotes > 0 ? Math.round((count / poll.totalVotes) * 100) : 0;
                      const isMine = poll.myVote === option;
                      return (
                        <button
                          key={option}
                          type="button"
                          disabled={!poll.is_active}
                          onClick={() => handleVotePoll(poll.id, option)}
                          className={cn(
                            "w-full text-left rounded-lg border px-3 py-2 text-xs transition-all relative overflow-hidden",
                            isMine
                              ? "border-brand bg-brand/20 text-white"
                              : "border-white/10 bg-black/25 text-slate-200 hover:bg-white/10"
                          )}
                        >
                          <div className="relative z-10 flex items-center justify-between gap-2">
                            <span className="font-medium truncate">{option}</span>
                            <span className="text-[11px] font-bold tabular-nums text-slate-300">
                              {pct}% ({count})
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <span>{poll.totalVotes} vote{poll.totalVotes === 1 ? "" : "s"}</span>
                    {effectiveModerator && poll.is_active && (
                      <button
                        type="button"
                        onClick={() => handleClosePoll(poll.id)}
                        className="text-amber-300 hover:underline font-medium"
                      >
                        Close poll
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      );
    }

    if (activePanel === "qa") {
      return (
        <div className="flex flex-1 flex-col p-4 overflow-hidden">
          {raisedHands.length > 0 && (
            <div className="mb-3 rounded-xl bg-amber-500/15 border border-amber-400/25 p-2.5">
              <p className="text-[11px] font-bold text-amber-300 mb-1 flex items-center gap-1.5">
                <Hand className="h-3.5 w-3.5" />
                Speaker Queue ({raisedHands.length})
              </p>
              <div className="flex flex-wrap gap-1.5">
                {raisedHands.map((p) => (
                  <span
                    key={p.userId}
                    className="rounded-md bg-amber-500/20 px-2 py-0.5 text-[11px] font-semibold text-amber-100"
                  >
                    {p.userName}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="flex-1 overflow-y-auto space-y-2.5 mb-3">
            {questions.length === 0 ? (
              <div className="text-center py-10 text-slate-400 text-xs">
                No questions yet. Students can ask questions here without interrupting audio.
              </div>
            ) : (
              questions.map((q) => {
                const hasUpvoted = userId ? q.upvoter_ids.includes(userId) : false;
                return (
                  <div
                    key={q.id}
                    className={cn(
                      "rounded-xl p-3 border text-xs space-y-2 transition-colors",
                      q.is_answered
                        ? "bg-emerald-500/10 border-emerald-500/20 opacity-65"
                        : "bg-white/5 border-white/10"
                    )}
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400">
                      <span className="font-bold text-slate-200">{q.author_name}</span>
                      <span>
                        {new Date(q.created_at).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>
                    <p className="text-slate-100 leading-relaxed">{q.question}</p>
                    <div className="flex items-center justify-between pt-1">
                      <button
                        type="button"
                        onClick={() => handleToggleUpvote(q.id)}
                        className={cn(
                          "inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold transition-colors",
                          hasUpvoted
                            ? "bg-brand/30 text-white"
                            : "bg-white/5 text-slate-300 hover:bg-white/10"
                        )}
                      >
                        <ThumbsUp className="h-3 w-3" />
                        <span>{q.upvoter_ids.length}</span>
                      </button>

                      {effectiveModerator && (
                        <button
                          type="button"
                          onClick={() => handleMarkQuestionAnswered(q.id, !q.is_answered)}
                          className="text-[11px] font-semibold text-emerald-300 hover:underline"
                        >
                          {q.is_answered ? "Reopen" : "Mark Answered"}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <form onSubmit={handleAskQuestion} className="flex gap-2 pt-2 border-t border-white/10">
            <input
              type="text"
              value={newQuestionInput}
              onChange={(e) => setNewQuestionInput(e.target.value)}
              placeholder="Ask a question..."
              className="flex-1 h-9 rounded-lg bg-black/30 border border-white/15 px-3 text-xs text-white placeholder:text-slate-400 focus:outline-none focus:border-brand"
            />
            <Button
              type="submit"
              size="sm"
              disabled={submittingQuestion}
              className="h-9 px-3 rounded-lg bg-brand hover:bg-brand-hover text-white"
            >
              <Send className="h-3.5 w-3.5" />
            </Button>
          </form>
        </div>
      );
    }

    if (activePanel === "attendance" && effectiveModerator) {
      return (
        <div className="flex flex-1 flex-col p-4 gap-3 overflow-y-auto">
          <div className="flex items-center justify-between text-xs text-slate-300">
            <span>
              {roster.length} {cohortId && cohortId !== "all" ? "cohort" : "academy"} student
              {roster.length === 1 ? "" : "s"}
            </span>
            <span className="text-emerald-300 font-semibold">
              {attendanceRows.filter((a) => a.status === "present" || a.status === "late").length}{" "}
              checked in
            </span>
          </div>

          <div className="space-y-2">
            {roster.map((student) => {
              const record = attendanceRows.find(
                (r) => r.profile_id === student.id || r.student_id === student.id
              );
              const status = record?.status || "unmarked";
              return (
                <div
                  key={student.id}
                  className="rounded-xl bg-white/5 border border-white/10 p-3 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-white truncate">
                      {student.full_name || "Learner"}
                    </p>
                    <p className="text-[11px] text-slate-400 capitalize">{status}</p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {(["present", "late", "absent"] as const).map((s) => (
                      <button
                        key={s}
                        type="button"
                        disabled={markingStudentId === student.id}
                        onClick={() => handleMarkStudentAttendance(student.id, s)}
                        className={cn(
                          "px-2 py-1 rounded-md text-[10px] font-bold uppercase transition-colors",
                          status === s
                            ? s === "present"
                              ? "bg-emerald-500 text-white"
                              : s === "late"
                              ? "bg-amber-500 text-white"
                              : "bg-red-500 text-white"
                            : "bg-white/10 text-slate-300 hover:bg-white/20"
                        )}
                      >
                        {s[0].toUpperCase()}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
            {roster.length === 0 && (
              <p className="text-center py-8 text-xs text-slate-400">
                No learners found in this roster yet.
              </p>
            )}
          </div>
        </div>
      );
    }

    return null;
  };

  return (
    <div
      className={cn(
        "flex flex-col h-[calc(100dvh-1rem)] lg:h-[82dvh] min-h-[540px] w-full overflow-hidden rounded-2xl bg-ink shadow-2xl border border-white/10",
        className
      )}
    >
      {/* Top Studio Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-ink px-3.5 py-2.5 text-white border-b border-white/10 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand/20 text-brand-electric shrink-0">
            <ShieldCheck className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="inline-block h-2 w-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
              <h2 className="text-xs sm:text-sm font-bold tracking-tight truncate">
                {sessionTitle}
              </h2>
              <span className="hidden md:inline-flex items-center gap-1 rounded-md bg-white/10 px-2 py-0.5 text-[11px] font-mono text-slate-200">
                <Clock className="h-3 w-3 text-brand-electric" />
                {formatDuration(sessionSeconds)}
              </span>
            </div>
            <p className="text-[11px] text-slate-300 truncate">
              {subtitle || (effectiveModerator ? "Instructor Lead" : "Live Studio Participant")}
              {presenceList.length > 0 ? ` • ${presenceList.length} active` : ""}
            </p>
          </div>
        </div>

        {/* Studio Interactive Toolbar */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleToggleDataSaverRuntime}
            className={cn(
              "h-8 px-2.5 text-xs rounded-lg transition-colors",
              prefs.dataSaverMode
                ? "bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30"
                : "text-slate-300 hover:bg-white/10 hover:text-white"
            )}
            title="Toggle Low-Bandwidth Data Saver"
          >
            <Wifi className="h-3.5 w-3.5 sm:mr-1" />
            <span className="hidden sm:inline">
              {prefs.dataSaverMode ? "Data Saver On" : "Data Saver"}
            </span>
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={toggleHandRaise}
            className={cn(
              "h-8 px-2.5 text-xs rounded-lg transition-colors",
              handRaised
                ? "bg-amber-500 text-white hover:bg-amber-600"
                : "text-slate-300 hover:bg-white/10 hover:text-white"
            )}
          >
            <Hand className="h-3.5 w-3.5 sm:mr-1" />
            <span className="hidden md:inline">{handRaised ? "Lower Hand" : "Raise Hand"}</span>
          </Button>

          {companyId && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => togglePanel("polls")}
              className={cn(
                "h-8 px-2.5 text-xs rounded-lg transition-colors",
                activePanel === "polls"
                  ? "bg-brand text-white"
                  : "text-slate-300 hover:bg-white/10 hover:text-white"
              )}
            >
              <BarChart3 className="h-3.5 w-3.5 sm:mr-1" />
              <span className="hidden md:inline">Polls</span>
              {activePollsCount > 0 && (
                <span className="ml-1 rounded-full bg-white/20 px-1.5 text-[10px] font-bold">
                  {activePollsCount}
                </span>
              )}
            </Button>
          )}

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => togglePanel("qa")}
            className={cn(
              "h-8 px-2.5 text-xs rounded-lg transition-colors",
              activePanel === "qa"
                ? "bg-brand text-white"
                : "text-slate-300 hover:bg-white/10 hover:text-white"
            )}
          >
            <HelpCircle className="h-3.5 w-3.5 sm:mr-1" />
            <span className="hidden md:inline">Q&A</span>
            {(openQuestionsCount > 0 || raisedHands.length > 0) && (
              <span className="ml-1 rounded-full bg-amber-500 px-1.5 text-[10px] font-bold text-white">
                {openQuestionsCount + raisedHands.length}
              </span>
            )}
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => togglePanel("notes")}
            className={cn(
              "h-8 px-2.5 text-xs rounded-lg transition-colors",
              activePanel === "notes"
                ? "bg-brand text-white"
                : "text-slate-300 hover:bg-white/10 hover:text-white"
            )}
          >
            <FileText className="h-3.5 w-3.5 sm:mr-1" />
            <span className="hidden md:inline">Board</span>
          </Button>

          {scope === "classroom" && effectiveModerator && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => togglePanel("attendance")}
              className={cn(
                "h-8 px-2.5 text-xs rounded-lg transition-colors",
                activePanel === "attendance"
                  ? "bg-brand text-white"
                  : "text-slate-300 hover:bg-white/10 hover:text-white"
              )}
            >
              <UserCheck className="h-3.5 w-3.5 sm:mr-1" />
              <span className="hidden md:inline">Roll Call</span>
            </Button>
          )}

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setShowGreenRoom(true)}
            className="h-8 px-2 text-slate-300 hover:bg-white/10 hover:text-white rounded-lg"
            title="Audio, Video & Device Check"
          >
            <Settings2 className="h-3.5 w-3.5" />
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={copyRoomLink}
            className="h-8 px-2 text-slate-300 hover:bg-white/10 hover:text-white rounded-lg"
            title="Copy room invite link"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
          </Button>

          {onEndSession && effectiveModerator && (
            <Button
              type="button"
              size="sm"
              disabled={isEndingSession}
              onClick={onEndSession}
              className="h-8 px-3 rounded-lg bg-red-600 text-white hover:bg-red-700 text-xs font-semibold"
            >
              <Power className="mr-1 h-3.5 w-3.5" />
              <span className="hidden sm:inline">End Class</span>
            </Button>
          )}

          {onLeave && (
            <Button
              type="button"
              size="sm"
              onClick={handleLeave}
              className="h-8 px-3 rounded-lg bg-white/10 text-white hover:bg-red-500/80 text-xs font-semibold"
            >
              <LogOut className="mr-1 h-3.5 w-3.5" />
              <span className="hidden sm:inline">Leave</span>
            </Button>
          )}
        </div>
      </div>

      {/* Main Split Container */}
      <div className="relative flex flex-1 overflow-hidden bg-black">
        <div className="relative flex-1 min-w-0 h-full">
          <JaaSMeeting
            appId={appId}
            roomName={resolvedRoomName}
            jwt={jwt}
            userInfo={{
              displayName,
              email: user?.primaryEmailAddress?.emailAddress || "",
            }}
            configOverwrite={{
              startWithAudioMuted: prefs.startAudioMuted,
              startWithVideoMuted: prefs.startVideoMuted || prefs.dataSaverMode,
              startAudioOnly: prefs.dataSaverMode,
              disableModeratorIndicator: false,
              enableEmailInStats: false,
              prejoinPageEnabled: false,
              disableDeepLinking: true,
              enableNoisyMicDetection: true,
              channelLastN: prefs.dataSaverMode ? 4 : -1,
              constraints: prefs.dataSaverMode
                ? { video: { height: { ideal: 240, max: 360 } } }
                : { video: { height: { ideal: 720, max: 720 } } },
              toolbarButtons: [
                "microphone",
                "camera",
                "desktop",
                "chat",
                "raisehand",
                "tileview",
                "settings",
                "fullscreen",
              ],
            }}
            interfaceConfigOverwrite={{
              DISABLE_JOIN_LEAVE_NOTIFICATIONS: false,
              SHOW_JITSI_WATERMARK: false,
              SHOW_WATERMARK_FOR_GUESTS: false,
              BRAND_WATERMARK_LINK: "",
              DEFAULT_BACKGROUND: BRAND_COLORS.navy,
              DEFAULT_REMOTE_DISPLAY_NAME: "Participant",
              TOOLBAR_ALWAYS_VISIBLE: false,
            }}
            onApiReady={(externalApi) => {
              jitsiApiRef.current = externalApi;
              try {
                if (prefs.audioDeviceId) {
                  (externalApi as any).setAudioInputDevice?.(undefined, prefs.audioDeviceId);
                }
                if (prefs.videoDeviceId && !prefs.dataSaverMode) {
                  (externalApi as any).setVideoInputDevice?.(undefined, prefs.videoDeviceId);
                }
                externalApi.addListener("raiseHandUpdated", (ev: any) => {
                  if (typeof ev?.handRaised === "number") {
                    setHandRaised(ev.handRaised > 0);
                  }
                });
              } catch {
                // non-fatal external API listener warning
              }
            }}
            onReadyToClose={handleLeave}
            getIFrameRef={(iframeRef) => {
              iframeRef.style.height = "100%";
              iframeRef.style.width = "100%";
              iframeRef.style.border = "0";
            }}
          />
        </div>

        {/* Desktop Side Drawer (>= lg) */}
        {activePanel !== "none" && (
          <div className="hidden lg:flex w-80 xl:w-96 flex-col bg-ink text-white border-l border-white/10 shrink-0">
            <div className="flex items-center justify-between px-4 py-3 border-b border-white/10 shrink-0">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-brand-electric">
                {activePanel === "notes" && <FileText className="h-4 w-4" />}
                {activePanel === "polls" && <BarChart3 className="h-4 w-4" />}
                {activePanel === "qa" && <HelpCircle className="h-4 w-4" />}
                {activePanel === "attendance" && <Users className="h-4 w-4" />}
                <span>
                  {activePanel === "notes"
                    ? "Class Board"
                    : activePanel === "polls"
                    ? "Live Polls"
                    : activePanel === "qa"
                    ? "Live Q&A"
                    : "Roll Call"}
                </span>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setActivePanel("none")}
                className="h-7 w-7 text-slate-400 hover:text-white rounded-lg"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
            {renderPanelBody()}
          </div>
        )}
      </div>

      {/* Mobile Bottom Sheet Drawer (< lg) */}
      <Sheet open={mobileSheetOpen} onOpenChange={setMobileSheetOpen}>
        <SheetContent
          side="bottom"
          className="lg:hidden h-[75dvh] bg-ink text-white border-t border-white/10 p-0 flex flex-col rounded-t-2xl"
        >
          <SheetHeader className="px-4 py-3 border-b border-white/10 shrink-0">
            <SheetTitle className="text-sm font-bold text-white flex items-center gap-2">
              {activePanel === "notes"
                ? "Class Board"
                : activePanel === "polls"
                ? "Live Polls"
                : activePanel === "qa"
                ? "Live Q&A & Hands"
                : "Cohort Roll Call"}
            </SheetTitle>
          </SheetHeader>
          {renderPanelBody()}
        </SheetContent>
      </Sheet>

      {/* Pre-Call / Runtime Green Room Settings */}
      <StudioGreenRoom
        open={showGreenRoom}
        onOpenChange={setShowGreenRoom}
        onConfirmJoin={handleApplyGreenRoomPrefs}
        sessionTitle={sessionTitle}
        defaultDataSaver={prefs.dataSaverMode}
        defaultAudioMuted={prefs.startAudioMuted}
      />
    </div>
  );
}
