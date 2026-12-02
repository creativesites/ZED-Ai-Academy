/**
 * Data that "live" blocks read. Loaded on the server (src/lib/site/server/live-data.ts) and passed
 * to the renderer, so the same blocks render on the public site and in the editor preview.
 */
import type { BrandKit } from "./brand.ts";

export type SiteCourse = {
  id: string;
  slug: string;
  title: string;
  description: string;
  thumbnailUrl: string | null;
  level: string | null;
  priceLabel: string;
  isFree: boolean;
  lessonCount: number;
};

export type SiteSchedule = {
  id: string;
  title: string;
  startsAt: string;
  endsAt: string;
  kind: string;
};

export type SitePerson = {
  name: string;
  role: string;
  bio: string;
  avatarUrl: string | null;
};

export type SiteStats = {
  students: number;
  courses: number;
  lessons: number;
  certificates: number;
  classes: number;
};

export type SitePageLink = { slug: string; title: string };

export type SiteContext = {
  academy: {
    id: string;
    name: string;
    slug: string;
    logoUrl: string | null;
    primaryColor: string;
  };
  brand: BrandKit;
  courses: SiteCourse[];
  schedules: SiteSchedule[];
  owner: SitePerson | null;
  team: SitePerson[];
  stats: SiteStats;
  pages: SitePageLink[];
  /** Viewer state for the header: signed out, member, or staff. */
  viewer: { signedIn: boolean; isMember: boolean; isStaff: boolean };
};

/** Smallest number we show publicly; below this a stat is hidden rather than looking empty. */
export const MIN_PUBLIC_STAT = 10;

/** Courses show from 2; everything else from MIN_PUBLIC_STAT, so small numbers never look empty. */
export function isStatShown(key: keyof SiteStats, stats: SiteStats): boolean {
  return key === "courses" ? stats.courses >= 2 : stats[key] >= MIN_PUBLIC_STAT;
}

export function formatStat(n: number): string {
  if (n >= 10_000) return `${Math.floor(n / 1000).toLocaleString("en-US")}k+`;
  if (n >= 1000) return `${(Math.floor(n / 100) / 10).toLocaleString("en-US")}k+`;
  return n.toLocaleString("en-US");
}

export function hrefFor(
  ctx: Pick<SiteContext, "academy" | "pages">,
  action: string,
  link = "",
): string {
  const base = `/academy/${ctx.academy.slug}`;
  switch (action) {
    case "courses":
      return `${base}/courses`;
    case "contact":
      return ctx.pages.some((p) => p.slug === "contact") ? `${base}/contact` : `${base}#contact`;
    case "signin":
      return `/sign-in?redirect_url=${encodeURIComponent(`${base}/classroom`)}`;
    case "link":
      return link || base;
    case "join":
    default:
      return `${base}/join`;
  }
}
