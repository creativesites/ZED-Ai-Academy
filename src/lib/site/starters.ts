/**
 * Starting points for a new academy homepage. A starter is a preset list of blocks plus a brand
 * style; everything stays editable. Copy here makes no claims about the academy (no invented
 * numbers, people or results): live blocks fill in the facts.
 */
import { createBlock, type AnyBlock, type PageData } from "./blocks.ts";
import type { CornerStyle, FontStyle } from "./brand.ts";

export type StarterId = "solo" | "school" | "exam" | "language" | "corporate" | "minimal";

export type Starter = {
  id: StarterId;
  label: string;
  description: string;
  font: FontStyle;
  corners: CornerStyle;
  build: (academyName: string) => AnyBlock[];
};

export const STARTERS: Starter[] = [
  {
    id: "solo",
    label: "Solo tutor",
    description: "You, your story and your courses",
    font: "modern",
    corners: "soft",
    build: (name) => [
      createBlock("hero", {
        variant: "split",
        title: `Learn with ${name}`,
        subtitle: "Clear lessons, live classes and personal feedback, all in one place.",
        primaryLabel: "Browse courses",
        primaryAction: "courses",
        secondaryLabel: "Join for free",
        secondaryAction: "join",
      }),
      createBlock("instructor", { variant: "single", title: "Meet your teacher" }),
      createBlock("courses", { title: "Courses", limit: 6 }),
      createBlock("live", { title: "Upcoming live classes", tone: "tinted" }),
      createBlock("testimonials", { title: "What students say" }),
      createBlock("faq", { title: "Questions" }),
      createBlock("cta", { title: "Ready to start?", buttonLabel: "Join the academy" }),
    ],
  },
  {
    id: "school",
    label: "School or college",
    description: "Departments, teachers and a full catalogue",
    font: "classic",
    corners: "sharp",
    build: (name) => [
      createBlock("hero", {
        variant: "band",
        title: `Welcome to ${name}`,
        subtitle: "Courses, live classes and resources for every student.",
        primaryLabel: "View courses",
        primaryAction: "courses",
        secondaryLabel: "Student sign in",
        secondaryAction: "signin",
      }),
      createBlock("stats", { variant: "cards" }),
      createBlock("courses", { title: "Our courses", variant: "grid", limit: 9 }),
      createBlock("instructor", { variant: "team", title: "Our teachers", tone: "tinted" }),
      createBlock("live", { title: "This week's classes" }),
      createBlock("contact", { title: "Contact the school", tone: "tinted" }),
    ],
  },
  {
    id: "exam",
    label: "Exam prep",
    description: "Focused revision with a clear path to results",
    font: "bold",
    corners: "soft",
    build: () => [
      createBlock("hero", {
        variant: "centered",
        title: "Prepare for your exams with a clear plan",
        subtitle: "Structured lessons, past paper practice and live revision classes.",
        primaryLabel: "Start revising",
        primaryAction: "courses",
      }),
      createBlock("features", {
        variant: "cards",
        title: "How it works",
        items: [
          { icon: "book", title: "Learn the topic", text: "Short lessons that explain each part of the syllabus." },
          { icon: "check", title: "Practise", text: "Quizzes and past paper questions after every lesson." },
          { icon: "video", title: "Revise live", text: "Join live classes to ask questions before the exam." },
        ],
      }),
      createBlock("courses", { title: "Revision courses", variant: "featured" }),
      createBlock("pricing", { source: "courses", title: "Prices", tone: "tinted" }),
      createBlock("faq", { title: "Questions" }),
      createBlock("cta", { variant: "card", title: "Start revising today", buttonAction: "courses", buttonLabel: "See courses" }),
    ],
  },
  {
    id: "language",
    label: "Language school",
    description: "Speaking practice, levels and live sessions",
    font: "friendly",
    corners: "round",
    build: (name) => [
      createBlock("hero", {
        variant: "split",
        title: `Speak with confidence at ${name}`,
        subtitle: "Learn at your level with lessons, speaking practice and live conversation classes.",
        primaryLabel: "Find your level",
        primaryAction: "courses",
      }),
      createBlock("courses", { title: "Choose your level", variant: "list" }),
      createBlock("live", { title: "Conversation classes", variant: "cards", tone: "tinted" }),
      createBlock("instructor", { variant: "team", title: "Your teachers" }),
      createBlock("testimonials", { variant: "spotlight" }),
      createBlock("cta", { title: "Book your first class" }),
    ],
  },
  {
    id: "corporate",
    label: "Corporate training",
    description: "Programmes for teams and organisations",
    font: "modern",
    corners: "sharp",
    build: (name) => [
      createBlock("hero", {
        variant: "photo",
        title: `Training for teams by ${name}`,
        subtitle: "Practical programmes your staff can complete at their own pace, with progress you can track.",
        primaryLabel: "Talk to us",
        primaryAction: "contact",
        secondaryLabel: "View programmes",
        secondaryAction: "courses",
      }),
      createBlock("logos", { title: "Organisations we work with" }),
      createBlock("features", {
        variant: "split",
        title: "Built for organisations",
        items: [
          { icon: "users", title: "Team enrolment", text: "Add your whole team and assign courses in one step." },
          { icon: "chart", title: "Progress reports", text: "See who has started, finished and passed." },
          { icon: "award", title: "Certificates", text: "Staff receive a certificate when they complete a course." },
        ],
      }),
      createBlock("courses", { title: "Programmes", variant: "grid" }),
      createBlock("contact", { variant: "split", title: "Plan training for your team", tone: "dark" }),
    ],
  },
  {
    id: "minimal",
    label: "Minimal",
    description: "Just the essentials",
    font: "modern",
    corners: "soft",
    build: (name) => [
      createBlock("hero", {
        variant: "centered",
        title: name,
        subtitle: "Courses and live classes.",
        primaryLabel: "Browse courses",
        primaryAction: "courses",
      }),
      createBlock("courses", { title: "Courses" }),
      createBlock("cta", { variant: "card" }),
    ],
  },
];

export function starterPage(id: StarterId, academyName: string): PageData {
  const s = STARTERS.find((x) => x.id === id) ?? STARTERS[0]!;
  return { root: { props: { title: "Home" } }, content: s.build(academyName) };
}

export function aboutPage(academyName: string): PageData {
  return {
    root: { props: { title: "About" } },
    content: [
      createBlock("hero", { variant: "centered", title: `About ${academyName}`, subtitle: "", primaryLabel: "", showProof: false }),
      createBlock("imageText", { title: "Our story", variant: "imageRight" }),
      createBlock("instructor", { variant: "team", title: "Our team", tone: "tinted" }),
      createBlock("cta", { variant: "card" }),
    ],
  };
}

export function contactPage(): PageData {
  return {
    root: { props: { title: "Contact" } },
    content: [
      createBlock("hero", { variant: "centered", title: "Contact us", subtitle: "We usually reply within one working day.", primaryLabel: "", showProof: false }),
      createBlock("contact", { variant: "cards", title: "Ways to reach us" }),
      createBlock("faq", { title: "Before you ask" }),
    ],
  };
}
