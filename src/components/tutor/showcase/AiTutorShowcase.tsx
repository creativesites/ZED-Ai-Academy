"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  Briefcase,
  Building2,
  Calculator,
  ClipboardList,
  Code2,
  FileText,
  GraduationCap,
  Languages,
  Lock,
  MessageSquareText,
  Mic,
  Play,
  Radio,
  Sparkles,
  Stethoscope,
  Users,
  Video,
} from "lucide-react";
import { personaPreset } from "@/components/tutor/avatar/persona-presets";
import type { TutorApiClient } from "@/components/tutor/practice/api";
import { TutorSession } from "@/components/tutor/practice/TutorSession";
import { DEMO_SCENARIOS, type DemoScenario, type DemoScenarioKey } from "@/lib/tutor/demo-scenarios";
import { createDemoClient } from "./demoClient";
import { createScriptedClient } from "./scriptedClient";

type DemoMode = "watch" | "talk";

const SCENARIO_ICONS: Record<DemoScenarioKey, typeof Sparkles> = {
  "ai-prompt-lab": Sparkles,
  "python-debug": Code2,
  "business-pitch": Briefcase,
  "math-exam-prep": Calculator,
  "health-intake": Stethoscope,
  "zh-tea-house": Languages,
};

const CAPABILITIES = [
  {
    icon: MessageSquareText,
    label: "Teaching Board",
    title: "Live code, equations, tables & checklists",
    body: "The AI Tutor writes directly onto a structured Teaching Board beside the avatar—showing Python snippets, LaTeX math, executive scorecards, or step-by-step checklists.",
  },
  {
    icon: Mic,
    label: "Voice, Tap & Type",
    title: "Learn hands-free or silently anywhere",
    body: "Speak out loud with live speech transcription and audio playback, or switch seamlessly to typing and quick-reply buttons when in an office or classroom.",
  },
  {
    icon: Radio,
    label: "2D Rive + 3D WebGL",
    title: "Expressive teachers with Data-Saver Lite mode",
    body: "Switch between animated 2.5D Rive teachers, 3D WebGL avatars, and bandwidth-friendly Lite mode built for learners on mobile networks.",
  },
  {
    icon: FileText,
    label: "Feedback Reports",
    title: "Actionable guidance after every session",
    body: "Every session closes with strengths, specific corrections, goal progress, and one clear next step—synced to academy gradebooks when inside a course.",
  },
] as const;

const DEPLOYMENT_FIT = [
  {
    icon: GraduationCap,
    eyebrow: "For Academies & Schools",
    title: "Attach an AI Teacher to any course lesson",
    body: "Turn static PDFs and videos into active practice. Assign scenarios per module and review learner reports inside your academy gradebook.",
  },
  {
    icon: Users,
    eyebrow: "For Independent Tutors",
    title: "Extend your coaching between live sessions",
    body: "Give students structured 24/7 revision and exam-prep drills tailored to your exact syllabus so live lessons stay high-impact.",
  },
  {
    icon: Building2,
    eyebrow: "For Companies Training Staff",
    title: "Simulate real workplace & client conversations",
    body: "Train sales, clinical, engineering, and operations teams on AI prompting, SOP checklists, and objection handling before they face real customers.",
  },
] as const;

export function AiTutorShowcase({ signedIn }: { signedIn: boolean }) {
  const [scenarioKey, setScenarioKey] = useState<DemoScenarioKey>(DEMO_SCENARIOS[0].key);
  const [mode, setMode] = useState<DemoMode>("watch");
  const [autoStartNonce, setAutoStartNonce] = useState(0);
  const stageRef = useRef<HTMLDivElement | null>(null);

  const scenario: DemoScenario =
    DEMO_SCENARIOS.find((s) => s.key === scenarioKey) ?? DEMO_SCENARIOS[0];
  const look = personaPreset(scenario.persona.preset).look;

  const client = useMemo<TutorApiClient>(
    () => (mode === "watch" ? createScriptedClient(scenario.key) : createDemoClient()),
    [mode, scenario.key],
  );

  const talkGated = mode === "talk" && !signedIn;

  const handleSelectScene = (key: DemoScenarioKey, startNow: boolean) => {
    setScenarioKey(key);
    if (startNow) {
      setAutoStartNonce((n) => n + 1);
    }
  };

  const handleModeChange = (nextMode: DemoMode) => {
    setMode(nextMode);
    setAutoStartNonce(0);
  };

  return (
    <div className="bg-surface text-ink overflow-x-clip">
      {/* Mobile-First Compact Navy Studio Header */}
      <section className="bg-navy text-white border-b border-white/10">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-10 lg:px-8 lg:py-12">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between lg:gap-6">
            <div className="max-w-3xl">
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-brand-electric sm:text-xs sm:tracking-[0.2em]">
                General AI Tutor Studio · CreativeSites Learn
              </p>
              <h1 className="mt-2 font-heading text-2xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-5xl">
                One AI Teacher. Every Discipline.
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-slate-300 sm:mt-3 sm:text-base">
                Pick any field below to start immediately—AI prompting, Python debugging, business
                pitches, math exam prep, clinical intake, or Mandarin coaching.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2.5 sm:flex sm:flex-wrap sm:items-center sm:gap-3 shrink-0">
              <Link
                href="/live-class"
                className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-white/20 bg-white/5 px-3 text-[11px] font-bold uppercase tracking-wider text-white transition-colors hover:bg-white/10 sm:px-4 sm:text-xs"
              >
                <Video className="h-4 w-4 shrink-0 text-brand-electric" aria-hidden="true" />
                <span>Live Class</span>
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

      {/* Interactive Workbench: Mobile Swipe Strip + Instant Stage / Desktop Split Studio */}
      <section
        aria-label="Interactive AI Tutor Workbench"
        className="mx-auto max-w-7xl px-4 py-4 sm:px-6 sm:py-8 lg:px-8 lg:py-10"
      >
        {/* Mobile-First Horizontal Swipeable Scene Picker (always 1-tap above the stage, zero vertical scroll) */}
        <div className="mb-3 lg:hidden">
          <div className="mb-2 flex items-center justify-between">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-brand-text">
              Tap a scene to start (6 fields)
            </p>
            <span className="text-[11px] font-medium text-slate-400">Swipe →</span>
          </div>
          <div
            role="list"
            aria-label="AI Tutor disciplines"
            className="-mx-4 flex snap-x snap-mandatory gap-2.5 overflow-x-auto px-4 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {DEMO_SCENARIOS.map((item) => {
              const Icon = SCENARIO_ICONS[item.key];
              const isSelected = item.key === scenario.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  role="listitem"
                  aria-pressed={isSelected}
                  onClick={() => handleSelectScene(item.key, !talkGated)}
                  className={`flex w-[224px] shrink-0 snap-start items-start gap-2.5 rounded-xl border p-3 text-left transition-all active:scale-[0.99] ${
                    isSelected
                      ? "border-brand bg-brand-tint/50 shadow-sm"
                      : "border-slate-200 bg-white"
                  }`}
                >
                  <span
                    className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-white"
                    style={{
                      background: `linear-gradient(135deg, ${item.thumb.from} 0%, ${item.thumb.to} 100%)`,
                    }}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[10px] font-bold uppercase tracking-[0.12em] text-brand-text">
                      {item.field}
                    </span>
                    <span className="mt-0.5 line-clamp-2 text-xs font-bold leading-snug text-ink">
                      {item.title}
                    </span>
                    <span className="mt-1 flex items-center justify-between gap-1 text-[11px] text-slate-500">
                      <span className="truncate">{item.persona.displayName}</span>
                      <span
                        className={`inline-flex shrink-0 items-center gap-0.5 font-bold ${
                          isSelected ? "text-brand-text" : "text-slate-400"
                        }`}
                      >
                        <Play className="h-2.5 w-2.5" aria-hidden="true" />
                        {isSelected ? "Active" : "Start"}
                      </span>
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid gap-5 lg:grid-cols-[370px_minmax(0,1fr)] xl:grid-cols-[400px_minmax(0,1fr)] lg:items-start lg:gap-6">
          {/* Desktop Left Rail: 6 Multi-Discipline Scenes with 1-Click Start */}
          <aside className="hidden rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:block">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-brand-text">
                  6 Live Showcase Scenes
                </p>
                <h2 className="mt-0.5 font-heading text-base font-extrabold text-ink">
                  Choose a field &amp; start instantly
                </h2>
              </div>
              <span className="text-[11px] font-semibold text-slate-400">
                Up to {scenario.maxMinutes}m
              </span>
            </div>

            <div className="mt-3 space-y-2" role="list" aria-label="AI Tutor disciplines desktop">
              {DEMO_SCENARIOS.map((item) => {
                const Icon = SCENARIO_ICONS[item.key];
                const isSelected = item.key === scenario.key;
                return (
                  <div
                    key={item.key}
                    role="listitem"
                    className={`group relative rounded-xl border transition-all ${
                      isSelected
                        ? "border-brand bg-brand-tint/45 shadow-sm"
                        : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/70"
                    }`}
                  >
                    <div
                      className="absolute inset-y-2 left-0 w-1 rounded-r"
                      style={{
                        background: isSelected
                          ? `linear-gradient(180deg, ${item.thumb.from}, ${item.thumb.to})`
                          : "transparent",
                      }}
                      aria-hidden="true"
                    />
                    <div className="flex items-start gap-3 p-3 pl-3.5">
                      <button
                        type="button"
                        onClick={() => handleSelectScene(item.key, !talkGated)}
                        className="flex min-w-0 flex-1 items-start gap-3 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand"
                      >
                        <span
                          className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-white"
                          style={{
                            background: `linear-gradient(135deg, ${item.thumb.from} 0%, ${item.thumb.to} 100%)`,
                          }}
                        >
                          <Icon className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-[10px] font-bold uppercase tracking-[0.14em] text-brand-text">
                            {item.field}
                          </span>
                          <span className="mt-0.5 block text-sm font-bold leading-snug text-ink">
                            {item.title}
                          </span>
                          <span className="mt-0.5 block text-xs text-slate-500">
                            {item.persona.displayName} · {item.place}
                          </span>
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleSelectScene(item.key, !talkGated)}
                        className={`mt-1 inline-flex min-h-9 shrink-0 items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold transition-colors ${
                          isSelected
                            ? "bg-brand text-white hover:bg-brand-hover"
                            : "border border-slate-200 bg-white text-ink hover:border-brand hover:text-brand-text"
                        }`}
                        aria-label={`Start ${item.title}`}
                      >
                        <Play className="h-3 w-3" aria-hidden="true" />
                        Start
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-4 border-t border-slate-100 pt-3 text-xs leading-relaxed text-slate-500">
              <strong className="font-semibold text-ink">How it works:</strong> Click any scene or hit{" "}
              <span className="font-semibold text-ink">Start</span> to launch right beside you.{" "}
              <span className="font-semibold text-ink">Watch Demo</span> plays a guided walkthrough with no account required;{" "}
              <span className="font-semibold text-ink">Interactive Live</span> lets you speak or type freely.
            </div>
          </aside>

          {/* Primary Stage: Immediately Visible Above the Fold on Mobile & Desktop */}
          <div ref={stageRef} id="studio-stage" className="scroll-mt-20 lg:sticky lg:top-24 min-w-0">
            {/* Compact Stage Toolbar */}
            <div className="mb-2.5 flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm sm:mb-3 sm:rounded-2xl sm:flex-row sm:items-center sm:justify-between sm:px-4">
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-brand-text sm:text-[11px]">
                  {scenario.field} · {scenario.level}
                </p>
                <h2 className="truncate font-heading text-base font-extrabold text-ink sm:text-xl">
                  {scenario.title}
                </h2>
                <p className="mt-0.5 text-xs text-slate-600 line-clamp-2 sm:line-clamp-none">
                  {scenario.goal}
                </p>
              </div>

              <div
                role="group"
                aria-label="Session mode"
                className="grid grid-cols-2 shrink-0 rounded-lg border border-slate-200 bg-slate-50 p-1 sm:inline-flex"
              >
                <ModeButton active={mode === "watch"} onClick={() => handleModeChange("watch")}>
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  Watch Demo
                </ModeButton>
                <ModeButton active={mode === "talk"} onClick={() => handleModeChange("talk")}>
                  {signedIn ? (
                    <Mic className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  Interactive Live
                </ModeButton>
              </div>
            </div>

            {/* Live Tutor Stage Frame */}
            <div className="relative min-h-[460px] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[0_18px_45px_rgba(9,21,43,0.10)] sm:min-h-[580px] sm:rounded-2xl">
              {talkGated ? (
                <SignInGate teacherName={scenario.persona.displayName} />
              ) : (
                <TutorSession
                  key={`${mode}-${scenario.key}-${autoStartNonce}`}
                  origin="practice"
                  scenarioId={scenario.key}
                  client={client}
                  scene={scenario.scene}
                  look={look}
                  autoStart={autoStartNonce > 0}
                  preview={{
                    teacherName: scenario.persona.displayName,
                    title: scenario.title,
                    goal: scenario.goal,
                    maxMinutes: scenario.maxMinutes,
                    modes: mode === "watch" ? ["text"] : ["voice", "text"],
                  }}
                />
              )}
            </div>

            <div className="mt-2.5 flex flex-col gap-1.5 px-0.5 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
              <span>
                {mode === "watch"
                  ? `Guided scripted preview with ${scenario.persona.displayName}. Turn sound on or follow the Teaching Board.`
                  : `Live interactive session with ${scenario.persona.displayName}. Demo turns stay in this tab.`}
              </span>
              {mode === "watch" && (
                <button
                  type="button"
                  onClick={() => handleModeChange("talk")}
                  className="w-fit font-semibold text-brand-text hover:underline"
                >
                  Switch to Interactive Live →
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Capabilities Breakdown (Zero Pills) */}
      <section aria-labelledby="capabilities-heading" className="border-t border-slate-200 bg-white py-12 sm:py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand-text">
              Inside Every AI Tutor Session
            </p>
            <h2 id="capabilities-heading" className="mt-2 font-heading text-2xl font-extrabold tracking-tight text-ink sm:text-3xl lg:text-4xl">
              Built for real teaching, not generic chatbots
            </h2>
            <p className="mt-2.5 text-sm text-slate-600 sm:mt-3 sm:text-base">
              Every discipline runs on the same structured teaching engine—pairing an expressive avatar,
              an interactive Teaching Board, voice &amp; text controls, and evidence-based reports.
            </p>
          </div>

          <div className="mt-8 grid gap-4 sm:mt-10 sm:grid-cols-2 sm:gap-5 lg:grid-cols-4">
            {CAPABILITIES.map(({ icon: Icon, label, title, body }) => (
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
                <h3 className="mt-1 font-heading text-base font-bold leading-snug text-ink sm:text-lg">
                  {title}
                </h3>
                <p className="mt-2 text-sm leading-6 text-slate-600">{body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Built for Academies, Tutors & Companies */}
      <section aria-labelledby="deploy-heading" className="border-t border-slate-200 bg-surface py-12 sm:py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-4 sm:gap-6 lg:grid-cols-3">
            {DEPLOYMENT_FIT.map(({ icon: Icon, eyebrow, title, body }) => (
              <article
                key={title}
                className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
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
                <p className="mt-2 text-sm leading-6 text-slate-600">{body}</p>
              </article>
            ))}
          </div>

          <div className="mt-8 rounded-2xl bg-navy p-6 text-white sm:mt-10 sm:p-10">
            <div className="grid gap-6 lg:grid-cols-[1.25fr_0.75fr] lg:items-center lg:gap-8">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand-electric">
                  Ready To Deploy Inside Your Courses
                </p>
                <h2 id="deploy-heading" className="mt-2 font-heading text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                  Launch your academy free with AI Tutoring &amp; Live Classrooms included
                </h2>
                <ul className="mt-4 grid gap-3 text-sm text-slate-300 sm:mt-5 sm:grid-cols-2">
                  <li className="flex items-start gap-2.5">
                    <BookOpen className="mt-0.5 h-4 w-4 shrink-0 text-brand-electric" aria-hidden="true" />
                    <span>Embed custom AI Tutor scenarios inside any lesson or assignment</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <ClipboardList className="mt-0.5 h-4 w-4 shrink-0 text-brand-electric" aria-hidden="true" />
                    <span>Review learner mastery reports and mistakes in one gradebook</span>
                  </li>
                </ul>
              </div>
              <div className="flex flex-col gap-3 sm:flex-row lg:flex-col">
                <Link
                  href="/launch-your-academy"
                  className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-brand px-6 text-sm font-bold text-white transition-colors hover:bg-brand-hover"
                >
                  Launch Your Academy Free
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/live-class"
                  className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-lg border border-white/20 bg-white/5 px-6 text-sm font-semibold text-white transition-colors hover:bg-white/10"
                >
                  <Video className="h-4 w-4 text-brand-electric" aria-hidden="true" />
                  Test a 10-Min Live Class
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

function ModeButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`inline-flex min-h-10 items-center justify-center gap-1.5 rounded-md px-3 py-2 text-xs font-bold transition-colors sm:min-h-9 sm:px-3.5 ${
        active ? "bg-brand text-white shadow-sm" : "text-slate-600 hover:text-ink"
      }`}
    >
      {children}
    </button>
  );
}

function SignInGate({ teacherName }: { teacherName: string }) {
  const back = encodeURIComponent("/ai-tutor");
  return (
    <div className="flex min-h-[460px] flex-col items-center justify-center gap-5 bg-surface px-5 py-10 text-center text-ink sm:min-h-[580px] sm:px-6 sm:py-12">
      <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-tint text-brand-text sm:h-14 sm:w-14">
        <Lock className="h-6 w-6" aria-hidden="true" />
      </span>
      <div className="max-w-md">
        <h3 className="font-heading text-xl font-extrabold sm:text-2xl">
          Sign in to practise live with {teacherName}
        </h3>
        <p className="mt-2.5 text-sm leading-6 text-slate-600 sm:mt-3">
          Create a free account to speak or type freely with any AI teacher across all six disciplines.
          You can also switch back to Watch Demo anytime with no sign-in required.
        </p>
      </div>
      <div className="flex w-full max-w-xs flex-col gap-2.5 sm:flex-row sm:justify-center sm:gap-3">
        <Link
          href={`/sign-in?redirect_url=${back}`}
          className="inline-flex min-h-11 items-center justify-center rounded-lg bg-brand px-6 text-sm font-bold text-white hover:bg-brand-hover"
        >
          Sign in
        </Link>
        <Link
          href={`/sign-up?redirect_url=${back}`}
          className="inline-flex min-h-11 items-center justify-center rounded-lg border border-slate-300 bg-white px-6 text-sm font-semibold text-ink hover:border-ink"
        >
          Create free account
        </Link>
      </div>
    </div>
  );
}
