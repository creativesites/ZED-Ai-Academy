import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  BookOpen,
  Building2,
  Check,
  LayoutTemplate,
  MessageSquare,
  Users,
  Video,
} from "lucide-react";
import Layout from "@/components/layout/Layout";
import { createServiceClient } from "@/lib/supabase/server";
import { getResolvedPageMediaSlot } from "@/lib/page-media";
import PlatformReviewsSection from "@/components/sections/home2/PlatformReviewsSection";

export const metadata: Metadata = {
  title: "About CS Learn",
  description:
    "Learn about CS Learn — the multi-tenant online academy and AI learning platform built for educators, organizations, and ambitious learners.",
};

export const dynamic = "force-dynamic";

export default async function AboutPage() {
  const supabase = createServiceClient();

  const [
    { url: heroImg },
    { count: activeAcademies },
    { count: publishedCourses },
    { count: totalUsers },
  ] = await Promise.all([
    getResolvedPageMediaSlot(
      "about",
      "hero_primary",
      "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=1200&q=80&auto=format&fit=crop"
    ),
    supabase.from("companies").select("*", { count: "exact", head: true }).eq("status", "active"),
    supabase.from("courses").select("*", { count: "exact", head: true }).eq("status", "published"),
    supabase.from("profiles").select("*", { count: "exact", head: true }),
  ]);

  return (
    <Layout headerStyle={2} footerStyle={1} breadcrumbTitle="">
      {/* Editorial Header */}
      <section className="bg-navy text-white py-10 sm:py-20 lg:py-28 border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          <div className="lg:col-span-7 space-y-4 sm:space-y-6">
            <p className="text-[11px] sm:text-xs font-bold uppercase tracking-[0.2em] sm:tracking-[0.22em] text-brand-electric">
              About CS Learn
            </p>
            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.08] text-white">
              One Platform for Independent Academies and Practical Learning
            </h1>
            <p className="text-sm sm:text-lg text-slate-300 leading-relaxed max-w-2xl">
              CreativeSites Learn (CS Learn) was created in Lusaka, Zambia to make world-class digital education accessible — giving educators, schools, and training teams the tools to launch full branded academies for free while helping learners build real-world skills.
            </p>
            <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 sm:gap-4 pt-2">
              <Link
                href="/launch-your-academy"
                className="min-h-12 px-6 rounded-lg bg-brand hover:bg-brand-hover text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors"
              >
                Launch Your Academy Free
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/courses"
                className="min-h-12 px-6 rounded-lg border border-white/25 hover:bg-white/10 text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors"
              >
                Browse Public Courses
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="aspect-[4/3] rounded-xl overflow-hidden border border-white/15 bg-slate-900 shadow-2xl">
              <img
                src={heroImg}
                alt="Learners collaborating on CS Learn"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Live Real Platform Numbers */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 sm:grid-cols-3 gap-8 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
          <div className="pt-4 sm:pt-0 sm:px-6 first:pt-0 first:sm:pl-0">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
              <Building2 className="h-4 w-4 text-brand-text" />
              Active Academies
            </div>
            <p className="text-4xl font-extrabold text-ink tracking-tight">
              {activeAcademies ?? 0}
            </p>
          </div>
          <div className="pt-4 sm:pt-0 sm:px-6">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
              <BookOpen className="h-4 w-4 text-brand-text" />
              Published Courses
            </div>
            <p className="text-4xl font-extrabold text-ink tracking-tight">
              {publishedCourses ?? 0}
            </p>
          </div>
          <div className="pt-4 sm:pt-0 sm:px-6">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
              <Users className="h-4 w-4 text-brand-text" />
              Registered Members
            </div>
            <p className="text-4xl font-extrabold text-ink tracking-tight">
              {totalUsers ?? 0}
            </p>
          </div>
        </div>
      </section>

      {/* Two-Sided Architecture: Educators & Learners */}
      <section className="py-20 sm:py-24 bg-surface">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-14">
          <div className="max-w-2xl space-y-3">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand-text">
              How CS Learn Works
            </p>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-ink tracking-tight">
              Built for Both Educators and Learners
            </h2>
            <p className="text-base text-slate-600 leading-relaxed">
              Every academy on CS Learn operates as an independent site with its own identity, curriculum, and classroom — backed by shared modern infrastructure.
            </p>
          </div>

          <div className="grid lg:grid-cols-2 gap-8">
            {/* For Academies */}
            <div className="bg-white border border-slate-200 rounded-xl p-8 space-y-6">
              <div className="space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-brand-text">
                  For Academies, Schools &amp; Creators
                </p>
                <h3 className="text-2xl font-extrabold text-ink">
                  Launch a Full Multi-Page Academy Site — Free
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  No developer or upfront subscription required. Start with 8 distinct multi-page site templates and customize every page visually.
                </p>
              </div>

              <ul className="space-y-3 text-sm text-slate-700">
                {[
                  "Drag-and-drop visual Site Builder for Home, Courses, About, Contact & custom pages",
                  "Structured Course Studio with rich lessons, quizzes, and public catalog opt-in",
                  "Live classroom with scheduling, video sessions, study materials, and gradebooks",
                  "Configurable AI Teachers for interactive learner practice and viva assessments",
                ].map((point) => (
                  <li key={point} className="flex items-start gap-2.5">
                    <Check className="h-4 w-4 text-brand-text shrink-0 mt-0.5" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>

              <div className="pt-2">
                <Link
                  href="/launch-your-academy"
                  className="inline-flex items-center gap-2 text-sm font-bold text-brand-text hover:underline"
                >
                  Create your free academy <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>

            {/* For Learners */}
            <div className="bg-white border border-slate-200 rounded-xl p-8 space-y-6">
              <div className="space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-brand-text">
                  For Students &amp; Professionals
                </p>
                <h3 className="text-2xl font-extrabold text-ink">
                  Learn Practical Skills That Carry Proof
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Join one or multiple academies under a single account, track all your classes in one hub, and practice actively instead of passively watching videos.
                </p>
              </div>

              <ul className="space-y-3 text-sm text-slate-700">
                {[
                  "Browse public courses across academies in the Public Courses Directory",
                  "Switch between all your academies and see your exact role from one dropdown",
                  "Practice concepts interactively with lesson-aware AI Tutors and study packs",
                  "Earn completion certificates with unique public verification URLs",
                ].map((point) => (
                  <li key={point} className="flex items-start gap-2.5">
                    <Check className="h-4 w-4 text-brand-text shrink-0 mt-0.5" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>

              <div className="pt-2">
                <Link
                  href="/courses"
                  className="inline-flex items-center gap-2 text-sm font-bold text-brand-text hover:underline"
                >
                  Explore public courses <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>

          {/* Core Capabilities Row */}
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5 pt-4">
            {[
              {
                icon: LayoutTemplate,
                title: "Visual Site Builder",
                desc: "Every tenant builds a real multi-page website, not a rigid one-pager.",
              },
              {
                icon: Video,
                title: "Live Classrooms",
                desc: "Integrated timetables, live sessions, assignments, and announcements.",
              },
              {
                icon: MessageSquare,
                title: "AI Practice Studio",
                desc: "Voice, text, and interactive board coaching tailored to course objectives.",
              },
              {
                icon: Award,
                title: "Verified Credentials",
                desc: "Tamper-resistant certificates anyone can verify online.",
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
                  <div className="h-10 w-10 rounded-lg bg-brand-soft text-brand-text flex items-center justify-center">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h4 className="text-base font-extrabold text-ink">{item.title}</h4>
                  <p className="text-xs text-slate-600 leading-relaxed">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Real Platform Reviews */}
      <PlatformReviewsSection />

      {/* Closing CTA */}
      <section className="py-20 bg-navy text-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center space-y-6">
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
            Ready to Start Teaching or Learning?
          </h2>
          <p className="text-base text-slate-300 max-w-2xl mx-auto">
            Launch your own branded academy for free today, or browse public courses published across the platform.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
            <Link
              href="/launch-your-academy"
              className="h-12 px-7 rounded-lg bg-brand hover:bg-brand-hover text-white text-sm font-bold inline-flex items-center gap-2 transition-colors"
            >
              Launch Your Academy Free
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/contact"
              className="h-12 px-7 rounded-lg border border-white/25 hover:bg-white/10 text-white text-sm font-bold inline-flex items-center gap-2 transition-colors"
            >
              Contact Our Team
            </Link>
          </div>
        </div>
      </section>
    </Layout>
  );
}
