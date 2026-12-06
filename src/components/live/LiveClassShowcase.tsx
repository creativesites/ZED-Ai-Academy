"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { JaaSMeeting } from "@jitsi/react-sdk";
import { toast } from "sonner";
import {
  ArrowRight,
  BookOpen,
  Building2,
  CalendarClock,
  Check,
  Clock,
  Copy,
  FileText,
  GraduationCap,
  Loader2,
  MessageSquare,
  Mic,
  MicOff,
  MonitorUp,
  PhoneOff,
  ShieldCheck,
  Sparkles,
  Users,
  Video,
  VideoOff,
  Wifi,
} from "lucide-react";
import { generatePublicLiveDemoToken } from "@/actions/jitsi";

type DemoSessionState = {
  appId: string;
  roomName: string;
  token: string;
  displayName: string;
  expiresAt: number;
};

const STUDIO_FEATURES = [
  {
    icon: MonitorUp,
    label: "Teaching Tools",
    title: "Screen Sharing, Slides & Whiteboard",
    body: "Present slides, code editors, spreadsheets, or a collaborative whiteboard directly inside the classroom without external apps.",
  },
  {
    icon: CalendarClock,
    label: "Scheduling",
    title: "Recurring Cohort Timetables",
    body: "Set weekly class schedules for every cohort. Students see upcoming sessions on their academy timetable and join with one click.",
  },
  {
    icon: Users,
    label: "1-on-1 & Group",
    title: "Cohort Classes & Private Bookings",
    body: "Run full-cohort lectures for schools and companies, or let independent tutors accept 1-on-1 live tutoring bookings inside their portal.",
  },
  {
    icon: FileText,
    label: "Operations",
    title: "Attendance, Assignments & Study Files",
    body: "Keep class materials, homework submissions, attendance logs, and gradebooks right alongside your live teaching room.",
  },
  {
    icon: Wifi,
    label: "Reliability",
    title: "Low-Bandwidth & Mobile Friendly",
    body: "Adaptive video quality and audio-first toggles keep classes smooth even when learners join on mobile data connections.",
  },
  {
    icon: ShieldCheck,
    label: "Zero Extra Tools",
    title: "Private, Role-Scoped Classroom Links",
    body: "No Zoom licenses or leaked meeting links. In your academy, room access and host permissions are automatically tied to enrollment.",
  },
] as const;

const AUDIENCE_USE_CASES = [
  {
    icon: GraduationCap,
    eyebrow: "Academies & Schools",
    title: "Replace scattered Zoom links with one branded campus",
    points: [
      "Separate classrooms per cohort or course",
      "Instructors join automatically as hosts",
      "Timetables, materials, and attendance in one place",
    ],
  },
  {
    icon: Users,
    eyebrow: "Independent Tutors",
    title: "Teach live classes & 1-on-1 sessions from your own site",
    points: [
      "Branded student portal with zero software installs",
      "Screen sharing, chat, and raise-hand controls built in",
      "Pair live lessons with 24/7 AI Tutor practice drills",
    ],
  },
  {
    icon: Building2,
    eyebrow: "Companies Training Staff",
    title: "Run onboarding workshops & recurring staff briefings",
    points: [
      "Private tenant classrooms scoped to company teams",
      "Track who attended and who completed assessments",
      "Issue verifiable internal certificates after training",
    ],
  },
] as const;

function formatCountdown(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function LiveClassShowcase({
  initialName = "",
  initialRoom = "",
}: {
  initialName?: string;
  initialRoom?: string;
}) {
  const [displayName, setDisplayName] = useState(initialName);
  const [startMuted, setStartMuted] = useState(true);
  const [startVideoOff, setStartVideoOff] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [session, setSession] = useState<DemoSessionState | null>(null);
  const [remainingSec, setRemainingSec] = useState(600);
  const [endedReason, setEndedReason] = useState<"timeout" | "manual" | null>(null);
  const [copiedInvite, setCopiedInvite] = useState(false);

  const endSession = useCallback((reason: "timeout" | "manual") => {
    setSession(null);
    setEndedReason(reason);
    if (reason === "timeout") {
      toast.info("Your 10-minute test session has ended.");
    }
  }, []);

  useEffect(() => {
    if (!session) return;

    const tick = () => {
      const left = Math.max(0, Math.ceil((session.expiresAt - Date.now()) / 1000));
      setRemainingSec(left);
      if (left <= 0) {
        endSession("timeout");
      }
    };

    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [session, endSession]);

  const handleStartTestSession = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setLoading(true);
    setError(null);
    setEndedReason(null);

    try {
      const res = await generatePublicLiveDemoToken({
        displayName: displayName.trim() || undefined,
        roomName: initialRoom || undefined,
      });

      if (!res.success) {
        setError(res.error);
        toast.error(res.error);
        return;
      }

      setRemainingSec(res.durationSeconds);
      setSession({
        appId: res.appId,
        roomName: res.roomName,
        token: res.token,
        displayName: res.displayName,
        expiresAt: res.expiresAt,
      });
      toast.success("10-minute live classroom test started.");
    } catch (err: any) {
      const msg = err?.message || "Could not start the live classroom test.";
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleCopyInvite = async () => {
    if (!session || typeof window === "undefined") return;
    const inviteUrl = `${window.location.origin}/live-class?room=${encodeURIComponent(session.roomName)}`;
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopiedInvite(true);
      toast.success("Guest test link copied! Open it in another tab or share with a colleague.");
      setTimeout(() => setCopiedInvite(false), 2500);
    } catch {
      toast.error("Could not copy invite link.");
    }
  };

  const isWarningTime = remainingSec <= 120;

  return (
    <div className="bg-surface text-ink overflow-x-clip">
      {/* Mobile-First Compact Navy Studio Header */}
      <section className="bg-navy text-white border-b border-white/10">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-10 lg:px-8 lg:py-12">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between lg:gap-6">
            <div className="max-w-3xl">
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-brand-electric sm:text-xs sm:tracking-[0.2em]">
                Live Classroom Studio · CreativeSites Learn
              </p>
              <h1 className="mt-2 font-heading text-2xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-5xl">
                Built-In Live Classrooms. Try a 10-Minute Session Now.
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-slate-300 sm:mt-3 sm:text-base">
                Test-drive our integrated HD classroom directly in your browser—no downloads, no external meeting
                subscriptions, and no sign-up required. Share the temporary guest link with a second device or
                colleague to test live video, screen sharing, and chat.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2.5 sm:flex sm:flex-wrap sm:items-center sm:gap-3 shrink-0">
              <Link
                href="/ai-tutor"
                className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-white/20 bg-white/5 px-3 text-[11px] font-bold uppercase tracking-wider text-white transition-colors hover:bg-white/10 sm:px-4 sm:text-xs"
              >
                <Sparkles className="h-4 w-4 shrink-0 text-brand-electric" aria-hidden="true" />
                <span>AI Tutor</span>
              </Link>
              <Link
                href="/launch-your-academy"
                className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg bg-brand px-3 text-[11px] font-bold uppercase tracking-wider text-white transition-colors hover:bg-brand-hover sm:px-5 sm:text-xs"
              >
                <span>Launch Free</span>
                <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Above-the-Fold Interactive 10-Minute Live Studio */}
      <section aria-label="10-minute live classroom test studio" className="mx-auto max-w-7xl px-4 py-5 sm:px-6 sm:py-8 lg:px-8 lg:py-10">
        {session ? (
          <div className="overflow-hidden rounded-xl border border-slate-800 bg-ink shadow-[0_20px_50px_rgba(9,21,43,0.22)] sm:rounded-2xl">
            {/* Live Studio Top Control Bar */}
            <div className="flex flex-col gap-2.5 border-b border-white/10 bg-navy px-3.5 py-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:px-6">
              <div className="flex items-center justify-between gap-3 sm:justify-start">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-sm bg-emerald-400 animate-pulse" aria-hidden="true" />
                  <span className="text-xs font-bold uppercase tracking-[0.14em] text-white">
                    Live Test Room
                  </span>
                </div>
                <span className="hidden h-4 w-px bg-white/15 sm:inline-block" aria-hidden="true" />
                <span className="truncate text-xs text-slate-300">
                  <strong className="font-semibold text-white">{session.displayName}</strong>
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 sm:flex sm:flex-wrap sm:items-center sm:gap-2.5">
                <div
                  className={`inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg border px-2.5 py-1.5 font-mono text-xs font-bold sm:px-3 ${
                    isWarningTime
                      ? "border-amber-400/50 bg-amber-500/15 text-amber-200"
                      : "border-white/15 bg-white/5 text-white"
                  }`}
                  aria-live="polite"
                >
                  <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{formatCountdown(remainingSec)}</span>
                </div>

                <button
                  type="button"
                  onClick={handleCopyInvite}
                  className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg border border-white/20 bg-white/5 px-2.5 text-xs font-semibold text-white transition-colors hover:bg-white/10 sm:px-3"
                >
                  {copiedInvite ? (
                    <>
                      <Check className="h-3.5 w-3.5 shrink-0 text-emerald-400" aria-hidden="true" />
                      <span className="truncate">Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span className="truncate sm:hidden">Invite</span>
                      <span className="hidden sm:inline">Copy Guest Link</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => endSession("manual")}
                  className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg bg-red-600 px-2.5 text-xs font-bold text-white transition-colors hover:bg-red-700 sm:px-3"
                >
                  <PhoneOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>End</span>
                </button>
              </div>
            </div>

            {/* Embedded JaaS Meeting Frame */}
            <div className="relative h-[66dvh] min-h-[420px] w-full bg-black sm:h-[68vh] sm:min-h-[560px]">
              <JaaSMeeting
                appId={session.appId}
                roomName={session.roomName}
                jwt={session.token}
                configOverwrite={{
                  startWithAudioMuted: startMuted,
                  startWithVideoMuted: startVideoOff,
                  disableInviteFunctions: true,
                  enableWelcomePage: false,
                  prejoinPageEnabled: false,
                  disableDeepLinking: true,
                }}
                interfaceConfigOverwrite={{
                  SHOW_JITSI_WATERMARK: false,
                  SHOW_WATERMARK_FOR_GUESTS: false,
                  TOOLBAR_BUTTONS: [
                    "microphone",
                    "camera",
                    "desktop",
                    "chat",
                    "raisehand",
                    "tileview",
                    "whiteboard",
                    "etherpad",
                    "videoquality",
                    "videobackgroundblur",
                    "fodeviceselection",
                    "fullscreen",
                    "settings",
                    "hangup",
                  ],
                }}
                onReadyToClose={() => endSession("manual")}
                getIFrameRef={(iframeRef) => {
                  iframeRef.style.height = "100%";
                  iframeRef.style.width = "100%";
                }}
                spinner={() => (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-ink text-slate-300">
                    <Loader2 className="h-8 w-8 animate-spin text-brand-electric" />
                    <p className="text-sm font-semibold">Connecting to your live classroom...</p>
                  </div>
                )}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 bg-navy px-4 py-2.5 text-xs text-slate-300 sm:px-6">
              <span>
                Sandbox limit: 10 minutes per test session. Recording and livestreaming are unlocked inside your free academy.
              </span>
              <Link
                href="/launch-your-academy"
                className="font-semibold text-brand-electric hover:underline"
              >
                Create unlimited academy classrooms →
              </Link>
            </div>
          </div>
        ) : endedReason ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm sm:p-12">
            <div className="mx-auto max-w-2xl text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl bg-brand-tint text-brand-text">
                <Clock className="h-7 w-7" aria-hidden="true" />
              </div>
              <p className="mt-4 text-xs font-bold uppercase tracking-[0.18em] text-brand-text">
                {endedReason === "timeout" ? "10-Minute Limit Reached" : "Test Session Closed"}
              </p>
              <h2 className="mt-2 font-heading text-2xl font-extrabold text-ink sm:text-3xl">
                {endedReason === "timeout"
                  ? "Your 10-minute live classroom test has finished"
                  : "Ready to run unlimited live classes in your own academy?"}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
                Create your free academy on CreativeSites Learn to unlock full-length cohort sessions,
                recurring timetables, attendance tracking, course hosting, and built-in AI Tutoring.
              </p>
              <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
                <Link
                  href="/launch-your-academy"
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-brand px-6 text-sm font-bold text-white transition-colors hover:bg-brand-hover"
                >
                  Launch Your Academy Free
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <button
                  type="button"
                  onClick={() => handleStartTestSession()}
                  disabled={loading}
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-6 text-sm font-semibold text-ink transition-colors hover:border-ink disabled:opacity-60"
                >
                  {loading ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Video className="h-4 w-4" aria-hidden="true" />
                  )}
                  Start Another 10-Min Test
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* Pre-Join Launch Studio Console */
          <div className="grid gap-5 lg:grid-cols-[1.05fr_0.95fr] lg:gap-6">
            {/* Left: Instant Launch Form */}
            <form
              onSubmit={handleStartTestSession}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:rounded-2xl sm:p-8"
            >
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-brand-text sm:text-xs sm:tracking-[0.18em]">
                  Interactive Sandbox · Free 10-Minute Session
                </p>
                <h2 className="mt-2 font-heading text-xl font-extrabold tracking-tight text-ink sm:text-3xl">
                  {initialRoom ? "Join Live Test Classroom" : "Start a Live Test Classroom"}
                </h2>
                <p className="mt-2 text-sm leading-6 text-slate-600">
                  {initialRoom
                    ? "You were invited to test this temporary classroom room. Enter your display name below and join straight in."
                    : "Launch a private live room immediately. You get full host controls for 10 minutes—plus a guest link so you can test with another device or colleague."}
                </p>

                <div className="mt-5 space-y-4 sm:mt-6">
                  <div>
                    <label htmlFor="live-demo-name" className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                      Your Display Name
                    </label>
                    <input
                      id="live-demo-name"
                      type="text"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      maxLength={60}
                      placeholder="e.g. Chanda M. or Guest Educator"
                      className="mt-1.5 h-12 w-full rounded-lg border border-slate-300 bg-white px-3.5 text-base text-ink placeholder:text-slate-400 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20 sm:h-11 sm:text-sm"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                    <button
                      type="button"
                      onClick={() => setStartMuted((v) => !v)}
                      aria-pressed={startMuted}
                      className={`flex min-h-12 items-center justify-between rounded-lg border px-3 py-3 text-left text-xs font-semibold transition-colors sm:px-3.5 ${
                        startMuted
                          ? "border-slate-300 bg-slate-50 text-ink"
                          : "border-brand bg-brand-tint/45 text-brand-text"
                      }`}
                    >
                      <span className="flex items-center gap-1.5 sm:gap-2">
                        {startMuted ? (
                          <MicOff className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
                        ) : (
                          <Mic className="h-4 w-4 shrink-0 text-brand-text" aria-hidden="true" />
                        )}
                        <span className="truncate">Mic</span>
                      </span>
                      <span className="uppercase tracking-wider">
                        {startMuted ? "Muted" : "Live"}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setStartVideoOff((v) => !v)}
                      aria-pressed={startVideoOff}
                      className={`flex min-h-12 items-center justify-between rounded-lg border px-3 py-3 text-left text-xs font-semibold transition-colors sm:px-3.5 ${
                        startVideoOff
                          ? "border-slate-300 bg-slate-50 text-ink"
                          : "border-brand bg-brand-tint/45 text-brand-text"
                      }`}
                    >
                      <span className="flex items-center gap-1.5 sm:gap-2">
                        {startVideoOff ? (
                          <VideoOff className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
                        ) : (
                          <Video className="h-4 w-4 shrink-0 text-brand-text" aria-hidden="true" />
                        )}
                        <span className="truncate">Camera</span>
                      </span>
                      <span className="uppercase tracking-wider">
                        {startVideoOff ? "Off" : "On"}
                      </span>
                    </button>
                  </div>
                </div>

                {error && (
                  <div
                    role="alert"
                    className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700"
                  >
                    {error}
                  </div>
                )}
              </div>

              <div className="mt-7 border-t border-slate-100 pt-5">
                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-brand px-6 text-sm font-bold text-white shadow-sm transition-colors hover:bg-brand-hover disabled:opacity-60"
                >
                  {loading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      Preparing Live Classroom...
                    </>
                  ) : (
                    <>
                      <Video className="h-4 w-4" aria-hidden="true" />
                      {initialRoom ? "Join 10-Minute Test Class" : "Start 10-Minute Test Class"}
                    </>
                  )}
                </button>
                <p className="mt-2.5 text-center text-xs text-slate-500">
                  Browser-based WebRTC · Works on desktop and mobile · Automatically closes after 10:00
                </p>
              </div>
            </form>

            {/* Right: What You Can Test Inside the Live Room */}
            <div className="flex flex-col justify-between rounded-2xl bg-navy p-6 text-white sm:p-8">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand-electric">
                  What You Can Test Right Now
                </p>
                <h3 className="mt-2 font-heading text-xl font-extrabold text-white sm:text-2xl">
                  The exact classroom your students and staff experience
                </h3>
                <ul className="mt-6 space-y-4 text-sm text-slate-300">
                  <li className="flex items-start gap-3">
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/10 text-brand-electric">
                      <MonitorUp className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div>
                      <strong className="block font-semibold text-white">Share slides, browser tabs, or code</strong>
                      Test one-click screen sharing and collaborative whiteboard/notes right inside the video canvas.
                    </div>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/10 text-brand-electric">
                      <MessageSquare className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div>
                      <strong className="block font-semibold text-white">Classroom chat &amp; raise hand</strong>
                      Keep large classes orderly with live text chat, raised hands, and instant tile-view layouts.
                    </div>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/10 text-brand-electric">
                      <Copy className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div>
                      <strong className="block font-semibold text-white">Invite a teammate or second device</strong>
                      Once inside, hit <strong className="text-white">Copy Guest Link</strong> to test real multi-participant audio and video.
                    </div>
                  </li>
                </ul>
              </div>

              <div className="mt-8 border-t border-white/10 pt-5">
                <div className="flex items-center justify-between text-xs text-slate-300">
                  <span>Sandbox window</span>
                  <strong className="font-mono text-white">10:00 max / session</strong>
                </div>
                <div className="mt-2 flex items-center justify-between text-xs text-slate-300">
                  <span>Inside your own free academy</span>
                  <strong className="text-brand-electric">Unlimited class duration &amp; cohorts</strong>
                </div>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Platform Live Classroom Features */}
      <section aria-labelledby="live-features-heading" className="border-t border-slate-200 bg-white py-12 sm:py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand-text">
              More Than A Video Call
            </p>
            <h2 id="live-features-heading" className="mt-2 font-heading text-2xl font-extrabold tracking-tight text-ink sm:text-3xl lg:text-4xl">
              Everything connected to your classroom workspace
            </h2>
            <p className="mt-2.5 text-sm text-slate-600 sm:mt-3 sm:text-base">
              In CreativeSites Learn, live teaching is integrated directly with your courses,
              cohort rosters, timetables, study materials, and AI Tutor practice rooms.
            </p>
          </div>

          <div className="mt-8 grid gap-4 sm:mt-10 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
            {STUDIO_FEATURES.map(({ icon: Icon, label, title, body }) => (
              <article
                key={title}
                className="flex flex-col rounded-xl border border-slate-200 bg-surface p-5 sm:p-6"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-tint text-brand-text sm:h-11 sm:w-11">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <p className="mt-3.5 text-[11px] font-bold uppercase tracking-[0.16em] text-brand-text sm:mt-4">
                  {label}
                </p>
                <h3 className="mt-1 font-heading text-base font-bold text-ink sm:text-lg">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600">{body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Tailored for Academies, Tutors & Companies */}
      <section aria-labelledby="live-audience-heading" className="border-t border-slate-200 bg-surface py-12 sm:py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand-text">
              Built For Every Teaching Model
            </p>
            <h2 id="live-audience-heading" className="mt-2 font-heading text-2xl font-extrabold tracking-tight text-ink sm:text-3xl lg:text-4xl">
              Designed for academies, tutors, and corporate training teams
            </h2>
          </div>

          <div className="mt-8 grid gap-4 sm:mt-10 sm:gap-6 lg:grid-cols-3">
            {AUDIENCE_USE_CASES.map(({ icon: Icon, eyebrow, title, points }) => (
              <article
                key={title}
                className="flex flex-col rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-navy text-white">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <p className="text-[11px] font-bold uppercase tracking-[0.15em] text-brand-text">
                    {eyebrow}
                  </p>
                </div>
                <h3 className="mt-4 font-heading text-lg font-bold text-ink sm:text-xl">{title}</h3>
                <ul className="mt-3.5 space-y-2.5 text-sm text-slate-600 sm:mt-4">
                  {points.map((point) => (
                    <li key={point} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-brand-text" aria-hidden="true" />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>

          <div className="mt-8 flex flex-col items-start justify-between gap-5 rounded-2xl bg-navy p-6 text-white sm:mt-10 sm:flex-row sm:items-center sm:gap-6 sm:p-10">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand-electric">
                Free To Launch
              </p>
              <h3 className="mt-2 font-heading text-xl font-extrabold text-white sm:text-2xl">
                Set up your branded academy and start teaching live today
              </h3>
              <p className="mt-2 text-sm text-slate-300">
                Includes your customizable multi-page academy website, unlimited live classrooms, course studio, and AI Tutor.
              </p>
            </div>
            <div className="flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row sm:flex-wrap sm:gap-3 shrink-0">
              <Link
                href="/launch-your-academy"
                className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-brand px-6 text-sm font-bold text-white transition-colors hover:bg-brand-hover sm:w-auto"
              >
                Launch Your Academy Free
                <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </Link>
              <Link
                href="/courses"
                className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-lg border border-white/20 bg-white/5 px-5 text-sm font-semibold text-white transition-colors hover:bg-white/10 sm:w-auto"
              >
                <BookOpen className="h-4 w-4 shrink-0 text-brand-electric" aria-hidden="true" />
                Browse Courses
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
