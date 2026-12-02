/** Page-level rules for Site Studio V2. Pure module (node-testable). */
import { z } from "zod";

/** Routes that already exist under /academy/[domain]; a custom page can't take these names. */
export const RESERVED_PAGE_SLUGS = new Set([
  "admin",
  "classroom",
  "courses",
  "dashboard",
  "join",
  "live",
  "practice",
  "api",
  "sign-in",
  "sign-up",
  "preview",
]);

/** Pages offered at launch. Home always exists; About and Contact are optional. */
export const STANDARD_PAGES = [
  { slug: "", title: "Home", position: 0 },
  { slug: "about", title: "About", position: 1 },
  { slug: "contact", title: "Contact", position: 2 },
] as const;
export type StandardPageSlug = (typeof STANDARD_PAGES)[number]["slug"];

export function isAllowedPageSlug(slug: string): boolean {
  return STANDARD_PAGES.some((p) => p.slug === slug) && !RESERVED_PAGE_SLUGS.has(slug);
}

export const seoSchema = z.object({
  title: z.string().catch("").transform((s) => s.trim().slice(0, 70)),
  description: z.string().catch("").transform((s) => s.trim().slice(0, 170)),
  image: z
    .string()
    .catch("")
    .transform((s) => (/^https:\/\/[^\s<>"']+$/.test(s.trim()) ? s.trim().slice(0, 600) : "")),
});
export type PageSeo = z.infer<typeof seoSchema>;

export function parseSeo(raw: unknown): PageSeo {
  return seoSchema.parse(raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {});
}

/** Number of published versions kept per page. */
export const MAX_VERSIONS = 20;
