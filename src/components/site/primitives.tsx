import type { ReactNode } from "react";
import {
  Award,
  BookOpen,
  ChartColumn,
  Check,
  Clock,
  MessagesSquare,
  Smartphone,
  Star,
  Users,
  Video,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

export type Tone = "plain" | "tinted" | "dark";

/**
 * One section of an academy page. All sizing uses container queries (@container on the site root),
 * so the editor's phone and tablet previews lay out exactly like a real phone or tablet.
 */
export function Section({
  tone = "plain",
  id,
  className,
  children,
  width = "wide",
}: {
  tone?: Tone;
  id?: string;
  className?: string;
  children: ReactNode;
  width?: "wide" | "narrow";
}) {
  return (
    <section
      id={id}
      data-tone={tone}
      className={cn(
        "relative px-5 py-16 @2xl:px-8 @2xl:py-24",
        tone === "tinted" && "bg-(--site-bg-alt)",
        tone === "dark" && "cs-site-dark bg-(--site-dark-bg) text-(--site-dark-ink)",
        className,
      )}
    >
      <div className={cn("mx-auto w-full", width === "wide" ? "max-w-6xl" : "max-w-3xl")}>{children}</div>
    </section>
  );
}

export function SectionHeading({
  title,
  subtitle,
  align = "left",
  className,
}: {
  title?: string;
  subtitle?: string;
  align?: "left" | "center";
  className?: string;
}) {
  if (!title && !subtitle) return null;
  return (
    <div className={cn("mb-10 @2xl:mb-14", align === "center" && "mx-auto text-center", className)}>
      {title ? (
        <h2 className="cs-site-heading text-balance text-[28px] leading-[1.1] font-bold tracking-[-0.025em] @2xl:text-[40px]">
          {title}
        </h2>
      ) : null}
      {subtitle ? (
        <p
          className={cn(
            "mt-4 max-w-2xl text-pretty text-base leading-relaxed text-(--site-muted) @2xl:text-lg",
            align === "center" && "mx-auto",
          )}
        >
          {subtitle}
        </p>
      ) : null}
    </div>
  );
}

export function SiteButton({
  href,
  children,
  variant = "primary",
  size = "md",
  className,
}: {
  href: string;
  children: ReactNode;
  variant?: "primary" | "secondary" | "inverse" | "ghostInverse";
  size?: "md" | "lg";
  className?: string;
}) {
  return (
    <a
      href={href}
      className={cn(
        "group/btn inline-flex items-center justify-center gap-2 rounded-(--site-radius) font-semibold whitespace-nowrap transition-[transform,box-shadow,background-color] duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--site-primary) motion-safe:active:scale-[0.98]",
        size === "lg" ? "h-13 px-7 text-[15px]" : "h-11 px-5 text-sm",
        variant === "primary" &&
          "bg-(--site-primary) text-(--site-on-primary) shadow-[0_1px_0_0_rgb(255_255_255/0.18)_inset,0_10px_24px_-12px_var(--site-primary)] hover:brightness-110",
        variant === "secondary" &&
          "bg-(--site-card) text-(--site-ink) ring-1 ring-(--site-line) ring-inset hover:bg-(--site-bg-alt)",
        variant === "inverse" && "bg-white text-[color:var(--site-primary-deep)] hover:bg-white/90",
        variant === "ghostInverse" && "text-white ring-1 ring-white/35 ring-inset hover:bg-white/10",
        className,
      )}
    >
      {children}
    </a>
  );
}

export const FEATURE_ICONS: Record<string, LucideIcon> = {
  video: Video,
  book: BookOpen,
  award: Award,
  users: Users,
  clock: Clock,
  chat: MessagesSquare,
  chart: ChartColumn,
  phone: Smartphone,
  star: Star,
  check: Check,
};

/** Placeholder shown only inside the editor when a section has nothing to display yet. */
export function EditorEmpty({ label, reason }: { label: string; reason: string }) {
  return (
    <div className="px-5 py-10 @2xl:px-8">
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-1 rounded-(--site-radius) border border-dashed border-(--site-line) bg-(--site-bg-alt) px-6 py-8 text-center">
        <p className="text-sm font-semibold text-(--site-ink)">{label}</p>
        <p className="text-sm text-(--site-muted)">{reason} Hidden on your live site until then.</p>
      </div>
    </div>
  );
}

/** Small brand glyphs (lucide no longer ships brand icons). Simplified, single colour. */
export function SocialIcon({ name, className }: { name: string; className?: string }) {
  const common = { className, viewBox: "0 0 24 24", "aria-hidden": true as const, fill: "currentColor" };
  switch (name) {
    case "facebook":
      return (
        <svg {...common}>
          <path d="M13.5 21v-7.5h2.6l.4-3h-3V8.6c0-.9.3-1.5 1.6-1.5h1.6V4.4a21 21 0 0 0-2.4-.1c-2.4 0-4 1.4-4 4.1v2.1H7.7v3h2.6V21h3.2Z" />
        </svg>
      );
    case "instagram":
      return (
        <svg {...common} fill="none" stroke="currentColor" strokeWidth="2">
          <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
          <circle cx="12" cy="12" r="4" />
          <circle cx="17.2" cy="6.8" r="1" fill="currentColor" stroke="none" />
        </svg>
      );
    case "youtube":
      return (
        <svg {...common}>
          <path d="M21.6 7.2a2.7 2.7 0 0 0-1.9-1.9C18 4.8 12 4.8 12 4.8s-6 0-7.7.5a2.7 2.7 0 0 0-1.9 1.9C2 8.9 2 12 2 12s0 3.1.4 4.8a2.7 2.7 0 0 0 1.9 1.9c1.7.5 7.7.5 7.7.5s6 0 7.7-.5a2.7 2.7 0 0 0 1.9-1.9c.4-1.7.4-4.8.4-4.8s0-3.1-.4-4.8ZM10 15.1V8.9l5.2 3.1L10 15.1Z" />
        </svg>
      );
    case "linkedin":
      return (
        <svg {...common}>
          <path d="M6.9 8.8H3.6V20h3.3V8.8ZM5.3 3.5a1.9 1.9 0 1 0 0 3.8 1.9 1.9 0 0 0 0-3.8ZM20.4 13.6c0-3-1.6-5-4.3-5-1.4 0-2.4.8-2.8 1.5V8.8H10V20h3.3v-5.6c0-1.5.3-2.9 2.1-2.9 1.8 0 1.8 1.7 1.8 3V20h3.3l-.1-6.4Z" />
        </svg>
      );
    case "x":
      return (
        <svg {...common}>
          <path d="M17.8 3.5h3l-6.6 7.5 7.8 9.5h-6.1l-4.8-5.9-5.5 5.9H2.6l7-7.9L2.1 3.5h6.2l4.3 5.4 5.2-5.4Zm-1 15.3h1.7L7.3 5.1H5.5l11.3 13.7Z" />
        </svg>
      );
    case "tiktok":
      return (
        <svg {...common}>
          <path d="M16.6 3.5c.4 2 1.7 3.5 3.9 3.7v3.1a7 7 0 0 1-3.9-1.2v6.1a5.7 5.7 0 1 1-5.7-5.7l.9.1v3.2a2.6 2.6 0 1 0 1.7 2.4V3.5h3.1Z" />
        </svg>
      );
    default:
      return null;
  }
}
