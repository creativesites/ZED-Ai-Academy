"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowRight,
  Award,
  BookOpen,
  Building2,
  CalendarCheck2,
  Check,
  GraduationCap,
  LayoutTemplate,
  Sparkles,
  Users,
  Video,
} from "lucide-react";

type ClientTrackKey = "academies" | "tutors" | "companies";

type ClientTrack = {
  key: ClientTrackKey;
  tabLabel: string;
  eyebrow: string;
  headline: string;
  summary: string;
  icon: typeof GraduationCap;
  highlights: string[];
  workflowTitle: string;
  workflowSteps: { step: string; title: string; detail: string }[];
  primaryCta: { label: string; href: string };
  secondaryCta: { label: string; href: string };
};

const CLIENT_TRACKS: readonly ClientTrack[] = [
  {
    key: "academies",
    tabLabel: "Academies & Schools",
    eyebrow: "For Training Academies & Schools",
    headline: "Run your entire branded campus—website, courses, cohorts, and live classrooms—in one system",
    summary:
      "Replace disconnected website builders, video call subscriptions, and spreadsheet gradebooks with a multi-page academy portal you control completely.",
    icon: GraduationCap,
    highlights: [
      "Choose from 8 multi-page site templates and drag-and-drop custom Home, Courses, About, and Contact pages",
      "Organize learners into cohorts with recurring weekly timetables, attendance logs, and study materials",
      "Assign multiple instructors and academy admins with strict role-based workspace access",
      "Opt selected courses into the CS Learn Public Courses Directory to attract new students",
    ],
    workflowTitle: "How an academy runs on CS Learn",
    workflowSteps: [
      {
        step: "01",
        title: "Design your branded multi-page site",
        detail: "Apply your logo, colors, and pick a layout template with live preview before publishing.",
      },
      {
        step: "02",
        title: "Publish courses & cohort schedules",
        detail: "Build structured lessons, quizzes, assignments, and attach AI Tutor practice rooms.",
      },
      {
        step: "03",
        title: "Teach live & issue verified certificates",
        detail: "Launch cohort classes inside your portal and award publicly verifiable certificates.",
      },
    ],
    primaryCta: { label: "Launch Your Academy Free", href: "/launch-your-academy" },
    secondaryCta: { label: "Try 10-Min Live Class", href: "/live-class" },
  },
  {
    key: "tutors",
    tabLabel: "Independent Tutors",
    eyebrow: "For Independent Tutors & Coaches",
    headline: "Look like a full academy from day one and scale your teaching between live lessons",
    summary:
      "Stop juggling WhatsApp PDFs and expiring meeting links. Give your students a clean branded portal with built-in live video rooms and 24/7 AI Tutor practice.",
    icon: Users,
    highlights: [
      "Launch a polished tutor website in minutes—no coding or WordPress maintenance required",
      "Host live 1-on-1 or small-group classes directly in the browser with screen sharing and whiteboard",
      "Give students 24/7 AI Tutor drills for exam prep, code review, speaking, or revision between classes",
      "Keep lesson notes, quizzes, homework, and student progress organized in one place",
    ],
    workflowTitle: "How a tutor scales with CS Learn",
    workflowSteps: [
      {
        step: "01",
        title: "Launch your personal teaching portal",
        detail: "Publish your bio, courses, and contact form under your own academy link—free to start.",
      },
      {
        step: "02",
        title: "Teach live without third-party video tools",
        detail: "Run scheduled sessions or private bookings right inside your classroom workspace.",
      },
      {
        step: "03",
        title: "Multiply impact with AI practice",
        detail: "Let the AI Tutor walk students through step-by-step drills and deliver feedback reports.",
      },
    ],
    primaryCta: { label: "Create Your Tutor Portal Free", href: "/launch-your-academy" },
    secondaryCta: { label: "Try the AI Tutor Studio", href: "/ai-tutor" },
  },
  {
    key: "companies",
    tabLabel: "Companies Training Staff",
    eyebrow: "For Companies & Corporate Training Teams",
    headline: "Onboard new hires faster and upskill teams with measurable internal training portals",
    summary:
      "Give HR, L&D, and department leads a private branded company academy for SOP training, AI adoption, live workshops, and verifiable completion records.",
    icon: Building2,
    highlights: [
      "Isolate internal training inside your private company tenant with role-scoped staff access",
      "Simulate real workplace scenarios—AI prompting, sales pitches, customer intake, or engineering reviews—using the AI Tutor",
      "Run live company workshops and recurring department sessions with attendance tracking",
      "Track quiz scores, course completion, and issue verifiable internal certificates per employee",
    ],
    workflowTitle: "How companies train employees on CS Learn",
    workflowSteps: [
      {
        step: "01",
        title: "Set up your private company academy",
        detail: "Brand your internal portal and invite managers, trainers, and employees by department.",
      },
      {
        step: "02",
        title: "Combine courses, live workshops & AI drills",
        detail: "Blend self-paced onboarding modules with live Q&A sessions and interactive AI role-plays.",
      },
      {
        step: "03",
        title: "Verify mastery across every team",
        detail: "Review assessment scores, attendance logs, and verified certificates in one dashboard.",
      },
    ],
    primaryCta: { label: "Start Your Company Academy Free", href: "/launch-your-academy" },
    secondaryCta: { label: "Test a Live Workshop Room", href: "/live-class" },
  },
];

const SYSTEM_MODULES = [
  {
    icon: LayoutTemplate,
    category: "Brand & Website",
    title: "Visual Multi-Page Site Builder",
    description:
      "Every tenant gets a customizable website with 8 genuinely distinct templates, drag-and-drop content blocks, live preview, Home, Courses, About, Contact, and unlimited custom pages.",
    ctaLabel: "Launch Your Site Free",
    href: "/launch-your-academy",
  },
  {
    icon: Sparkles,
    category: "AI Teaching Engine",
    title: "General Multi-Subject AI Tutor",
    description:
      "Interactive AI teachers for AI prompting, coding, business, math, healthcare, and languages—complete with a live Teaching Board, voice or text input, 2D/3D avatars, and post-session reports.",
    ctaLabel: "Try 6 Live AI Scenes",
    href: "/ai-tutor",
  },
  {
    icon: Video,
    category: "Synchronous Teaching",
    title: "Built-In HD Live Classrooms",
    description:
      "Browser-native video classrooms with screen sharing, interactive whiteboard, chat, raise-hand controls, recurring timetables, and 1-on-1 bookings—no separate video subscriptions.",
    ctaLabel: "Start 10-Min Test Class",
    href: "/live-class",
  },
  {
    icon: BookOpen,
    category: "Curriculum & Assessment",
    title: "Course, Quiz & Assignment Studio",
    description:
      "Author multi-module courses with rich lessons, video embeds, auto-graded quizzes, downloadable files, and optional publishing to the CS Learn Public Courses Directory.",
    ctaLabel: "Explore Public Courses",
    href: "/courses",
  },
  {
    icon: CalendarCheck2,
    category: "Operations",
    title: "Cohorts, Attendance & Gradebook",
    description:
      "Group learners or departments into cohorts, publish weekly schedules, log live session attendance, review AI Tutor reports, and track every student's progress from one admin hub.",
    ctaLabel: "Build Your Academy Free",
    href: "/launch-your-academy",
  },
  {
    icon: Award,
    category: "Credentials",
    title: "Verifiable Digital Certificates",
    description:
      "Automatically generate branded completion certificates with unique public verification URLs so graduates and employees can share proven credentials with employers or HR.",
    ctaLabel: "Get Started Free",
    href: "/launch-your-academy",
  },
] as const;

export default function SystemFeaturesSection() {
  const [activeKey, setActiveKey] = useState<ClientTrackKey>("academies");
  const activeTrack = CLIENT_TRACKS.find((t) => t.key === activeKey) ?? CLIENT_TRACKS[0];
  const ActiveIcon = activeTrack.icon;

  return (
    <section
      id="features"
      aria-labelledby="system-features-heading"
      className="bg-white py-12 sm:py-20 lg:py-24 border-b border-slate-200 overflow-x-clip"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between lg:gap-6">
          <div className="max-w-3xl">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-brand-text sm:text-xs sm:tracking-[0.2em]">
              CreativeSites Learn Platform Features
            </p>
            <h2
              id="system-features-heading"
              className="mt-2 font-heading text-2xl font-extrabold tracking-tight text-ink sm:text-4xl lg:text-5xl"
            >
              One Complete System for Academies, Tutors &amp; Corporate Training
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
              Everything you need to build a custom learning site, deliver live interactive classes,
              coach with an AI Tutor, and verify learner outcomes—free to launch today.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2.5 sm:flex sm:flex-wrap sm:gap-3 shrink-0">
            <Link
              href="/ai-tutor"
              className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-[11px] font-bold uppercase tracking-wider text-ink transition-colors hover:border-ink sm:px-4 sm:text-xs"
            >
              <Sparkles className="h-4 w-4 shrink-0 text-brand-text" aria-hidden="true" />
              <span>AI Tutor</span>
            </Link>
            <Link
              href="/live-class"
              className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg bg-navy px-3 text-[11px] font-bold uppercase tracking-wider text-white transition-colors hover:bg-ink-hover sm:px-4 sm:text-xs"
            >
              <Video className="h-4 w-4 shrink-0 text-brand-electric" aria-hidden="true" />
              <span className="sm:hidden">Live Class</span>
              <span className="hidden sm:inline">Try 10-Min Live Class</span>
            </Link>
          </div>
        </div>

        {/* Part 1: Target Client Switcher (Academies | Tutors | Companies) — 1-Row Thumb Tabs on Mobile */}
        <div className="mt-8 sm:mt-12">
          <div
            role="tablist"
            aria-label="Choose your organization type"
            className="grid grid-cols-3 gap-1.5 rounded-xl border border-slate-200 bg-slate-50 p-1.5 sm:gap-2"
          >
            {CLIENT_TRACKS.map((track) => {
              const Icon = track.icon;
              const isActive = track.key === activeTrack.key;
              const shortLabel =
                track.key === "academies"
                  ? "Academies"
                  : track.key === "tutors"
                    ? "Tutors"
                    : "Companies";
              return (
                <button
                  key={track.key}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveKey(track.key)}
                  className={`flex min-h-11 flex-col items-center justify-center gap-1 rounded-lg px-2 py-2.5 text-center text-xs font-bold transition-all sm:flex-row sm:gap-2.5 sm:px-4 sm:py-3.5 sm:text-sm ${
                    isActive
                      ? "bg-navy text-white shadow-sm"
                      : "text-slate-700 hover:bg-white hover:text-ink"
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 shrink-0 ${isActive ? "text-brand-electric" : "text-brand-text"}`}
                    aria-hidden="true"
                  />
                  <span className="sm:hidden">{shortLabel}</span>
                  <span className="hidden sm:inline">{track.tabLabel}</span>
                </button>
              );
            })}
          </div>

          {/* Active Track Spotlight Card */}
          <div
            role="tabpanel"
            className="mt-4 grid gap-6 overflow-hidden rounded-xl border border-slate-200 bg-surface p-5 sm:rounded-2xl sm:p-8 lg:grid-cols-[1.15fr_0.85fr] lg:p-10"
          >
            <div className="flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-tint text-brand-text">
                    <ActiveIcon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-brand-text sm:text-xs sm:tracking-[0.18em]">
                    {activeTrack.eyebrow}
                  </p>
                </div>

                <h3 className="mt-3.5 font-heading text-xl font-extrabold leading-tight text-ink sm:mt-4 sm:text-3xl">
                  {activeTrack.headline}
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-slate-600 sm:mt-3 sm:text-base">
                  {activeTrack.summary}
                </p>

                <ul className="mt-5 space-y-2.5 sm:mt-6 sm:space-y-3">
                  {activeTrack.highlights.map((item) => (
                    <li key={item} className="flex items-start gap-2.5 text-sm text-slate-700">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-brand-text" aria-hidden="true" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-6 flex flex-col gap-2.5 sm:mt-8 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
                <Link
                  href={activeTrack.primaryCta.href}
                  className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-brand px-5 text-sm font-bold text-white transition-colors hover:bg-brand-hover sm:min-h-11 sm:w-auto"
                >
                  {activeTrack.primaryCta.label}
                  <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                </Link>
                <Link
                  href={activeTrack.secondaryCta.href}
                  className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-5 text-sm font-semibold text-ink transition-colors hover:border-ink sm:min-h-11 sm:w-auto"
                >
                  {activeTrack.secondaryCta.label}
                </Link>
              </div>
            </div>

            {/* Right Column: Structured 3-Step Workflow inside Dark Navy Panel */}
            <div className="flex flex-col justify-between rounded-xl bg-navy p-6 text-white sm:p-7">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-brand-electric">
                  End-To-End Workflow
                </p>
                <h4 className="mt-1.5 font-heading text-lg font-extrabold text-white">
                  {activeTrack.workflowTitle}
                </h4>

                <ol className="mt-6 space-y-5">
                  {activeTrack.workflowSteps.map((ws) => (
                    <li key={ws.step} className="flex items-start gap-3.5 border-b border-white/10 pb-4 last:border-b-0 last:pb-0">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-white/10 font-mono text-xs font-bold text-brand-electric">
                        {ws.step}
                      </span>
                      <div>
                        <p className="text-sm font-bold text-white">{ws.title}</p>
                        <p className="mt-1 text-xs leading-relaxed text-slate-300">{ws.detail}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>

              <div className="mt-6 border-t border-white/10 pt-4 text-xs text-slate-300">
                Joining as an academy, tutor, or company training portal is{" "}
                <strong className="font-semibold text-white">free right now</strong> with full access to the site builder, live classrooms, and AI Tutor.
              </div>
            </div>
          </div>
        </div>

        {/* Part 2: Core System Modules (6-Card Architecture Grid) */}
        <div className="mt-16">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand-text">
                Core Platform Modules
              </p>
              <h3 className="mt-1 font-heading text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
                Every capability built directly into CreativeSites Learn
              </h3>
            </div>
            <p className="text-xs font-medium text-slate-500">
              No plugins to stitch together · Ready in minutes
            </p>
          </div>

          <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {SYSTEM_MODULES.map(({ icon: Icon, category, title, description, ctaLabel, href }) => (
              <article
                key={title}
                className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 transition-all hover:border-brand/40 hover:shadow-md"
              >
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-brand-tint text-brand-text">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span className="text-[11px] font-bold uppercase tracking-[0.15em] text-slate-400">
                      {category}
                    </span>
                  </div>
                  <h4 className="mt-5 font-heading text-lg font-extrabold text-ink">{title}</h4>
                  <p className="mt-2 text-sm leading-6 text-slate-600">{description}</p>
                </div>

                <div className="mt-6 border-t border-slate-100 pt-4">
                  <Link
                    href={href}
                    className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brand-text transition-colors hover:text-brand-hover"
                  >
                    {ctaLabel}
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
