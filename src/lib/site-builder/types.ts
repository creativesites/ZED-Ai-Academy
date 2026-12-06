import { BRAND_COLORS, DEFAULT_PRIMARY_COLOR, DEFAULT_SECONDARY_COLOR } from "../brand.ts";

export type SiteEngine = "legacy" | "builder";

export type TenantPageType = "home" | "courses" | "about" | "contact" | "custom";
export type TenantPageStatus = "draft" | "published";

export type FontPairing =
  | "modern"      // Manrope + Inter
  | "editorial"   // Georgia / Serif Display + Inter
  | "technical"   // Manrope + JetBrains Mono accents
  | "heritage"    // Classic Serif + Clean Sans
  | "minimal";    // Inter tight display + Inter

export type HeaderStyle = "clean" | "centered" | "floating" | "institutional";
export type FooterStyle = "columns" | "minimal" | "dark";
export type SurfaceMode = "light" | "dark" | "warm";
export type ButtonRadius = "none" | "md" | "xl" | "full";

export interface SiteThemeConfig {
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  surfaceMode: SurfaceMode;
  fontPairing: FontPairing;
  buttonRadius: ButtonRadius;
  logoDarkUrl?: string;
  faviconUrl?: string;
}

export interface SiteNavLink {
  id: string;
  label: string;
  href: string; // relative path like "", "/courses", "/about", "/contact", or external URL
  openInNewTab?: boolean;
}

export interface SiteHeaderConfig {
  style: HeaderStyle;
  announcementText?: string;
  showAnnouncement?: boolean;
  ctaLabel: string;
  ctaHref: string;
  links: SiteNavLink[];
}

export interface SiteFooterColumn {
  title: string;
  links: { label: string; href: string }[];
}

export interface SiteSocialLinks {
  website?: string;
  twitter?: string;
  linkedin?: string;
  instagram?: string;
  youtube?: string;
  facebook?: string;
  whatsapp?: string;
}

export interface SiteFooterConfig {
  style: FooterStyle;
  tagline: string;
  copyright: string;
  columns: SiteFooterColumn[];
  socials: SiteSocialLinks;
}

export interface SiteContactInfo {
  email: string;
  phone: string;
  whatsapp: string;
  address: string;
  hours: string;
}

export interface SiteSeoDefaults {
  titleSuffix: string;
  description: string;
  ogImage?: string;
}

export interface TenantSiteRecord {
  company_id: string;
  site_engine: SiteEngine;
  template_id: string;
  theme: SiteThemeConfig;
  header_config: SiteHeaderConfig;
  footer_config: SiteFooterConfig;
  contact_info: SiteContactInfo;
  seo_defaults: SiteSeoDefaults;
  created_at?: string;
  updated_at?: string;
}

export interface PuckPageData {
  content: Array<{
    type: string;
    props: Record<string, any>;
  }>;
  root: {
    props?: Record<string, any>;
  };
  zones?: Record<string, Array<{ type: string; props: Record<string, any> }>>;
}

export interface TenantPageRecord {
  id: string;
  company_id: string;
  slug: string;
  title: string;
  page_type: TenantPageType;
  status: TenantPageStatus;
  draft_data: PuckPageData;
  published_data: PuckPageData | null;
  seo_title: string | null;
  seo_description: string | null;
  show_in_nav: boolean;
  nav_order: number;
  published_at: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface TenantContactSubmission {
  id: string;
  company_id: string;
  name: string;
  email: string;
  phone: string | null;
  subject: string | null;
  message: string;
  status: "new" | "read" | "replied" | "archived";
  created_at: string;
}

/**
 * Live academy data injected into Puck render & editor contexts so dynamic
 * blocks (Course Catalog, Live Stats, Contact Form) stay wired to real data.
 */
export interface SiteLiveContext {
  tenant: {
    id: string;
    name: string;
    slug: string;
    logo_url: string | null;
    primary_color: string | null;
  };
  courses: Array<{
    id: string;
    title: string;
    slug: string;
    description: string | null;
    thumbnail_url: string | null;
    price_type: string;
    price_amount: number | null;
    category?: string | null;
    level?: string | null;
  }>;
  stats: {
    students: number;
    courses: number;
    completions: number;
    successRate: string;
  };
  contactInfo: SiteContactInfo;
  theme: SiteThemeConfig;
  reviews?: {
    items: Array<{
      id: string;
      user_id: string;
      author_name: string;
      author_role: string | null;
      rating: number;
      comment: string;
      created_at: string;
    }>;
    totalCount: number;
    averageRating: number | null;
    currentUserId: string | null;
    currentUserReview: {
      id: string;
      user_id: string;
      author_name: string;
      author_role: string | null;
      rating: number;
      comment: string;
      created_at: string;
    } | null;
  };
  isEditorPreview?: boolean;
}

/**
 * Slugs reserved by Next.js static routes under `/academy/[domain]/*` or platform internals.
 * Custom tenant pages cannot use these slugs.
 */
export const RESERVED_TENANT_PAGE_SLUGS = new Set([
  "admin",
  "classroom",
  "dashboard",
  "courses",
  "practice",
  "live",
  "join",
  "api",
  "auth",
  "sign-in",
  "sign-up",
  "login",
  "register",
  "settings",
  "site-builder",
  "certificates",
  "checkout",
  "learn",
]);

export function sanitizePageSlug(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

export function validateCustomPageSlug(slug: string): { ok: boolean; error?: string; slug: string } {
  const clean = sanitizePageSlug(slug);
  if (!clean) {
    return { ok: false, error: "Page URL slug cannot be empty.", slug: clean };
  }
  if (clean.length < 2 || clean.length > 60) {
    return { ok: false, error: "Slug must be between 2 and 60 characters.", slug: clean };
  }
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(clean)) {
    return { ok: false, error: "Slug may only contain lowercase letters, numbers, and hyphens.", slug: clean };
  }
  if (clean === "home" || RESERVED_TENANT_PAGE_SLUGS.has(clean)) {
    return { ok: false, error: `"${clean}" is a reserved URL path. Choose another slug.`, slug: clean };
  }
  return { ok: true, slug: clean };
}

export function resolveSiteHref(tenantSlug: string, href: string): string {
  const trimmed = (href || "").trim();
  if (!trimmed) return `/academy/${tenantSlug}`;
  if (
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("mailto:") ||
    trimmed.startsWith("tel:") ||
    trimmed.startsWith("#")
  ) {
    return trimmed;
  }
  if (trimmed.startsWith(`/academy/${tenantSlug}`)) {
    return trimmed;
  }
  if (trimmed === "/" || trimmed === "/home" || trimmed === "home") {
    return `/academy/${tenantSlug}`;
  }
  const normalized = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
  return `/academy/${tenantSlug}${normalized}`;
}

export function getDefaultTheme(primaryColor?: string | null): SiteThemeConfig {
  return {
    primaryColor: primaryColor || DEFAULT_PRIMARY_COLOR,
    secondaryColor: DEFAULT_SECONDARY_COLOR,
    accentColor: BRAND_COLORS.gold,
    surfaceMode: "light",
    fontPairing: "modern",
    buttonRadius: "xl",
  };
}

export function getDefaultHeader(academyName: string): SiteHeaderConfig {
  return {
    style: "clean",
    showAnnouncement: false,
    announcementText: `New cohorts now enrolling at ${academyName}`,
    ctaLabel: "Explore Courses",
    ctaHref: "/courses",
    links: [
      { id: "nav-home", label: "Home", href: "/" },
      { id: "nav-courses", label: "Courses", href: "/courses" },
      { id: "nav-about", label: "About", href: "/about" },
      { id: "nav-contact", label: "Contact", href: "/contact" },
    ],
  };
}

export function getDefaultFooter(academyName: string): SiteFooterConfig {
  return {
    style: "columns",
    tagline: `Practical learning, live mentorship, and recognized credentials at ${academyName}.`,
    copyright: `© ${new Date().getFullYear()} ${academyName}. All rights reserved.`,
    columns: [
      {
        title: "Academy",
        links: [
          { label: "Home", href: "/" },
          { label: "All Courses", href: "/courses" },
          { label: "About Us", href: "/about" },
          { label: "Contact", href: "/contact" },
        ],
      },
      {
        title: "Student Portal",
        links: [
          { label: "Student Dashboard", href: "/dashboard" },
          { label: "Classroom", href: "/classroom" },
          { label: "AI Practice", href: "/practice" },
        ],
      },
    ],
    socials: {},
  };
}

export function getDefaultContactInfo(academyName: string): SiteContactInfo {
  return {
    email: `hello@${sanitizePageSlug(academyName) || "academy"}.edu`,
    phone: "",
    whatsapp: "",
    address: "Online & Worldwide",
    hours: "Mon – Fri, 8:00 AM – 5:00 PM",
  };
}

export function getDefaultSeo(academyName: string): SiteSeoDefaults {
  return {
    titleSuffix: academyName,
    description: `Explore courses, live classes, and programs at ${academyName}.`,
  };
}

export function normalizeTenantSite(
  raw: Partial<TenantSiteRecord> | null | undefined,
  company: { id: string; name: string; primary_color?: string | null }
): TenantSiteRecord {
  const defaultTheme = getDefaultTheme(company.primary_color);
  const defaultHeader = getDefaultHeader(company.name);
  const defaultFooter = getDefaultFooter(company.name);
  const defaultContact = getDefaultContactInfo(company.name);
  const defaultSeo = getDefaultSeo(company.name);

  return {
    company_id: company.id,
    site_engine: raw?.site_engine === "builder" ? "builder" : "legacy",
    template_id: raw?.template_id || "atelier",
    theme: { ...defaultTheme, ...(raw?.theme || {}) },
    header_config: {
      ...defaultHeader,
      ...(raw?.header_config || {}),
      links:
        Array.isArray(raw?.header_config?.links) && raw.header_config.links.length > 0
          ? raw.header_config.links
          : defaultHeader.links,
    },
    footer_config: {
      ...defaultFooter,
      ...(raw?.footer_config || {}),
      columns:
        Array.isArray(raw?.footer_config?.columns) && raw.footer_config.columns.length > 0
          ? raw.footer_config.columns
          : defaultFooter.columns,
      socials: { ...defaultFooter.socials, ...(raw?.footer_config?.socials || {}) },
    },
    contact_info: { ...defaultContact, ...(raw?.contact_info || {}) },
    seo_defaults: { ...defaultSeo, ...(raw?.seo_defaults || {}) },
    created_at: raw?.created_at,
    updated_at: raw?.updated_at,
  };
}
