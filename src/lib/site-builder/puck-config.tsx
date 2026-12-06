"use client";

import React, { createContext, useContext, useState } from "react";
import Link from "next/link";
import type { Config, CustomField } from "@puckeditor/core";
import {
  ArrowRight,
  Check,
  ChevronDown,
  Sparkles,
  BookOpen,
  Users,
  Award,
  Clock,
  ShieldCheck,
  Rocket,
  GraduationCap,
  Play,
  Star,
  Quote,
  Upload,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  resolveSiteHref,
  type SiteLiveContext,
  type ButtonRadius,
} from "./types";
import { TenantCoursesCatalog } from "@/components/tenant/TenantCoursesCatalog";
import { TenantContactForm } from "@/components/site-builder/TenantContactForm";
import { DEFAULT_PRIMARY_COLOR } from "@/lib/brand";
import { FileUpload } from "@/components/creator/blocks/file-upload";

const SiteLiveCtx = createContext<SiteLiveContext | null>(null);

export function SiteLiveProvider({
  value,
  children,
}: {
  value: SiteLiveContext;
  children: React.ReactNode;
}) {
  return <SiteLiveCtx.Provider value={value}>{children}</SiteLiveCtx.Provider>;
}

export function useSiteLive(): SiteLiveContext {
  const ctx = useContext(SiteLiveCtx);
  if (!ctx) {
    return {
      tenant: {
        id: "preview",
        name: "Your Academy",
        slug: "preview",
        logo_url: null,
        primary_color: DEFAULT_PRIMARY_COLOR,
      },
      courses: [],
      stats: { students: 120, courses: 6, completions: 94, successRate: "96%" },
      contactInfo: {
        email: "hello@academy.edu",
        phone: "",
        whatsapp: "",
        address: "Online",
        hours: "Mon – Fri, 8AM – 5PM",
      },
      theme: {
        primaryColor: DEFAULT_PRIMARY_COLOR,
        secondaryColor: "#09152B",
        accentColor: "#FFC400",
        surfaceMode: "light",
        fontPairing: "modern",
        buttonRadius: "xl",
      },
      isEditorPreview: true,
    };
  }
  return ctx;
}

function btnRadiusClass(radius?: ButtonRadius): string {
  if (radius === "none") return "rounded-none";
  if (radius === "md") return "rounded-lg";
  if (radius === "full") return "rounded-full";
  return "rounded-xl";
}

function ImageUploadField({
  value,
  onChange,
  label,
}: {
  value: string;
  onChange: (val: string) => void;
  label?: string;
}) {
  const { tenant } = useSiteLive();
  const [showUpload, setShowUpload] = useState(false);

  return (
    <div className="space-y-2">
      {label && <div className="text-xs font-semibold text-slate-700">{label}</div>}
      <input
        type="text"
        value={value || ""}
        onChange={(e) => onChange(e.target.value)}
        placeholder="https://... or upload below"
        className="w-full h-9 px-2.5 rounded-lg border border-slate-300 text-xs bg-white text-slate-900"
      />
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setShowUpload((v) => !v)}
          className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-blue-600 hover:underline cursor-pointer"
        >
          <Upload className="h-3 w-3" />
          {showUpload ? "Hide Uploader" : "Upload Image"}
        </button>
        {value && (
          <button
            type="button"
            onClick={() => onChange("")}
            className="text-[11px] font-semibold text-rose-600 hover:underline cursor-pointer"
          >
            Clear
          </button>
        )}
      </div>
      {showUpload && (
        <div className="p-2 rounded-xl border border-slate-200 bg-slate-50">
          <FileUpload
            courseId="site-assets"
            tenantSlug={tenant.slug}
            folder="site-builder"
            accept="image/*"
            isImage={true}
            currentUrl={value || ""}
            onUpload={(url) => {
              onChange(url);
              setShowUpload(false);
            }}
          />
        </div>
      )}
    </div>
  );
}

const imageField = (label: string): CustomField<string> => ({
  type: "custom",
  label,
  render: ({ value, onChange }) => (
    <ImageUploadField value={value || ""} onChange={onChange} />
  ),
});

const ICON_MAP = {
  sparkles: Sparkles,
  book: BookOpen,
  users: Users,
  award: Award,
  clock: Clock,
  shield: ShieldCheck,
  rocket: Rocket,
  grad: GraduationCap,
  star: Star,
};

function RenderIcon({ name, className }: { name?: string; className?: string }) {
  const Icon = ICON_MAP[(name as keyof typeof ICON_MAP) || "sparkles"] || Sparkles;
  return <Icon className={className} />;
}

function FAQAccordionList({
  items,
  isDark,
}: {
  items: Array<{ question: string; answer: string }>;
  isDark: boolean;
}) {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <div className="space-y-3">
      {(items || []).map((item, idx) => {
        const isOpen = openIdx === idx;
        return (
          <div
            key={idx}
            className={cn(
              "rounded-2xl border transition-colors overflow-hidden",
              isDark
                ? "bg-white/[0.04] border-white/10"
                : "bg-white border-slate-200/80 shadow-2xs"
            )}
          >
            <button
              type="button"
              onClick={() => setOpenIdx(isOpen ? null : idx)}
              className="w-full px-6 py-4 flex items-center justify-between gap-4 text-left cursor-pointer"
            >
              <span className={cn("font-bold text-sm sm:text-base", isDark ? "text-white" : "text-slate-900")}>
                {item.question}
              </span>
              <ChevronDown
                className={cn(
                  "h-4 w-4 shrink-0 transition-transform",
                  isOpen && "rotate-180",
                  isDark ? "text-slate-400" : "text-slate-500"
                )}
              />
            </button>
            {isOpen && (
              <div
                className={cn(
                  "px-6 pb-5 text-sm leading-relaxed border-t pt-3",
                  isDark ? "text-slate-300 border-white/10" : "text-slate-600 border-slate-100"
                )}
              >
                {item.answer}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

export const tenantPuckConfig: Config = {
  categories: {
    heroes: {
      title: "Hero Sections",
      components: ["HeroSplit", "HeroEditorial", "HeroMinimal", "HeroShowcase"],
    },
    academy: {
      title: "Live Academy Data",
      components: ["CourseCatalog", "StatsBar", "ContactForm"],
    },
    content: {
      title: "Story & Curriculum",
      components: ["PageHeader", "SplitSection", "FeatureGrid", "ProgramsGrid", "FacultyGrid", "RichText", "VideoShowcase", "LogoCloud"],
    },
    conversion: {
      title: "Social Proof & CTAs",
      components: ["Testimonials", "FAQAccordion", "PricingTiers", "CTABanner", "Spacer"],
    },
  },
  components: {
    // ------------------------------------------------------------------------
    // 1. HERO: Split Image + Content
    // ------------------------------------------------------------------------
    HeroSplit: {
      label: "Split Hero",
      fields: {
        eyebrow: { type: "text", label: "Eyebrow Badge" },
        headline: { type: "text", label: "Headline" },
        subheadline: { type: "textarea", label: "Subheadline" },
        primaryCtaLabel: { type: "text", label: "Primary Button Label" },
        primaryCtaHref: { type: "text", label: "Primary Button Link" },
        secondaryCtaLabel: { type: "text", label: "Secondary Button Label" },
        secondaryCtaHref: { type: "text", label: "Secondary Button Link" },
        imageUrl: imageField("Hero Image"),
        imagePosition: {
          type: "radio",
          label: "Image Side",
          options: [
            { label: "Right", value: "right" },
            { label: "Left", value: "left" },
          ],
        },
        tone: {
          type: "select",
          label: "Section Background",
          options: [
            { label: "Surface (Auto)", value: "auto" },
            { label: "Clean White", value: "light" },
            { label: "Deep Navy Dark", value: "dark" },
            { label: "Warm Ivory", value: "warm" },
          ],
        },
      },
      defaultProps: {
        eyebrow: "Modern Online Academy",
        headline: "Build Practical Skills That Move Your Career Forward",
        subheadline:
          "Hands-on courses, live mentorship cohorts, and verified credentials designed for ambitious learners.",
        primaryCtaLabel: "Browse Courses",
        primaryCtaHref: "/courses",
        secondaryCtaLabel: "Our Story",
        secondaryCtaHref: "/about",
        imageUrl: "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?q=80&w=1400&auto=format&fit=crop",
        imagePosition: "right",
        tone: "auto",
      },
      render: ({
        eyebrow,
        headline,
        subheadline,
        primaryCtaLabel,
        primaryCtaHref,
        secondaryCtaLabel,
        secondaryCtaHref,
        imageUrl,
        imagePosition,
        tone,
      }) => {
        const { tenant, theme } = useSiteLive();
        const isDark = tone === "dark" || (tone === "auto" && theme.surfaceMode === "dark");
        const isWarm = tone === "warm" || (tone === "auto" && theme.surfaceMode === "warm");
        const brand = theme.primaryColor || tenant.primary_color || DEFAULT_PRIMARY_COLOR;
        const rad = btnRadiusClass(theme.buttonRadius);

        return (
          <section
            className={cn(
              "py-16 sm:py-24 px-4 sm:px-6",
              isDark ? "bg-[#091224] text-white" : isWarm ? "bg-[#f8f4ec] text-stone-900" : "bg-white text-slate-900"
            )}
          >
            <div className="max-w-7xl mx-auto grid lg:grid-cols-12 gap-10 lg:gap-14 items-center">
              <div
                className={cn(
                  "lg:col-span-6 space-y-6",
                  imagePosition === "left" && "lg:order-2"
                )}
              >
                {eyebrow && (
                  <span
                    className={cn(
                      "site-eyebrow inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider",
                      isDark ? "bg-white/10 text-white" : "bg-slate-100 text-slate-700"
                    )}
                  >
                    <span className="h-2 w-2 rounded-full" style={{ backgroundColor: brand }} />
                    {eyebrow}
                  </span>
                )}
                <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.08]">
                  {headline}
                </h1>
                {subheadline && (
                  <p className={cn("text-base sm:text-lg leading-relaxed max-w-xl", isDark ? "text-slate-300" : "text-slate-600")}>
                    {subheadline}
                  </p>
                )}
                <div className="flex flex-wrap items-center gap-3 pt-2">
                  {primaryCtaLabel && (
                    <Link
                      href={resolveSiteHref(tenant.slug, primaryCtaHref || "/courses")}
                      className={cn(
                        "h-12 px-6 text-sm font-bold text-white inline-flex items-center gap-2 shadow-sm hover:opacity-95 transition-opacity",
                        rad
                      )}
                      style={{ backgroundColor: brand }}
                    >
                      {primaryCtaLabel} <ArrowRight className="h-4 w-4" />
                    </Link>
                  )}
                  {secondaryCtaLabel && (
                    <Link
                      href={resolveSiteHref(tenant.slug, secondaryCtaHref || "/about")}
                      className={cn(
                        "h-12 px-6 text-sm font-bold border inline-flex items-center gap-2 transition-colors",
                        rad,
                        isDark
                          ? "border-white/20 text-white hover:bg-white/10"
                          : "border-slate-300 text-slate-800 hover:bg-slate-50"
                      )}
                    >
                      {secondaryCtaLabel}
                    </Link>
                  )}
                </div>
              </div>

              <div className={cn("lg:col-span-6", imagePosition === "left" && "lg:order-1")}>
                <div
                  className={cn(
                    "relative aspect-[4/3] rounded-3xl overflow-hidden border shadow-xl",
                    isDark ? "border-white/10 bg-slate-900" : "border-slate-200/80 bg-slate-100"
                  )}
                >
                  {imageUrl ? (
                    <img src={imageUrl} alt={headline || "Hero"} className="w-full h-full object-cover" />
                  ) : (
                    <div
                      className="w-full h-full flex items-center justify-center text-white/80"
                      style={{ backgroundColor: brand }}
                    >
                      <GraduationCap className="h-16 w-16" />
                    </div>
                  )}
                </div>
              </div>
            </div>
          </section>
        );
      },
    },

    // ------------------------------------------------------------------------
    // 2. HERO: Full-Bleed Editorial Banner
    // ------------------------------------------------------------------------
    HeroEditorial: {
      label: "Editorial Full-Bleed Hero",
      fields: {
        eyebrow: { type: "text", label: "Kicker / Eyebrow" },
        headline: { type: "text", label: "Headline" },
        subheadline: { type: "textarea", label: "Lead Paragraph" },
        ctaLabel: { type: "text", label: "Primary Button" },
        ctaHref: { type: "text", label: "Primary Link" },
        backgroundImageUrl: imageField("Background Image"),
        overlayOpacity: {
          type: "select",
          label: "Overlay Strength",
          options: [
            { label: "Balanced (60%)", value: "60" },
            { label: "Deep Contrast (75%)", value: "75" },
            { label: "Light Tint (45%)", value: "45" },
          ],
        },
        alignment: {
          type: "radio",
          label: "Text Alignment",
          options: [
            { label: "Left", value: "left" },
            { label: "Center", value: "center" },
          ],
        },
      },
      defaultProps: {
        eyebrow: "Admissions Open • 2026",
        headline: "An Institution Built for Real-World Mastery",
        subheadline:
          "Structured academic programs, live seminars, and guided studio projects crafted by industry leaders.",
        ctaLabel: "Explore Programs",
        ctaHref: "/courses",
        backgroundImageUrl:
          "https://images.unsplash.com/photo-1523050854058-8df90110c9f1?q=80&w=1600&auto=format&fit=crop",
        overlayOpacity: "60",
        alignment: "left",
      },
      render: ({
        eyebrow,
        headline,
        subheadline,
        ctaLabel,
        ctaHref,
        backgroundImageUrl,
        overlayOpacity,
        alignment,
      }) => {
        const { tenant, theme } = useSiteLive();
        const brand = theme.primaryColor || tenant.primary_color || DEFAULT_PRIMARY_COLOR;
        const rad = btnRadiusClass(theme.buttonRadius);
        const opacity = Number(overlayOpacity || 60) / 100;

        return (
          <section className="relative min-h-[540px] sm:min-h-[600px] flex items-center px-4 sm:px-6 py-24 overflow-hidden bg-slate-950 text-white">
            {backgroundImageUrl && (
              <img
                src={backgroundImageUrl}
                alt=""
                className="absolute inset-0 w-full h-full object-cover"
              />
            )}
            <div
              className="absolute inset-0"
              style={{
                background: `linear-gradient(120deg, rgba(5,13,32,${Math.min(0.92, opacity + 0.15)}) 0%, rgba(9,21,43,${opacity}) 100%)`,
              }}
            />
            <div className="relative z-10 max-w-7xl mx-auto w-full">
              <div className={cn("max-w-3xl space-y-6", alignment === "center" && "mx-auto text-center")}>
                {eyebrow && (
                  <p className="site-eyebrow text-xs font-bold uppercase tracking-[0.25em] text-white/80">
                    {eyebrow}
                  </p>
                )}
                <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.06]">
                  {headline}
                </h1>
                {subheadline && (
                  <p className="text-base sm:text-xl text-white/80 leading-relaxed">
                    {subheadline}
                  </p>
                )}
                {ctaLabel && (
                  <div className={cn("pt-2 flex flex-wrap gap-3", alignment === "center" && "justify-center")}>
                    <Link
                      href={resolveSiteHref(tenant.slug, ctaHref || "/courses")}
                      className={cn(
                        "h-12 px-7 text-sm font-bold text-white inline-flex items-center gap-2 shadow-lg hover:opacity-95",
                        rad
                      )}
                      style={{ backgroundColor: brand }}
                    >
                      {ctaLabel} <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </section>
        );
      },
    },

    // ------------------------------------------------------------------------
    // 3. HERO: Minimal Typographic
    // ------------------------------------------------------------------------
    HeroMinimal: {
      label: "Minimal Typographic Hero",
      fields: {
        eyebrow: { type: "text", label: "Label" },
        headline: { type: "text", label: "Display Headline" },
        subheadline: { type: "textarea", label: "Description" },
        ctaLabel: { type: "text", label: "Button Label" },
        ctaHref: { type: "text", label: "Button Link" },
        secondaryLabel: { type: "text", label: "Secondary Link Label" },
        secondaryHref: { type: "text", label: "Secondary Link" },
      },
      defaultProps: {
        eyebrow: "Independent Learning Studio",
        headline: "Learn deeply. Build with clarity.",
        subheadline: "Focused courses without noise — designed for thinkers, builders, and lifelong learners.",
        ctaLabel: "View Catalog",
        ctaHref: "/courses",
        secondaryLabel: "About the Studio",
        secondaryHref: "/about",
      },
      render: ({ eyebrow, headline, subheadline, ctaLabel, ctaHref, secondaryLabel, secondaryHref }) => {
        const { tenant, theme } = useSiteLive();
        const isDark = theme.surfaceMode === "dark";
        const brand = theme.primaryColor || tenant.primary_color || DEFAULT_PRIMARY_COLOR;
        const rad = btnRadiusClass(theme.buttonRadius);

        return (
          <section className={cn("py-24 sm:py-32 px-4 sm:px-6 border-b", isDark ? "border-white/10" : "border-slate-200/80")}>
            <div className="max-w-4xl mx-auto text-center space-y-7">
              {eyebrow && (
                <div className="site-eyebrow text-xs font-bold uppercase tracking-[0.25em] opacity-60">
                  {eyebrow}
                </div>
              )}
              <h1 className="text-4xl sm:text-6xl lg:text-7xl font-extrabold tracking-tight leading-[1.03]">
                {headline}
              </h1>
              {subheadline && (
                <p className={cn("text-lg sm:text-xl max-w-2xl mx-auto leading-relaxed", isDark ? "text-slate-400" : "text-slate-600")}>
                  {subheadline}
                </p>
              )}
              <div className="flex flex-wrap items-center justify-center gap-4 pt-3">
                {ctaLabel && (
                  <Link
                    href={resolveSiteHref(tenant.slug, ctaHref || "/courses")}
                    className={cn("h-12 px-7 text-sm font-bold text-white inline-flex items-center gap-2", rad)}
                    style={{ backgroundColor: brand }}
                  >
                    {ctaLabel} <ArrowRight className="h-4 w-4" />
                  </Link>
                )}
                {secondaryLabel && (
                  <Link
                    href={resolveSiteHref(tenant.slug, secondaryHref || "/about")}
                    className={cn(
                      "h-12 px-6 text-sm font-bold inline-flex items-center gap-1.5 underline underline-offset-4",
                      isDark ? "text-slate-300 hover:text-white" : "text-slate-700 hover:text-slate-950"
                    )}
                  >
                    {secondaryLabel}
                  </Link>
                )}
              </div>
            </div>
          </section>
        );
      },
    },

    // ------------------------------------------------------------------------
    // 4. HERO: Dark Bootcamp / Cohort Showcase
    // ------------------------------------------------------------------------
    HeroShowcase: {
      label: "Bootcamp / Cohort Showcase Hero",
      fields: {
        badge: { type: "text", label: "Cohort Pill Badge" },
        headline: { type: "text", label: "Headline" },
        subheadline: { type: "textarea", label: "Subheadline" },
        ctaLabel: { type: "text", label: "Primary Button" },
        ctaHref: { type: "text", label: "Primary Link" },
        highlight1: { type: "text", label: "Highlight 1" },
        highlight2: { type: "text", label: "Highlight 2" },
        highlight3: { type: "text", label: "Highlight 3" },
        previewImageUrl: imageField("Showcase / Dashboard Image"),
      },
      defaultProps: {
        badge: "NEXT COHORT ENROLLING NOW",
        headline: "Ship Real Projects With Live Mentor Feedback",
        subheadline:
          "Join an intensive, structured curriculum combining interactive lessons, AI-assisted practice, and live weekly labs.",
        ctaLabel: "Explore Curriculum",
        ctaHref: "/courses",
        highlight1: "Live Weekly Labs",
        highlight2: "Verified Certificates",
        highlight3: "AI Practice Studio",
        previewImageUrl:
          "https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?q=80&w=1400&auto=format&fit=crop",
      },
      render: ({
        badge,
        headline,
        subheadline,
        ctaLabel,
        ctaHref,
        highlight1,
        highlight2,
        highlight3,
        previewImageUrl,
      }) => {
        const { tenant, theme } = useSiteLive();
        const brand = theme.primaryColor || tenant.primary_color || DEFAULT_PRIMARY_COLOR;
        const rad = btnRadiusClass(theme.buttonRadius);

        return (
          <section className="relative py-20 sm:py-28 px-4 sm:px-6 bg-[#070d1b] text-white overflow-hidden">
            <div
              className="absolute inset-0 opacity-20 pointer-events-none"
              style={{
                backgroundImage:
                  "linear-gradient(to right, rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.06) 1px, transparent 1px)",
                backgroundSize: "48px 48px",
              }}
            />
            <div className="relative z-10 max-w-6xl mx-auto text-center space-y-7">
              {badge && (
                <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/10 border border-white/15 text-xs font-mono font-bold tracking-wider">
                  <span className="h-2 w-2 rounded-full animate-pulse" style={{ backgroundColor: brand }} />
                  {badge}
                </div>
              )}
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight max-w-4xl mx-auto leading-[1.06]">
                {headline}
              </h1>
              {subheadline && (
                <p className="text-base sm:text-lg text-slate-300 max-w-2xl mx-auto leading-relaxed">
                  {subheadline}
                </p>
              )}

              <div className="flex flex-wrap items-center justify-center gap-4 text-xs font-semibold text-slate-300">
                {[highlight1, highlight2, highlight3].filter(Boolean).map((item, idx) => (
                  <span key={idx} className="inline-flex items-center gap-1.5">
                    <Check className="h-4 w-4 text-emerald-400" />
                    {item}
                  </span>
                ))}
              </div>

              {ctaLabel && (
                <div className="pt-2">
                  <Link
                    href={resolveSiteHref(tenant.slug, ctaHref || "/courses")}
                    className={cn(
                      "h-12 px-8 text-sm font-bold text-white inline-flex items-center gap-2 shadow-lg hover:opacity-95",
                      rad
                    )}
                    style={{ backgroundColor: brand }}
                  >
                    {ctaLabel} <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              )}

              {previewImageUrl && (
                <div className="mt-10 max-w-5xl mx-auto rounded-3xl overflow-hidden border border-white/15 shadow-2xl aspect-[16/8]">
                  <img src={previewImageUrl} alt="" className="w-full h-full object-cover" />
                </div>
              )}
            </div>
          </section>
        );
      },
    },

    // ------------------------------------------------------------------------
    // 5. PAGE HEADER (For About / Courses / Contact / Custom pages)
    // ------------------------------------------------------------------------
    PageHeader: {
      label: "Inner Page Header",
      fields: {
        eyebrow: { type: "text", label: "Eyebrow" },
        title: { type: "text", label: "Page Title" },
        description: { type: "textarea", label: "Intro Description" },
        alignment: {
          type: "radio",
          label: "Alignment",
          options: [
            { label: "Left", value: "left" },
            { label: "Center", value: "center" },
          ],
        },
      },
      defaultProps: {
        eyebrow: "Academy Catalog",
        title: "Explore Our Courses",
        description: "Browse practical, instructor-led and self-paced programs designed to help you master new skills.",
        alignment: "left",
      },
      render: ({ eyebrow, title, description, alignment }) => {
        const { tenant, theme } = useSiteLive();
        const isDark = theme.surfaceMode === "dark";
        const brand = theme.primaryColor || tenant.primary_color || DEFAULT_PRIMARY_COLOR;
        return (
          <section
            className={cn(
              "py-14 sm:py-20 px-4 sm:px-6 border-b",
              isDark ? "border-white/10 bg-white/[0.02]" : "border-slate-200/80 bg-slate-50/60"
            )}
          >
            <div className={cn("max-w-7xl mx-auto", alignment === "center" && "text-center")}>
              <div className={cn("max-w-3xl space-y-3", alignment === "center" && "mx-auto")}>
                {eyebrow && (
                  <p className="site-eyebrow text-xs font-bold uppercase tracking-[0.2em]" style={{ color: isDark ? "#93c5fd" : brand }}>
                    {eyebrow}
                  </p>
                )}
                <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight">{title}</h1>
                {description && (
                  <p className={cn("text-base sm:text-lg leading-relaxed", isDark ? "text-slate-400" : "text-slate-600")}>
                    {description}
                  </p>
                )}
              </div>
            </div>
          </section>
        );
      },
    },

    // ------------------------------------------------------------------------
    // 6. LIVE COURSE CATALOG
    // ------------------------------------------------------------------------
    CourseCatalog: {
      label: "Live Course Catalog",
      fields: {
        heading: { type: "text", label: "Section Heading" },
        subheading: { type: "textarea", label: "Subheading" },
        layout: {
          type: "radio",
          label: "Card Layout",
          options: [
            { label: "Grid", value: "grid" },
            { label: "List", value: "list" },
          ],
        },
        showSearch: {
          type: "radio",
          label: "Show Search Bar",
          options: [
            { label: "Yes", value: "yes" },
            { label: "No", value: "no" },
          ],
        },
        showFilters: {
          type: "radio",
          label: "Show Category & Price Filters",
          options: [
            { label: "Yes", value: "yes" },
            { label: "No", value: "no" },
          ],
        },
        maxItems: { type: "number", label: "Max Courses (0 = Show All)" },
        viewAllLabel: { type: "text", label: "Optional 'View All' Button Label" },
      },
      defaultProps: {
        heading: "Featured Courses",
        subheading: "Auto-synced with your published academy courses.",
        layout: "grid",
        showSearch: "no",
        showFilters: "no",
        maxItems: 6,
        viewAllLabel: "View All Courses",
      },
      render: ({ heading, subheading, layout, showSearch, showFilters, maxItems, viewAllLabel }) => {
        const { tenant, courses, theme } = useSiteLive();
        const isDark = theme.surfaceMode === "dark";
        const brand = theme.primaryColor || tenant.primary_color || DEFAULT_PRIMARY_COLOR;

        return (
          <section className="py-16 sm:py-20 px-4 sm:px-6">
            <div className="max-w-7xl mx-auto space-y-8">
              {(heading || subheading || viewAllLabel) && (
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                  <div className="space-y-2 max-w-2xl">
                    {heading && <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">{heading}</h2>}
                    {subheading && (
                      <p className={cn("text-sm sm:text-base", isDark ? "text-slate-400" : "text-slate-600")}>
                        {subheading}
                      </p>
                    )}
                  </div>
                  {viewAllLabel && (
                    <Link
                      href={`/academy/${tenant.slug}/courses`}
                      className="inline-flex items-center gap-1.5 text-sm font-bold shrink-0 hover:underline"
                      style={{ color: isDark ? "#93c5fd" : brand }}
                    >
                      {viewAllLabel} <ArrowRight className="h-4 w-4" />
                    </Link>
                  )}
                </div>
              )}

              <TenantCoursesCatalog
                tenantSlug={tenant.slug}
                tenantName={tenant.name}
                courses={courses}
                brandColor={brand}
                surfaceMode={theme.surfaceMode}
                layout={layout === "list" ? "list" : "grid"}
                showSearch={showSearch === "yes"}
                showFilters={showFilters === "yes"}
                maxItems={Number(maxItems) > 0 ? Number(maxItems) : undefined}
              />
            </div>
          </section>
        );
      },
    },

    // ------------------------------------------------------------------------
    // 7. LIVE STATS BAR
    // ------------------------------------------------------------------------
    StatsBar: {
      label: "Academy Stats Strip",
      fields: {
        mode: {
          type: "radio",
          label: "Data Source",
          options: [
            { label: "Live Academy Data", value: "live" },
            { label: "Custom Stats", value: "custom" },
          ],
        },
        items: {
          type: "array",
          label: "Custom Stats (used when Custom is selected)",
          arrayFields: {
            value: { type: "text", label: "Number / Metric" },
            label: { type: "text", label: "Caption" },
          },
        },
      },
      defaultProps: {
        mode: "live",
        items: [
          { value: "1,200+", label: "Active Learners" },
          { value: "96%", label: "Completion Rate" },
          { value: "24/7", label: "AI Tutor Access" },
          { value: "4.9/5", label: "Student Rating" },
        ],
      },
      render: ({ mode, items }) => {
        const { stats, theme, tenant } = useSiteLive();
        const isDark = theme.surfaceMode === "dark";
        const brand = theme.primaryColor || tenant.primary_color || DEFAULT_PRIMARY_COLOR;

        const displayStats =
          mode === "live"
            ? [
                { value: stats.students > 0 ? `${stats.students.toLocaleString()}+` : "100+", label: "Enrolled Learners" },
                { value: `${stats.courses || 1}+`, label: "Published Courses" },
                { value: stats.successRate, label: "Learner Success" },
                { value: "Verified", label: "Digital Certificates" },
              ]
            : items || [];

        return (
          <section className="py-10 px-4 sm:px-6">
            <div
              className={cn(
                "max-w-7xl mx-auto rounded-3xl border p-8 sm:p-10 grid grid-cols-2 lg:grid-cols-4 gap-8",
                isDark
                  ? "bg-white/[0.04] border-white/10"
                  : "bg-slate-50/80 border-slate-200/80"
              )}
            >
              {displayStats.map((stat: any, idx: number) => (
                <div key={idx} className="space-y-1">
                  <div
                    className="text-3xl sm:text-4xl font-extrabold tracking-tight"
                    style={{ color: isDark ? "#ffffff" : brand }}
                  >
                    {stat.value}
                  </div>
                  <div className={cn("text-xs sm:text-sm font-semibold", isDark ? "text-slate-400" : "text-slate-600")}>
                    {stat.label}
                  </div>
                </div>
              ))}
            </div>
          </section>
        );
      },
    },

    // ------------------------------------------------------------------------
    // 8. SPLIT STORY / ABOUT SECTION
    // ------------------------------------------------------------------------
    SplitSection: {
      label: "Split Story Section",
      fields: {
        eyebrow: { type: "text", label: "Eyebrow" },
        heading: { type: "text", label: "Heading" },
        body: { type: "textarea", label: "Body Copy" },
        bullets: {
          type: "array",
          label: "Key Points",
          arrayFields: { text: { type: "text", label: "Point" } },
        },
        ctaLabel: { type: "text", label: "Optional Button Label" },
        ctaHref: { type: "text", label: "Optional Button Link" },
        imageUrl: imageField("Section Image"),
        imageSide: {
          type: "radio",
          label: "Image Position",
          options: [
            { label: "Left", value: "left" },
            { label: "Right", value: "right" },
          ],
        },
      },
      defaultProps: {
        eyebrow: "Our Mission",
        heading: "Education Built Around Practical Outcomes",
        body: "We combine structured curriculum, live mentor guidance, and real-world projects so every student graduates ready to apply what they learn on day one.",
        bullets: [
          { text: "Instructor-designed, up-to-date practical curriculum" },
          { text: "Interactive classroom, assignments, and live sessions" },
          { text: "Shareable, verifiable certificates upon completion" },
        ],
        ctaLabel: "Meet Our Team",
        ctaHref: "/about",
        imageUrl: "https://images.unsplash.com/photo-1531482615713-2afd69097998?q=80&w=1400&auto=format&fit=crop",
        imageSide: "left",
      },
      render: ({ eyebrow, heading, body, bullets, ctaLabel, ctaHref, imageUrl, imageSide }) => {
        const { tenant, theme } = useSiteLive();
        const isDark = theme.surfaceMode === "dark";
        const brand = theme.primaryColor || tenant.primary_color || DEFAULT_PRIMARY_COLOR;
        const rad = btnRadiusClass(theme.buttonRadius);

        return (
          <section className="py-16 sm:py-24 px-4 sm:px-6">
            <div className="max-w-7xl mx-auto grid lg:grid-cols-12 gap-10 lg:gap-16 items-center">
              <div className={cn("lg:col-span-6", imageSide === "right" && "lg:order-2")}>
                <div className="aspect-[4/3] rounded-3xl overflow-hidden border border-slate-200/70 dark:border-white/10 shadow-lg bg-slate-100">
                  {imageUrl && <img src={imageUrl} alt={heading || ""} className="w-full h-full object-cover" />}
                </div>
              </div>
              <div className={cn("lg:col-span-6 space-y-5", imageSide === "right" && "lg:order-1")}>
                {eyebrow && (
                  <p className="site-eyebrow text-xs font-bold uppercase tracking-[0.2em]" style={{ color: isDark ? "#93c5fd" : brand }}>
                    {eyebrow}
                  </p>
                )}
                <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight">{heading}</h2>
                {body && (
                  <p className={cn("text-base leading-relaxed whitespace-pre-line", isDark ? "text-slate-300" : "text-slate-600")}>
                    {body}
                  </p>
                )}
                {Array.isArray(bullets) && bullets.length > 0 && (
                  <ul className="space-y-2.5 pt-1">
                    {bullets.map((b: any, i: number) => (
                      <li key={i} className="flex items-start gap-2.5 text-sm font-medium">
                        <span
                          className="h-5 w-5 rounded-full flex items-center justify-center text-white shrink-0 mt-0.5"
                          style={{ backgroundColor: brand }}
                        >
                          <Check className="h-3 w-3" />
                        </span>
                        <span className={isDark ? "text-slate-200" : "text-slate-700"}>{b.text}</span>
                      </li>
                    ))}
                  </ul>
                )}
                {ctaLabel && (
                  <div className="pt-2">
                    <Link
                      href={resolveSiteHref(tenant.slug, ctaHref || "/courses")}
                      className={cn("h-11 px-6 text-sm font-bold text-white inline-flex items-center gap-2", rad)}
                      style={{ backgroundColor: brand }}
                    >
                      {ctaLabel} <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </section>
        );
      },
    },

    // ------------------------------------------------------------------------
    // 9. FEATURE GRID
    // ------------------------------------------------------------------------
    FeatureGrid: {
      label: "Feature Pillars Grid",
      fields: {
        eyebrow: { type: "text", label: "Eyebrow" },
        heading: { type: "text", label: "Heading" },
        subheading: { type: "textarea", label: "Subheading" },
        columns: {
          type: "radio",
          label: "Columns",
          options: [
            { label: "2 Columns", value: "2" },
            { label: "3 Columns", value: "3" },
            { label: "4 Columns", value: "4" },
          ],
        },
        items: {
          type: "array",
          label: "Features",
          arrayFields: {
            icon: {
              type: "select",
              label: "Icon",
              options: [
                { label: "Sparkles", value: "sparkles" },
                { label: "Book", value: "book" },
                { label: "Users", value: "users" },
                { label: "Award", value: "award" },
                { label: "Clock", value: "clock" },
                { label: "Shield", value: "shield" },
                { label: "Rocket", value: "rocket" },
                { label: "Graduation", value: "grad" },
              ],
            },
            title: { type: "text", label: "Title" },
            description: { type: "textarea", label: "Description" },
          },
        },
      },
      defaultProps: {
        eyebrow: "Why Learn With Us",
        heading: "Everything You Need to Succeed",
        subheading: "Designed for deep understanding, practical confidence, and measurable progress.",
        columns: "3",
        items: [
          {
            icon: "book",
            title: "Structured Curriculum",
            description: "Step-by-step modules crafted by practitioners with real-world case studies.",
          },
          {
            icon: "users",
            title: "Live Mentor Support",
            description: "Interactive cohorts, Q&A sessions, and direct feedback from experienced instructors.",
          },
          {
            icon: "award",
            title: "Verified Credentials",
            description: "Earn shareable digital certificates backed by completed assessments and projects.",
          },
        ],
      },
      render: ({ eyebrow, heading, subheading, columns, items }) => {
        const { tenant, theme } = useSiteLive();
        const isDark = theme.surfaceMode === "dark";
        const brand = theme.primaryColor || tenant.primary_color || DEFAULT_PRIMARY_COLOR;
        const gridCols =
          columns === "2"
            ? "md:grid-cols-2"
            : columns === "4"
            ? "sm:grid-cols-2 lg:grid-cols-4"
            : "md:grid-cols-3";

        return (
          <section className="py-16 sm:py-24 px-4 sm:px-6">
            <div className="max-w-7xl mx-auto space-y-12">
              <div className="max-w-2xl space-y-2.5">
                {eyebrow && (
                  <p className="site-eyebrow text-xs font-bold uppercase tracking-[0.2em]" style={{ color: isDark ? "#93c5fd" : brand }}>
                    {eyebrow}
                  </p>
                )}
                {heading && <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">{heading}</h2>}
                {subheading && (
                  <p className={cn("text-base", isDark ? "text-slate-400" : "text-slate-600")}>{subheading}</p>
                )}
              </div>

              <div className={cn("grid gap-6", gridCols)}>
                {(items || []).map((item: any, idx: number) => (
                  <div
                    key={idx}
                    className={cn(
                      "p-6 sm:p-7 rounded-2xl border space-y-4 transition-all",
                      isDark
                        ? "bg-white/[0.04] border-white/10 hover:border-white/20"
                        : "bg-white border-slate-200/80 shadow-2xs hover:shadow-md"
                    )}
                  >
                    <div
                      className="h-11 w-11 rounded-xl flex items-center justify-center text-white"
                      style={{ backgroundColor: brand }}
                    >
                      <RenderIcon name={item.icon} className="h-5 w-5" />
                    </div>
                    <h3 className="text-lg font-bold">{item.title}</h3>
                    <p className={cn("text-sm leading-relaxed", isDark ? "text-slate-400" : "text-slate-600")}>
                      {item.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </section>
        );
      },
    },

    // ------------------------------------------------------------------------
    // 10. PROGRAMS / LEARNING FORMATS CARDS
    // ------------------------------------------------------------------------
    ProgramsGrid: {
      label: "Programs & Tracks",
      fields: {
        heading: { type: "text", label: "Heading" },
        subheading: { type: "textarea", label: "Subheading" },
        programs: {
          type: "array",
          label: "Program Cards",
          arrayFields: {
            tag: { type: "text", label: "Badge / Duration" },
            title: { type: "text", label: "Program Title" },
            description: { type: "textarea", label: "Summary" },
            ctaLabel: { type: "text", label: "Button Label" },
            ctaHref: { type: "text", label: "Button Link" },
          },
        },
      },
      defaultProps: {
        heading: "Ways to Learn",
        subheading: "Choose the learning track that fits your goals and schedule.",
        programs: [
          {
            tag: "SELF-PACED",
            title: "On-Demand Courses",
            description: "Learn anytime with HD lessons, downloadable guides, and automated quizzes.",
            ctaLabel: "Browse Courses",
            ctaHref: "/courses",
          },
          {
            tag: "LIVE COHORTS",
            title: "Instructor-Led Classes",
            description: "Join weekly live workshops, peer discussions, and structured accountability.",
            ctaLabel: "Inquire Now",
            ctaHref: "/contact",
          },
          {
            tag: "TEAMS",
            title: "Corporate Training",
            description: "Upskill your organization with tailored workshops and progress reporting.",
            ctaLabel: "Contact Us",
            ctaHref: "/contact",
          },
        ],
      },
      render: ({ heading, subheading, programs }) => {
        const { tenant, theme } = useSiteLive();
        const isDark = theme.surfaceMode === "dark";
        const brand = theme.primaryColor || tenant.primary_color || DEFAULT_PRIMARY_COLOR;

        return (
          <section className={cn("py-16 sm:py-24 px-4 sm:px-6", isDark ? "bg-white/[0.02]" : "bg-slate-50/70")}>
            <div className="max-w-7xl mx-auto space-y-10">
              <div className="text-center max-w-2xl mx-auto space-y-2.5">
                {heading && <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">{heading}</h2>}
                {subheading && (
                  <p className={cn("text-base", isDark ? "text-slate-400" : "text-slate-600")}>{subheading}</p>
                )}
              </div>

              <div className="grid md:grid-cols-3 gap-6">
                {(programs || []).map((prog: any, idx: number) => (
                  <div
                    key={idx}
                    className={cn(
                      "p-7 rounded-3xl border flex flex-col justify-between space-y-6",
                      isDark ? "bg-[#0d1527] border-white/10" : "bg-white border-slate-200/80 shadow-xs"
                    )}
                  >
                    <div className="space-y-3">
                      {prog.tag && (
                        <span
                          className="inline-block px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider text-white"
                          style={{ backgroundColor: brand }}
                        >
                          {prog.tag}
                        </span>
                      )}
                      <h3 className="text-xl font-extrabold">{prog.title}</h3>
                      <p className={cn("text-sm leading-relaxed", isDark ? "text-slate-400" : "text-slate-600")}>
                        {prog.description}
                      </p>
                    </div>
                    {prog.ctaLabel && (
                      <Link
                        href={resolveSiteHref(tenant.slug, prog.ctaHref || "/courses")}
                        className="inline-flex items-center gap-1.5 text-sm font-bold hover:underline"
                        style={{ color: isDark ? "#93c5fd" : brand }}
                      >
                        {prog.ctaLabel} <ArrowRight className="h-4 w-4" />
                      </Link>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </section>
        );
      },
    },

    // ------------------------------------------------------------------------
    // 11. FACULTY / TEAM GRID
    // ------------------------------------------------------------------------
    FacultyGrid: {
      label: "Instructors & Team Grid",
      fields: {
        eyebrow: { type: "text", label: "Eyebrow" },
        heading: { type: "text", label: "Heading" },
        members: {
          type: "array",
          label: "Team / Instructors",
          arrayFields: {
            name: { type: "text", label: "Name" },
            role: { type: "text", label: "Role / Title" },
            bio: { type: "textarea", label: "Short Bio" },
            photoUrl: imageField("Photo"),
          },
        },
      },
      defaultProps: {
        eyebrow: "Faculty & Mentors",
        heading: "Learn From Experienced Practitioners",
        members: [
          {
            name: "Dr. Chanda Mulenga",
            role: "Lead Instructor & Curriculum Director",
            bio: "12+ years building practical learning programs and mentoring professionals across Africa.",
            photoUrl: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?q=80&w=600&auto=format&fit=crop",
          },
          {
            name: "David Banda",
            role: "Senior Applied Mentor",
            bio: "Industry specialist focused on project-based mastery and live coaching labs.",
            photoUrl: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=600&auto=format&fit=crop",
          },
          {
            name: "Grace Phiri",
            role: "Student Success Lead",
            bio: "Guides cohorts from onboarding through capstone project completion.",
            photoUrl: "https://images.unsplash.com/photo-1580489944761-15a19d654956?q=80&w=600&auto=format&fit=crop",
          },
        ],
      },
      render: ({ eyebrow, heading, members }) => {
        const { tenant, theme } = useSiteLive();
        const isDark = theme.surfaceMode === "dark";
        const brand = theme.primaryColor || tenant.primary_color || DEFAULT_PRIMARY_COLOR;

        return (
          <section className="py-16 sm:py-24 px-4 sm:px-6">
            <div className="max-w-7xl mx-auto space-y-10">
              <div className="space-y-2 max-w-2xl">
                {eyebrow && (
                  <p className="site-eyebrow text-xs font-bold uppercase tracking-[0.2em]" style={{ color: isDark ? "#93c5fd" : brand }}>
                    {eyebrow}
                  </p>
                )}
                {heading && <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">{heading}</h2>}
              </div>

              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {(members || []).map((m: any, idx: number) => (
                  <div
                    key={idx}
                    className={cn(
                      "rounded-3xl border overflow-hidden",
                      isDark ? "bg-white/[0.04] border-white/10" : "bg-white border-slate-200/80 shadow-xs"
                    )}
                  >
                    <div className="aspect-[4/3] bg-slate-100 overflow-hidden">
                      {m.photoUrl ? (
                        <img src={m.photoUrl} alt={m.name || ""} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-slate-400">
                          <Users className="h-10 w-10" />
                        </div>
                      )}
                    </div>
                    <div className="p-6 space-y-2">
                      <h3 className="text-lg font-extrabold">{m.name}</h3>
                      <p className="text-xs font-bold uppercase tracking-wider" style={{ color: isDark ? "#93c5fd" : brand }}>
                        {m.role}
                      </p>
                      <p className={cn("text-sm leading-relaxed", isDark ? "text-slate-400" : "text-slate-600")}>
                        {m.bio}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        );
      },
    },

    // ------------------------------------------------------------------------
    // 12. TESTIMONIALS
    // ------------------------------------------------------------------------
    Testimonials: {
      label: "Student Testimonials",
      fields: {
        heading: { type: "text", label: "Heading" },
        items: {
          type: "array",
          label: "Testimonials",
          arrayFields: {
            quote: { type: "textarea", label: "Quote" },
            name: { type: "text", label: "Student Name" },
            role: { type: "text", label: "Role / Cohort" },
          },
        },
      },
      defaultProps: {
        heading: "What Our Students Say",
        items: [
          {
            quote: "The practical assignments and live feedback helped me apply what I learned at work within the very first week.",
            name: "Maureen Chanda",
            role: "Graduate • Class of 2026",
          },
          {
            quote: "Best learning experience I have had online. Clear curriculum, responsive instructors, and real community.",
            name: "Blessing Tembo",
            role: "Product Analyst",
          },
          {
            quote: "Earning my verified certificate opened doors to new consulting projects immediately after completing the track.",
            name: "Kelvin Mwansa",
            role: "Independent Consultant",
          },
        ],
      },
      render: ({ heading, items }) => {
        const { tenant, theme } = useSiteLive();
        const isDark = theme.surfaceMode === "dark";
        const brand = theme.primaryColor || tenant.primary_color || DEFAULT_PRIMARY_COLOR;

        return (
          <section className={cn("py-16 sm:py-24 px-4 sm:px-6", isDark ? "bg-white/[0.02]" : "bg-slate-50/70")}>
            <div className="max-w-7xl mx-auto space-y-10">
              {heading && (
                <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-center">{heading}</h2>
              )}
              <div className="grid md:grid-cols-3 gap-6">
                {(items || []).map((t: any, idx: number) => (
                  <div
                    key={idx}
                    className={cn(
                      "p-7 rounded-3xl border flex flex-col justify-between space-y-6",
                      isDark ? "bg-[#0d1527] border-white/10" : "bg-white border-slate-200/80 shadow-xs"
                    )}
                  >
                    <div className="space-y-4">
                      <Quote className="h-7 w-7 opacity-30" style={{ color: brand }} />
                      <p className={cn("text-sm sm:text-base leading-relaxed", isDark ? "text-slate-200" : "text-slate-700")}>
                        &ldquo;{t.quote}&rdquo;
                      </p>
                    </div>
                    <div className="pt-4 border-t border-slate-200/60 dark:border-white/10">
                      <div className="font-bold text-sm">{t.name}</div>
                      <div className={cn("text-xs", isDark ? "text-slate-400" : "text-slate-500")}>{t.role}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        );
      },
    },

    // ------------------------------------------------------------------------
    // 13. FAQ ACCORDION
    // ------------------------------------------------------------------------
    FAQAccordion: {
      label: "FAQ Accordion",
      fields: {
        heading: { type: "text", label: "Heading" },
        subheading: { type: "text", label: "Subheading" },
        items: {
          type: "array",
          label: "Questions",
          arrayFields: {
            question: { type: "text", label: "Question" },
            answer: { type: "textarea", label: "Answer" },
          },
        },
      },
      defaultProps: {
        heading: "Frequently Asked Questions",
        subheading: "Quick answers about enrollment, certificates, and live classes.",
        items: [
          {
            question: "How do I enroll in a course?",
            answer: "Browse the Courses page, pick your program, and click Enroll. You get immediate access to the student portal.",
          },
          {
            question: "Do I receive a certificate upon completion?",
            answer: "Yes. Completing all lessons and assessments unlocks a verifiable digital certificate you can share on LinkedIn.",
          },
          {
            question: "Can I learn on my phone or tablet?",
            answer: "Yes — all lessons, quizzes, and live classroom tools are fully responsive across mobile and desktop.",
          },
        ],
      },
      render: ({ heading, subheading, items }) => {
        const { theme } = useSiteLive();
        const isDark = theme.surfaceMode === "dark";

        return (
          <section className="py-16 sm:py-24 px-4 sm:px-6">
            <div className="max-w-3xl mx-auto space-y-8">
              <div className="text-center space-y-2">
                {heading && <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">{heading}</h2>}
                {subheading && (
                  <p className={cn("text-sm sm:text-base", isDark ? "text-slate-400" : "text-slate-600")}>
                    {subheading}
                  </p>
                )}
              </div>
              <FAQAccordionList items={items || []} isDark={isDark} />
            </div>
          </section>
        );
      },
    },

    // ------------------------------------------------------------------------
    // 14. CONTACT FORM (LIVE)
    // ------------------------------------------------------------------------
    ContactForm: {
      label: "Live Contact Form",
      fields: {
        heading: { type: "text", label: "Heading" },
        subheading: { type: "textarea", label: "Intro Text" },
        submitLabel: { type: "text", label: "Submit Button Label" },
        showContactSidebar: {
          type: "radio",
          label: "Show Contact Info Sidebar",
          options: [
            { label: "Yes", value: "yes" },
            { label: "No (Form Only)", value: "no" },
          ],
        },
      },
      defaultProps: {
        heading: "Send Us a Message",
        subheading: "Questions about admissions, courses, or group training? Reach out and we will reply promptly.",
        submitLabel: "Send Message",
        showContactSidebar: "yes",
      },
      render: ({ heading, subheading, submitLabel, showContactSidebar }) => {
        const { tenant, contactInfo, theme, isEditorPreview } = useSiteLive();
        const brand = theme.primaryColor || tenant.primary_color || DEFAULT_PRIMARY_COLOR;

        return (
          <section className="py-16 sm:py-24 px-4 sm:px-6">
            <div className="max-w-7xl mx-auto">
              <TenantContactForm
                tenantSlug={tenant.slug}
                tenantName={tenant.name}
                heading={heading}
                subheading={subheading}
                submitLabel={submitLabel}
                showContactSidebar={showContactSidebar !== "no"}
                contactInfo={contactInfo}
                brandColor={brand}
                surfaceMode={theme.surfaceMode}
                isEditorPreview={isEditorPreview}
              />
            </div>
          </section>
        );
      },
    },

    // ------------------------------------------------------------------------
    // 15. PRICING / TUITION TIERS
    // ------------------------------------------------------------------------
    PricingTiers: {
      label: "Tuition & Plans",
      fields: {
        heading: { type: "text", label: "Heading" },
        subheading: { type: "text", label: "Subheading" },
        tiers: {
          type: "array",
          label: "Plans",
          arrayFields: {
            name: { type: "text", label: "Plan Name" },
            price: { type: "text", label: "Price Label" },
            description: { type: "text", label: "Short Summary" },
            featuresCsv: { type: "textarea", label: "Features (one per line)" },
            ctaLabel: { type: "text", label: "Button Label" },
            ctaHref: { type: "text", label: "Button Link" },
            highlighted: {
              type: "radio",
              label: "Featured",
              options: [
                { label: "No", value: "no" },
                { label: "Yes", value: "yes" },
              ],
            },
          },
        },
      },
      defaultProps: {
        heading: "Simple, Transparent Tuition",
        subheading: "Choose individual self-paced courses or full mentored cohort access.",
        tiers: [
          {
            name: "Self-Paced",
            price: "Free – ZMW 350",
            description: "Ideal for independent learners building foundational skills.",
            featuresCsv: "Full lesson access\nQuizzes & exercises\nDigital certificate",
            ctaLabel: "Browse Courses",
            ctaHref: "/courses",
            highlighted: "no",
          },
          {
            name: "Live Cohort Pro",
            price: "ZMW 950 / cohort",
            description: "Structured live classes, mentor feedback, and project reviews.",
            featuresCsv: "Everything in Self-Paced\nWeekly live sessions\n1-on-1 project feedback\nPriority community access",
            ctaLabel: "Apply for Cohort",
            ctaHref: "/contact",
            highlighted: "yes",
          },
          {
            name: "Enterprise Teams",
            price: "Custom",
            description: "Dedicated onboarding and analytics for organizations of 10+ learners.",
            featuresCsv: "Custom cohort schedule\nTeam progress reporting\nDedicated account mentor",
            ctaLabel: "Request Proposal",
            ctaHref: "/contact",
            highlighted: "no",
          },
        ],
      },
      render: ({ heading, subheading, tiers }) => {
        const { tenant, theme } = useSiteLive();
        const isDark = theme.surfaceMode === "dark";
        const brand = theme.primaryColor || tenant.primary_color || DEFAULT_PRIMARY_COLOR;
        const rad = btnRadiusClass(theme.buttonRadius);

        return (
          <section className="py-16 sm:py-24 px-4 sm:px-6">
            <div className="max-w-7xl mx-auto space-y-12">
              <div className="text-center max-w-2xl mx-auto space-y-2">
                {heading && <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">{heading}</h2>}
                {subheading && (
                  <p className={cn("text-base", isDark ? "text-slate-400" : "text-slate-600")}>{subheading}</p>
                )}
              </div>
              <div className="grid md:grid-cols-3 gap-6 items-stretch">
                {(tiers || []).map((tier: any, idx: number) => {
                  const isFeatured = tier.highlighted === "yes";
                  const feats = String(tier.featuresCsv || "")
                    .split("\n")
                    .map((s) => s.trim())
                    .filter(Boolean);
                  return (
                    <div
                      key={idx}
                      className={cn(
                        "p-7 rounded-3xl border flex flex-col justify-between space-y-6",
                        isFeatured
                          ? "ring-2 shadow-xl"
                          : isDark
                          ? "bg-white/[0.04] border-white/10"
                          : "bg-white border-slate-200/80 shadow-xs"
                      )}
                      style={isFeatured ? { borderColor: brand, boxShadow: `0 12px 32px -12px ${brand}33` } : undefined}
                    >
                      <div className="space-y-4">
                        <div className="text-sm font-bold uppercase tracking-wider opacity-70">{tier.name}</div>
                        <div className="text-3xl font-extrabold">{tier.price}</div>
                        <p className={cn("text-sm", isDark ? "text-slate-400" : "text-slate-600")}>{tier.description}</p>
                        <ul className="space-y-2.5 pt-3 border-t border-slate-200/60 dark:border-white/10">
                          {feats.map((f, fIdx) => (
                            <li key={fIdx} className="flex items-start gap-2 text-sm">
                              <Check className="h-4 w-4 shrink-0 mt-0.5" style={{ color: brand }} />
                              <span>{f}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                      <Link
                        href={resolveSiteHref(tenant.slug, tier.ctaHref || "/courses")}
                        className={cn(
                          "h-11 px-5 text-sm font-bold flex items-center justify-center gap-2 transition-opacity hover:opacity-90",
                          rad,
                          isFeatured
                            ? "text-white"
                            : isDark
                            ? "bg-white/10 text-white"
                            : "bg-slate-900 text-white"
                        )}
                        style={isFeatured ? { backgroundColor: brand } : undefined}
                      >
                        {tier.ctaLabel || "Get Started"}
                      </Link>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        );
      },
    },

    // ------------------------------------------------------------------------
    // 16. RICH TEXT / EDITORIAL PROSE
    // ------------------------------------------------------------------------
    RichText: {
      label: "Editorial Text Block",
      fields: {
        heading: { type: "text", label: "Heading (Optional)" },
        body: { type: "textarea", label: "Paragraphs (blank line separates paragraphs)" },
        maxWidth: {
          type: "select",
          label: "Width",
          options: [
            { label: "Readable Column (720px)", value: "md" },
            { label: "Wide (960px)", value: "lg" },
          ],
        },
      },
      defaultProps: {
        heading: "Our Philosophy",
        body: "Great education respects the learner's time and ambition. Every course we publish is built from real workflows, practical challenges, and direct mentorship.\n\nWhether you are starting from scratch or advancing your team, our goal is measurable capability — not passive video watching.",
        maxWidth: "md",
      },
      render: ({ heading, body, maxWidth }) => {
        const { theme } = useSiteLive();
        const isDark = theme.surfaceMode === "dark";
        const paragraphs = String(body || "")
          .split(/\n\s*\n/)
          .map((p) => p.trim())
          .filter(Boolean);

        return (
          <section className="py-12 sm:py-16 px-4 sm:px-6">
            <div className={cn("mx-auto space-y-5", maxWidth === "lg" ? "max-w-4xl" : "max-w-3xl")}>
              {heading && <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">{heading}</h2>}
              {paragraphs.map((p, i) => (
                <p
                  key={i}
                  className={cn("text-base sm:text-lg leading-relaxed", isDark ? "text-slate-300" : "text-slate-700")}
                >
                  {p}
                </p>
              ))}
            </div>
          </section>
        );
      },
    },

    // ------------------------------------------------------------------------
    // 17. VIDEO SHOWCASE
    // ------------------------------------------------------------------------
    VideoShowcase: {
      label: "Video Showcase",
      fields: {
        heading: { type: "text", label: "Heading" },
        caption: { type: "text", label: "Caption" },
        videoUrl: { type: "text", label: "YouTube / Vimeo Embed URL" },
      },
      defaultProps: {
        heading: "Take a Look Inside the Academy",
        caption: "See how our lessons, AI practice tools, and live classrooms work together.",
        videoUrl: "",
      },
      render: ({ heading, caption, videoUrl }) => {
        const { theme, tenant } = useSiteLive();
        const isDark = theme.surfaceMode === "dark";
        const brand = theme.primaryColor || tenant.primary_color || DEFAULT_PRIMARY_COLOR;

        return (
          <section className="py-16 px-4 sm:px-6">
            <div className="max-w-5xl mx-auto space-y-6 text-center">
              {heading && <h2 className="text-3xl font-extrabold tracking-tight">{heading}</h2>}
              {caption && <p className={cn("text-base", isDark ? "text-slate-400" : "text-slate-600")}>{caption}</p>}
              <div className="aspect-video rounded-3xl overflow-hidden border border-slate-200/80 dark:border-white/10 bg-slate-900 shadow-xl flex items-center justify-center">
                {videoUrl ? (
                  <iframe
                    src={videoUrl}
                    title={heading || "Academy video"}
                    className="w-full h-full"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                ) : (
                  <div className="text-center text-white/75 space-y-3 p-8">
                    <div
                      className="h-16 w-16 rounded-full mx-auto flex items-center justify-center text-white"
                      style={{ backgroundColor: brand }}
                    >
                      <Play className="h-7 w-7 ml-0.5" />
                    </div>
                    <p className="text-xs font-medium">Paste a YouTube or Vimeo embed URL in the block settings.</p>
                  </div>
                )}
              </div>
            </div>
          </section>
        );
      },
    },

    // ------------------------------------------------------------------------
    // 18. LOGO CLOUD / PARTNERS
    // ------------------------------------------------------------------------
    LogoCloud: {
      label: "Partners & Accreditations",
      fields: {
        label: { type: "text", label: "Heading Label" },
        partners: {
          type: "array",
          label: "Partner Names",
          arrayFields: { name: { type: "text", label: "Organization Name" } },
        },
      },
      defaultProps: {
        label: "Trusted by learners and teams from",
        partners: [
          { name: "Horizon Tech" },
          { name: "Lusaka Innovation Hub" },
          { name: "Meridian Finance" },
          { name: "Apex Engineering" },
          { name: "Civic Labs" },
        ],
      },
      render: ({ label, partners }) => {
        const { theme } = useSiteLive();
        const isDark = theme.surfaceMode === "dark";

        return (
          <section className={cn("py-12 px-4 sm:px-6 border-y", isDark ? "border-white/10" : "border-slate-200/70")}>
            <div className="max-w-7xl mx-auto text-center space-y-6">
              {label && (
                <p className="text-xs font-bold uppercase tracking-[0.2em] opacity-55">{label}</p>
              )}
              <div className="flex flex-wrap items-center justify-center gap-x-10 gap-y-4">
                {(partners || []).map((p: any, idx: number) => (
                  <span
                    key={idx}
                    className={cn(
                      "text-base sm:text-lg font-extrabold tracking-tight opacity-60",
                      isDark ? "text-white" : "text-slate-800"
                    )}
                  >
                    {p.name}
                  </span>
                ))}
              </div>
            </div>
          </section>
        );
      },
    },

    // ------------------------------------------------------------------------
    // 19. CTA BANNER
    // ------------------------------------------------------------------------
    CTABanner: {
      label: "Call-to-Action Banner",
      fields: {
        heading: { type: "text", label: "Headline" },
        subheading: { type: "textarea", label: "Supporting Copy" },
        buttonLabel: { type: "text", label: "Button Label" },
        buttonHref: { type: "text", label: "Button Link" },
        secondaryLabel: { type: "text", label: "Secondary Button Label" },
        secondaryHref: { type: "text", label: "Secondary Button Link" },
      },
      defaultProps: {
        heading: "Ready to Start Learning?",
        subheading: "Join students already building practical skills and verified credentials.",
        buttonLabel: "Explore Courses",
        buttonHref: "/courses",
        secondaryLabel: "Contact Admissions",
        secondaryHref: "/contact",
      },
      render: ({ heading, subheading, buttonLabel, buttonHref, secondaryLabel, secondaryHref }) => {
        const { tenant, theme } = useSiteLive();
        const brand = theme.primaryColor || tenant.primary_color || DEFAULT_PRIMARY_COLOR;
        const rad = btnRadiusClass(theme.buttonRadius);

        return (
          <section className="py-16 sm:py-20 px-4 sm:px-6">
            <div
              className="max-w-7xl mx-auto rounded-3xl px-8 py-14 sm:px-14 sm:py-16 text-white text-center space-y-6 shadow-xl"
              style={{
                background: `linear-gradient(135deg, ${brand} 0%, ${theme.secondaryColor || "#09152B"} 100%)`,
              }}
            >
              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight max-w-3xl mx-auto">
                {heading}
              </h2>
              {subheading && (
                <p className="text-base sm:text-lg text-white/85 max-w-2xl mx-auto">{subheading}</p>
              )}
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                {buttonLabel && (
                  <Link
                    href={resolveSiteHref(tenant.slug, buttonHref || "/courses")}
                    className={cn(
                      "h-12 px-7 text-sm font-bold bg-white text-slate-950 inline-flex items-center gap-2 shadow-sm hover:bg-slate-100 transition-colors",
                      rad
                    )}
                  >
                    {buttonLabel} <ArrowRight className="h-4 w-4" />
                  </Link>
                )}
                {secondaryLabel && (
                  <Link
                    href={resolveSiteHref(tenant.slug, secondaryHref || "/contact")}
                    className={cn(
                      "h-12 px-6 text-sm font-bold border border-white/30 text-white inline-flex items-center gap-2 hover:bg-white/10 transition-colors",
                      rad
                    )}
                  >
                    {secondaryLabel}
                  </Link>
                )}
              </div>
            </div>
          </section>
        );
      },
    },

    // ------------------------------------------------------------------------
    // 20. SPACER / DIVIDER
    // ------------------------------------------------------------------------
    Spacer: {
      label: "Spacer / Divider",
      fields: {
        size: {
          type: "select",
          label: "Height",
          options: [
            { label: "Small (24px)", value: "sm" },
            { label: "Medium (48px)", value: "md" },
            { label: "Large (80px)", value: "lg" },
          ],
        },
        showLine: {
          type: "radio",
          label: "Show Divider Line",
          options: [
            { label: "No", value: "no" },
            { label: "Yes", value: "yes" },
          ],
        },
      },
      defaultProps: {
        size: "md",
        showLine: "no",
      },
      render: ({ size, showLine }) => {
        const pad = size === "sm" ? "py-3" : size === "lg" ? "py-10" : "py-6";
        return (
          <div className={cn("px-4 sm:px-6", pad)}>
            {showLine === "yes" && (
              <div className="max-w-7xl mx-auto border-t border-slate-200/70 dark:border-white/10" />
            )}
          </div>
        );
      },
    },
  },
};
