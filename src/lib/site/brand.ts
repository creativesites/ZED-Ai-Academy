/**
 * Brand kit for an academy (Site Studio V2). Pure module: no server or React imports, so it runs
 * in node tests, server components and the editor alike.
 *
 * Stored in `companies.brand` (jsonb). The brand colour and logo stay in `companies.primary_color`
 * and `companies.logo_url` because the rest of the app already reads them.
 */
import { z } from "zod";

export const DEFAULT_BRAND_COLOR = "#075BEB";

export const FONT_STYLES = {
  modern: { label: "Modern", heading: "Manrope", body: "Inter", note: "Clean and confident" },
  friendly: { label: "Friendly", heading: "Nunito", body: "Nunito", note: "Warm and rounded" },
  classic: { label: "Classic", heading: "Lora", body: "Inter", note: "Scholarly serif titles" },
  bold: { label: "Bold", heading: "Sora", body: "Inter", note: "Geometric and strong" },
} as const;
export type FontStyle = keyof typeof FONT_STYLES;

export const CORNER_STYLES = {
  sharp: { label: "Sharp", radius: "6px" },
  soft: { label: "Soft", radius: "14px" },
  round: { label: "Round", radius: "24px" },
} as const;
export type CornerStyle = keyof typeof CORNER_STYLES;

/** Curated colours that all pass AA with white text, shown first in the picker. */
export const BRAND_SWATCHES = [
  { hex: "#075BEB", name: "Royal blue" },
  { hex: "#0F766E", name: "Teal" },
  { hex: "#6D28D9", name: "Violet" },
  { hex: "#BE185D", name: "Rose" },
  { hex: "#C2410C", name: "Burnt orange" },
  { hex: "#15803D", name: "Green" },
  { hex: "#0E7490", name: "Ocean" },
  { hex: "#09152B", name: "Midnight" },
] as const;

const HEX_RE = /^#[0-9a-fA-F]{6}$/;
const httpsUrl = z
  .string()
  .trim()
  .max(500)
  .refine((v) => v === "" || /^https:\/\/[^\s]+$/.test(v), "Use a link that starts with https://");
const shortText = (max: number) => z.string().trim().max(max);

export const brandKitSchema = z.object({
  font: z.enum(["modern", "friendly", "classic", "bold"]).catch("modern"),
  corners: z.enum(["sharp", "soft", "round"]).catch("soft"),
  mode: z.enum(["light", "dark"]).catch("light"),
  iconUrl: httpsUrl.catch(""),
  tagline: shortText(90).catch(""),
  description: shortText(400).catch(""),
  contact: z
    .object({
      email: z.string().trim().max(120).refine((v) => v === "" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), "Enter a valid email").catch(""),
      whatsapp: z.string().trim().max(24).refine((v) => v === "" || /^\+?[0-9 ()-]{6,24}$/.test(v), "Enter a phone number").catch(""),
      location: shortText(120).catch(""),
    })
    .catch({ email: "", whatsapp: "", location: "" }),
  social: z
    .object({
      facebook: httpsUrl.catch(""),
      instagram: httpsUrl.catch(""),
      youtube: httpsUrl.catch(""),
      tiktok: httpsUrl.catch(""),
      linkedin: httpsUrl.catch(""),
      x: httpsUrl.catch(""),
    })
    .catch({ facebook: "", instagram: "", youtube: "", tiktok: "", linkedin: "", x: "" }),
});

export type BrandKit = z.infer<typeof brandKitSchema>;
export type SocialKey = keyof BrandKit["social"];

/** Strict version for saving: reports errors instead of silently falling back. */
export const brandKitInputSchema = z.object({
  font: z.enum(["modern", "friendly", "classic", "bold"]),
  corners: z.enum(["sharp", "soft", "round"]),
  mode: z.enum(["light", "dark"]),
  iconUrl: httpsUrl,
  tagline: shortText(90),
  description: shortText(400),
  contact: z.object({
    email: z.string().trim().max(120).refine((v) => v === "" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), "Enter a valid email"),
    whatsapp: z.string().trim().max(24).refine((v) => v === "" || /^\+?[0-9 ()-]{6,24}$/.test(v), "Enter a phone number"),
    location: shortText(120),
  }),
  social: z.object({
    facebook: httpsUrl,
    instagram: httpsUrl,
    youtube: httpsUrl,
    tiktok: httpsUrl,
    linkedin: httpsUrl,
    x: httpsUrl,
  }),
});

/** Never throws: unknown or broken JSON becomes the default kit. */
export function parseBrandKit(raw: unknown): BrandKit {
  const obj = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
  return brandKitSchema.parse(obj);
}

export function normalizeHex(hex: string | null | undefined, fallback = DEFAULT_BRAND_COLOR): string {
  const v = (hex ?? "").trim();
  return HEX_RE.test(v) ? v.toUpperCase() : fallback;
}

function luminance(hex: string): number {
  const n = parseInt(normalizeHex(hex).slice(1), 16);
  const lin = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
}

export function contrastRatio(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

/** White or deep navy, whichever reads better on the colour. */
export function readableOn(hex: string): "#FFFFFF" | "#09152B" {
  return contrastRatio(hex, "#FFFFFF") >= contrastRatio(hex, "#09152B") ? "#FFFFFF" : "#09152B";
}

/** Mix two hex colours (t = share of b). */
export function mixHex(a: string, b: string, t: number): string {
  const pa = parseInt(normalizeHex(a).slice(1), 16);
  const pb = parseInt(normalizeHex(b).slice(1), 16);
  const ch = (shift: number) => {
    const ca = (pa >> shift) & 255;
    const cb = (pb >> shift) & 255;
    return Math.round(ca + (cb - ca) * t);
  };
  return `#${[16, 8, 0].map((s) => ch(s).toString(16).padStart(2, "0")).join("")}`.toUpperCase();
}

export type SiteTheme = {
  primary: string;
  onPrimary: string;
  primarySoft: string;
  primaryDeep: string;
  radius: string;
  mode: "light" | "dark";
  font: FontStyle;
};

export function siteTheme(primaryColor: string | null | undefined, kit: BrandKit): SiteTheme {
  const primary = normalizeHex(primaryColor);
  const dark = kit.mode === "dark";
  return {
    primary,
    onPrimary: readableOn(primary),
    primarySoft: dark ? mixHex(primary, "#0B1324", 0.78) : mixHex(primary, "#FFFFFF", 0.9),
    primaryDeep: mixHex(primary, "#050D20", 0.55),
    radius: CORNER_STYLES[kit.corners].radius,
    mode: kit.mode,
    font: kit.font,
  };
}

const SANS = "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
const FONT_STACKS: Record<FontStyle, { heading: string; body: string }> = {
  modern: { heading: `var(--font-manrope), Manrope, ${SANS}`, body: `var(--font-inter), Inter, ${SANS}` },
  friendly: { heading: `var(--font-site-nunito), Nunito, ${SANS}`, body: `var(--font-site-nunito), Nunito, ${SANS}` },
  classic: { heading: `var(--font-site-lora), Lora, Georgia, serif`, body: `var(--font-inter), Inter, ${SANS}` },
  bold: { heading: `var(--font-site-sora), Sora, ${SANS}`, body: `var(--font-inter), Inter, ${SANS}` },
};

/** CSS custom properties consumed by the site renderer (`.cs-site` in globals.css). */
export function siteThemeVars(theme: SiteTheme): Record<string, string> {
  const dark = theme.mode === "dark";
  return {
    "--site-primary": theme.primary,
    "--site-on-primary": theme.onPrimary,
    "--site-primary-soft": theme.primarySoft,
    "--site-primary-deep": theme.primaryDeep,
    "--site-primary-light": mixHex(theme.primary, "#FFFFFF", 0.55),
    "--site-radius": theme.radius,
    "--site-bg": dark ? "#070E1D" : "#FFFFFF",
    "--site-bg-alt": dark ? "#0B1427" : "#F6F8FC",
    "--site-card": dark ? "#0F1A30" : "#FFFFFF",
    "--site-ink": dark ? "#EEF2F9" : "#09152B",
    "--site-muted": dark ? "#A3B1C8" : "#4B5872",
    "--site-line": dark ? "#1D2A45" : "#E5EAF2",
    "--site-heading-font": FONT_STACKS[theme.font].heading,
    "--site-body-font": FONT_STACKS[theme.font].body,
  };
}

export function initialsFor(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const letters = words.filter((w) => /^[A-Za-z]/.test(w)).slice(0, 2).map((w) => w[0]!.toUpperCase());
  return letters.join("") || (name.trim()[0]?.toUpperCase() ?? "A");
}
