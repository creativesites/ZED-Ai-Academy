"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Palette,
  LayoutGrid,
  Navigation,
  Inbox,
  Archive,
  ExternalLink,
  Copy,
  Check,
  Loader2,
  Sparkles,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Wand2,
  Eye,
  Globe,
  FileText,
  Mail,
  Phone,
  Clock,
  AlertTriangle,
  Pencil,
  CheckCircle2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FileUpload } from "@/components/creator/blocks/file-upload";
import { CURATED_PALETTES, getContrastRatio } from "@/components/creator/branding/palette-presets";
import { SettingsForm as LegacySettingsForm } from "@/components/creator/settings-form";
import { SITE_TEMPLATES } from "@/lib/site-builder/templates";
import {
  sanitizePageSlug,
  type ButtonRadius,
  type FontPairing,
  type FooterStyle,
  type HeaderStyle,
  type SiteContactInfo,
  type SiteFooterConfig,
  type SiteHeaderConfig,
  type SiteNavLink,
  type SiteSeoDefaults,
  type SiteThemeConfig,
  type SurfaceMode,
  type TenantContactSubmission,
  type TenantPageRecord,
  type TenantSiteRecord,
} from "@/lib/site-builder/types";
import {
  applySiteTemplate,
  createTenantPage,
  deleteTenantPage,
  toggleTenantSiteEngine,
  updateContactSubmissionStatus,
  updateTenantBrandAndSite,
  updateTenantPageMeta,
} from "@/actions/site-builder";
import { DEFAULT_PRIMARY_COLOR } from "@/lib/brand";

type SectionId = "brand" | "pages" | "navigation" | "inquiries" | "legacy";

interface BrandingSettingsStudioProps {
  tenantSlug: string;
  academyName: string;
  initialLogoUrl: string;
  initialPrimaryColor: string;
  legacyTemplate: string;
  legacyContent: Record<string, any>;
  initialSite: TenantSiteRecord;
  initialPages: TenantPageRecord[];
  initialInquiries: TenantContactSubmission[];
  migrationPending?: boolean;
}

const FONT_PAIRING_OPTIONS: Array<{ id: FontPairing; name: string; sample: string }> = [
  { id: "modern", name: "Modern Sans", sample: "Manrope + Inter" },
  { id: "editorial", name: "Editorial Serif", sample: "Serif Display + Sans" },
  { id: "technical", name: "Tech & Mono", sample: "Clean Sans + Mono Labels" },
  { id: "heritage", name: "Classic Heritage", sample: "Traditional Serif" },
  { id: "minimal", name: "Swiss Minimal", sample: "Tight Grotesque Sans" },
];

const RADIUS_OPTIONS: Array<{ id: ButtonRadius; label: string; preview: string }> = [
  { id: "none", label: "Sharp", preview: "rounded-none" },
  { id: "md", label: "Crisp", preview: "rounded-lg" },
  { id: "xl", label: "Soft", preview: "rounded-xl" },
  { id: "full", label: "Pill", preview: "rounded-full" },
];

export function BrandingSettingsStudio({
  tenantSlug,
  academyName,
  initialLogoUrl,
  initialPrimaryColor,
  legacyTemplate,
  legacyContent,
  initialSite,
  initialPages,
  initialInquiries,
  migrationPending = false,
}: BrandingSettingsStudioProps) {
  const router = useRouter();
  const [section, setSection] = useState<SectionId>("brand");

  // Brand + Site State
  const [logoUrl, setLogoUrl] = useState(initialLogoUrl || "");
  const [siteEngine, setSiteEngine] = useState(initialSite.site_engine);
  const [templateId, setTemplateId] = useState(initialSite.template_id);
  const [theme, setTheme] = useState<SiteThemeConfig>({
    ...initialSite.theme,
    primaryColor: initialPrimaryColor || initialSite.theme.primaryColor || DEFAULT_PRIMARY_COLOR,
  });
  const [headerConfig, setHeaderConfig] = useState<SiteHeaderConfig>(initialSite.header_config);
  const [footerConfig, setFooterConfig] = useState<SiteFooterConfig>(initialSite.footer_config);
  const [contactInfo, setContactInfo] = useState<SiteContactInfo>(initialSite.contact_info);
  const [seoDefaults, setSeoDefaults] = useState<SiteSeoDefaults>(initialSite.seo_defaults);

  // Pages + Inquiries state
  const [pages, setPages] = useState<TenantPageRecord[]>(initialPages);
  const [inquiries, setInquiries] = useState<TenantContactSubmission[]>(initialInquiries);

  // Template + Page creation controls
  const [keepBrandColorOnTemplate, setKeepBrandColorOnTemplate] = useState(true);
  const [applyingTemplateId, setApplyingTemplateId] = useState<string | null>(null);
  const [showNewPageForm, setShowNewPageForm] = useState(false);
  const [newPageTitle, setNewPageTitle] = useState("");
  const [newPageSlug, setNewPageSlug] = useState("");

  // Transitions
  const [saving, startSaving] = useTransition();
  const [switchingEngine, startSwitchingEngine] = useTransition();
  const [creatingPage, startCreatingPage] = useTransition();

  const contrast = useMemo(() => getContrastRatio(theme.primaryColor), [theme.primaryColor]);
  const unreadCount = useMemo(() => inquiries.filter((i) => i.status === "new").length, [inquiries]);

  const copyLiveLink = () => {
    const url = `${window.location.origin}/academy/${tenantSlug}`;
    navigator.clipboard.writeText(url);
    toast.success("Copied live academy URL!");
  };

  const handleSaveSettings = () => {
    if (migrationPending) {
      toast.error("Please apply the Site Builder SQL migration first, or use the Classic Homepage tab.");
      return;
    }
    startSaving(async () => {
      try {
        await updateTenantBrandAndSite({
          tenantSlug,
          logoUrl,
          primaryColor: theme.primaryColor,
          siteEngine,
          theme,
          headerConfig,
          footerConfig,
          contactInfo,
          seoDefaults,
        });
        toast.success("Branding and site settings saved!");
        router.refresh();
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Failed to save settings");
      }
    });
  };

  const handleSwitchEngine = (nextEngine: "legacy" | "builder") => {
    if (migrationPending) {
      toast.error("Run the Supabase migration (20261206000000_tenant_site_builder.sql) to enable the Site Builder.");
      return;
    }
    startSwitchingEngine(async () => {
      try {
        await toggleTenantSiteEngine(tenantSlug, nextEngine);
        setSiteEngine(nextEngine);
        toast.success(
          nextEngine === "builder"
            ? "Multi-Page Site Builder is now LIVE on your public academy!"
            : "Switched back to Classic Homepage."
        );
        router.refresh();
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Could not switch site engine");
      }
    });
  };

  const handleApplyTemplate = async (nextTemplateId: string) => {
    if (migrationPending) {
      toast.error("Run the Supabase migration first to scaffold multi-page templates.");
      return;
    }
    setApplyingTemplateId(nextTemplateId);
    try {
      await applySiteTemplate({
        tenantSlug,
        templateId: nextTemplateId,
        keepBrandColor: keepBrandColorOnTemplate,
        activateBuilder: false,
      });
      const tpl = SITE_TEMPLATES.find((t) => t.id === nextTemplateId);
      setTemplateId(nextTemplateId);
      if (tpl) {
        setTheme((prev) => ({
          ...tpl.theme,
          primaryColor: keepBrandColorOnTemplate ? prev.primaryColor : tpl.theme.primaryColor,
          logoDarkUrl: prev.logoDarkUrl,
          faviconUrl: prev.faviconUrl,
        }));
      }
      toast.success(`Applied "${tpl?.name || nextTemplateId}" (Home, Courses, About & Contact updated)!`);
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to apply template");
    } finally {
      setApplyingTemplateId(null);
    }
  };

  const handleCreatePage = (e: React.FormEvent) => {
    e.preventDefault();
    startCreatingPage(async () => {
      try {
        const res = await createTenantPage({
          tenantSlug,
          title: newPageTitle,
          slug: newPageSlug || sanitizePageSlug(newPageTitle),
          showInNav: true,
        });
        if (!res.ok) {
          toast.error(res.error);
          return;
        }
        toast.success(`Created "${res.page.title}"!`);
        setShowNewPageForm(false);
        setNewPageTitle("");
        setNewPageSlug("");
        router.push(`/academy/${tenantSlug}/admin/site-builder/${res.page.slug}`);
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Failed to create page");
      }
    });
  };

  const handleTogglePageStatus = async (page: TenantPageRecord) => {
    const nextStatus = page.status === "published" ? "draft" : "published";
    try {
      await updateTenantPageMeta({ tenantSlug, pageId: page.id, status: nextStatus });
      setPages((prev) =>
        prev.map((p) => (p.id === page.id ? { ...p, status: nextStatus } : p))
      );
      toast.success(nextStatus === "published" ? `Published "${page.title}"` : `Moved "${page.title}" to Draft`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update page");
    }
  };

  const handleDeletePage = async (page: TenantPageRecord) => {
    if (!confirm(`Delete page "${page.title}" (/${page.slug})? This cannot be undone.`)) return;
    try {
      await deleteTenantPage(tenantSlug, page.id);
      setPages((prev) => prev.filter((p) => p.id !== page.id));
      toast.success(`Deleted "${page.title}"`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not delete page");
    }
  };

  const moveNavLink = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= headerConfig.links.length) return;
    const next = [...headerConfig.links];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    setHeaderConfig((prev) => ({ ...prev, links: next }));
  };

  const handleUpdateInquiryStatus = async (
    id: string,
    status: "new" | "read" | "replied" | "archived"
  ) => {
    try {
      await updateContactSubmissionStatus(tenantSlug, id, status);
      setInquiries((prev) => prev.map((inq) => (inq.id === id ? { ...inq, status } : inq)));
      toast.success(`Marked inquiry as ${status}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update inquiry");
    }
  };

  const navSections: Array<{
    id: SectionId;
    label: string;
    description: string;
    icon: any;
    badge?: string | number;
  }> = [
    {
      id: "brand",
      label: "Brand Identity",
      description: "Logo, colors & typography",
      icon: Palette,
    },
    {
      id: "pages",
      label: "Website & Pages",
      description: "Site Builder & 8 templates",
      icon: LayoutGrid,
      badge: siteEngine === "builder" ? "Live" : "Beta",
    },
    {
      id: "navigation",
      label: "Header, Footer & Contact",
      description: "Menu links & contact info",
      icon: Navigation,
    },
    {
      id: "inquiries",
      label: "Contact Inquiries",
      description: "Messages from visitors",
      icon: Inbox,
      badge: unreadCount > 0 ? unreadCount : undefined,
    },
    {
      id: "legacy",
      label: "Classic Homepage",
      description: "Legacy single-page editor",
      icon: Archive,
    },
  ];

  const previewRadius =
    theme.buttonRadius === "none"
      ? "rounded-none"
      : theme.buttonRadius === "md"
      ? "rounded-lg"
      : theme.buttonRadius === "full"
      ? "rounded-full"
      : "rounded-xl";

  return (
    <div className="space-y-6">
      {/* Migration Banner (shown only if SQL migration hasn't been applied yet) */}
      {migrationPending && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 flex items-start gap-3 text-amber-950">
          <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="text-xs sm:text-sm space-y-1">
            <p className="font-bold">Site Builder database tables not yet applied</p>
            <p className="text-amber-800">
              Apply <code className="px-1.5 py-0.5 rounded bg-amber-100 font-mono text-xs">supabase/migrations/20261206000000_tenant_site_builder.sql</code> in Supabase to save multi-page Site Builder pages and contact inquiries. Your Classic Homepage continues working normally in the meantime.
            </p>
          </div>
        </div>
      )}

      {/* Clean Studio Top Bar */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <div
            className="h-12 w-12 rounded-2xl flex items-center justify-center text-white font-extrabold text-lg shrink-0 shadow-xs overflow-hidden"
            style={{ backgroundColor: theme.primaryColor }}
          >
            {logoUrl ? (
              <img src={logoUrl} alt={academyName} className="h-full w-full object-contain p-1.5 bg-white" />
            ) : (
              (academyName || tenantSlug).charAt(0).toUpperCase()
            )}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg sm:text-xl font-extrabold text-ink tracking-tight truncate">
                {academyName}
              </h1>
              <span
                className={cn(
                  "px-2.5 py-0.5 rounded text-[11px] font-bold border",
                  siteEngine === "builder"
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                    : "bg-slate-100 text-slate-600 border-slate-200"
                )}
              >
                {siteEngine === "builder" ? "Multi-Page Site Builder Live" : "Classic Homepage Active"}
              </span>
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-500 font-mono mt-0.5">
              <span className="truncate">/academy/{tenantSlug}</span>
              <button
                type="button"
                onClick={copyLiveLink}
                className="text-slate-400 hover:text-slate-800 transition-colors cursor-pointer"
                title="Copy public URL"
              >
                <Copy className="h-3.5 w-3.5" />
              </button>
              <Link
                href={`/academy/${tenantSlug}`}
                target="_blank"
                className="inline-flex items-center gap-1 text-brand-text font-sans font-semibold hover:underline"
              >
                Visit Site <ExternalLink className="h-3 w-3" />
              </Link>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:flex sm:flex-wrap items-stretch sm:items-center gap-2.5 w-full lg:w-auto">
          <Link
            href={`/academy/${tenantSlug}/admin/site-builder/home`}
            className="min-h-11 sm:h-10 px-4 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-ink text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
          >
            <Wand2 className="h-3.5 w-3.5 text-brand-text" />
            Open Visual Site Builder
          </Link>

          {section !== "legacy" && section !== "inquiries" && (
            <Button
              type="button"
              onClick={handleSaveSettings}
              disabled={saving}
              className="min-h-11 sm:h-10 px-5 rounded-xl text-white text-xs font-bold shadow-xs"
              style={{ backgroundColor: theme.primaryColor }}
            >
              {saving ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> Saving...
                </>
              ) : (
                <>
                  <Sparkles className="h-3.5 w-3.5 mr-1.5" /> Save Changes
                </>
              )}
            </Button>
          )}
        </div>
      </div>

      {/* Main Responsive Workspace: Left Sidebar + Right Content */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Sidebar Navigation — horizontal snap-scroll tabs on mobile, vertical rail on lg+ */}
        <aside className="lg:col-span-3 min-w-0">
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-2 flex lg:flex-col gap-1 overflow-x-auto snap-x snap-mandatory [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {navSections.map((item) => {
              const Icon = item.icon;
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSection(item.id)}
                  className={cn(
                    "flex items-center gap-3 px-3.5 py-2.5 min-h-11 rounded-xl text-left transition-all whitespace-nowrap lg:whitespace-normal cursor-pointer shrink-0 snap-start lg:w-full",
                    active
                      ? "bg-brand-soft text-brand-text"
                      : "text-slate-600 hover:bg-slate-50 hover:text-ink"
                  )}
                >
                  <div
                    className={cn(
                      "h-8 w-8 rounded-lg flex items-center justify-center shrink-0",
                      active ? "bg-brand text-white" : "bg-slate-100 text-slate-500"
                    )}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold truncate">{item.label}</span>
                      {item.badge !== undefined && (
                        <span
                          className={cn(
                            "px-1.5 py-0.5 rounded-md text-[10px] font-bold",
                            active ? "bg-white text-brand-text" : "bg-slate-100 text-slate-600"
                          )}
                        >
                          {item.badge}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-400 hidden lg:block truncate">
                      {item.description}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Active Panel */}
        <div className="lg:col-span-9 space-y-6">
          {/* ================================================================
              SECTION 1: BRAND IDENTITY
              ================================================================ */}
          {section === "brand" && (
            <div className="grid xl:grid-cols-12 gap-6 items-start">
              <div className="xl:col-span-7 space-y-6">
                {/* Logo Card */}
                <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-6 space-y-4">
                  <div>
                    <h2 className="text-base font-extrabold text-ink">Academy Logo</h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Displayed in your website header, student portal, and certificates.
                    </p>
                  </div>

                  <FileUpload
                    courseId="site-assets"
                    tenantSlug={tenantSlug}
                    folder="logos"
                    accept="image/*"
                    isImage={true}
                    currentUrl={logoUrl}
                    onUpload={(url) => setLogoUrl(url)}
                  />
                </div>

                {/* Color Palette Card */}
                <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-6 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="text-base font-extrabold text-ink">Brand Colors</h2>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Synced across your public site, buttons, courses, and classroom.
                      </p>
                    </div>
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 text-[11px] font-bold">
                      <span className="text-slate-400">Contrast:</span>
                      <span
                        className={cn(
                          contrast.rating === "AAA"
                            ? "text-emerald-700"
                            : contrast.rating === "AA"
                            ? "text-blue-700"
                            : "text-amber-700"
                        )}
                      >
                        {contrast.rating} ({contrast.onWhite}:1)
                      </span>
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-3 gap-3">
                    {[
                      { key: "primaryColor" as const, label: "Primary" },
                      { key: "secondaryColor" as const, label: "Secondary / Dark" },
                      { key: "accentColor" as const, label: "Accent" },
                    ].map((c) => (
                      <div key={c.key} className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
                        <Label className="text-[11px] font-bold text-slate-600">{c.label}</Label>
                        <div className="flex items-center gap-2">
                          <label className="relative h-9 w-9 shrink-0 cursor-pointer">
                            <input
                              type="color"
                              value={theme[c.key]}
                              onChange={(e) => setTheme((prev) => ({ ...prev, [c.key]: e.target.value }))}
                              className="absolute inset-0 opacity-0 cursor-pointer"
                            />
                            <span
                              className="block h-full w-full rounded-lg border-2 border-white shadow-xs"
                              style={{ backgroundColor: theme[c.key] }}
                            />
                          </label>
                          <Input
                            value={theme[c.key]}
                            onChange={(e) => setTheme((prev) => ({ ...prev, [c.key]: e.target.value }))}
                            className="h-9 font-mono text-xs uppercase bg-white"
                            maxLength={7}
                          />
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Quick Curated Palettes */}
                  <div className="space-y-2 pt-1">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Quick Palettes
                    </span>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {CURATED_PALETTES.map((pal) => (
                        <button
                          key={pal.id}
                          type="button"
                          onClick={() =>
                            setTheme((prev) => ({
                              ...prev,
                              primaryColor: pal.primary,
                              secondaryColor: pal.secondary,
                            }))
                          }
                          className={cn(
                            "p-2.5 rounded-xl border text-left transition-all flex items-center gap-2 cursor-pointer",
                            theme.primaryColor.toLowerCase() === pal.primary.toLowerCase()
                              ? "border-brand bg-brand-soft"
                              : "border-slate-200/80 hover:border-slate-300 bg-white"
                          )}
                        >
                          <span
                            className="h-5 w-5 rounded-md shrink-0 border border-black/10"
                            style={{ backgroundColor: pal.primary }}
                          />
                          <span className="text-xs font-semibold text-slate-700 truncate">{pal.name}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Typography, Surface & Button Radius */}
                <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-6 space-y-5">
                  <div>
                    <h2 className="text-base font-extrabold text-ink">Typography &amp; Visual Style</h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Controls the personality of your Site Builder pages.
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Label className="text-xs font-bold text-slate-700">Font Pairing</Label>
                    <div className="grid sm:grid-cols-2 gap-2.5">
                      {FONT_PAIRING_OPTIONS.map((fp) => (
                        <button
                          key={fp.id}
                          type="button"
                          onClick={() => setTheme((prev) => ({ ...prev, fontPairing: fp.id }))}
                          className={cn(
                            "p-3 rounded-xl border text-left transition-all cursor-pointer",
                            theme.fontPairing === fp.id
                              ? "border-brand bg-brand-soft"
                              : "border-slate-200 hover:border-slate-300"
                          )}
                        >
                          <div className="text-xs font-bold text-ink">{fp.name}</div>
                          <div className="text-[11px] text-slate-500">{fp.sample}</div>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-4 pt-2">
                    <div className="space-y-2">
                      <Label className="text-xs font-bold text-slate-700">Surface Theme</Label>
                      <div className="grid grid-cols-3 gap-2">
                        {(["light", "warm", "dark"] as SurfaceMode[]).map((mode) => (
                          <button
                            key={mode}
                            type="button"
                            onClick={() => setTheme((prev) => ({ ...prev, surfaceMode: mode }))}
                            className={cn(
                              "py-2.5 px-2 rounded-xl border text-xs font-bold capitalize cursor-pointer",
                              theme.surfaceMode === mode
                                ? "border-brand bg-brand-soft text-brand-text"
                                : "border-slate-200 text-slate-600 hover:bg-slate-50"
                            )}
                          >
                            {mode}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label className="text-xs font-bold text-slate-700">Button Shape</Label>
                      <div className="grid grid-cols-4 gap-1.5">
                        {RADIUS_OPTIONS.map((r) => (
                          <button
                            key={r.id}
                            type="button"
                            onClick={() => setTheme((prev) => ({ ...prev, buttonRadius: r.id }))}
                            className={cn(
                              "py-2.5 px-1 rounded-xl border text-[11px] font-bold cursor-pointer",
                              theme.buttonRadius === r.id
                                ? "border-brand bg-brand-soft text-brand-text"
                                : "border-slate-200 text-slate-600 hover:bg-slate-50"
                            )}
                          >
                            {r.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Sticky Live Brand Kit Preview Card */}
              <div className="xl:col-span-5 xl:sticky xl:top-24 space-y-4">
                <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
                  <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-600">Live Identity Preview</span>
                    <span className="text-[10px] font-mono text-slate-400 uppercase">{theme.surfaceMode}</span>
                  </div>

                  <div
                    className={cn(
                      "p-5 space-y-5 transition-colors",
                      theme.surfaceMode === "dark"
                        ? "bg-[#080c16] text-white"
                        : theme.surfaceMode === "warm"
                        ? "bg-[#fbf9f5] text-stone-900"
                        : "bg-white text-slate-900"
                    )}
                  >
                    {/* Mini Navbar */}
                    <div
                      className={cn(
                        "flex items-center justify-between p-3 rounded-xl border",
                        theme.surfaceMode === "dark"
                          ? "bg-white/5 border-white/10"
                          : "bg-white border-slate-200/80"
                      )}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <div
                          className="h-7 w-7 rounded-lg flex items-center justify-center text-white text-xs font-extrabold shrink-0 overflow-hidden"
                          style={{ backgroundColor: theme.primaryColor }}
                        >
                          {logoUrl ? (
                            <img src={logoUrl} alt="" className="h-full w-full object-contain bg-white p-0.5" />
                          ) : (
                            academyName.charAt(0).toUpperCase()
                          )}
                        </div>
                        <span className="text-xs font-extrabold truncate">{academyName}</span>
                      </div>
                      <span
                        className={cn("px-2.5 py-1 text-[10px] font-bold text-white shrink-0", previewRadius)}
                        style={{ backgroundColor: theme.primaryColor }}
                      >
                        {headerConfig.ctaLabel || "Courses"}
                      </span>
                    </div>

                    {/* Mini Hero Snippet */}
                    <div className="space-y-2.5">
                      <span
                        className="inline-block text-[10px] font-bold uppercase tracking-[0.2em]"
                        style={{ color: theme.primaryColor }}
                      >
                        Academy Preview
                      </span>
                      <h3
                        className={cn(
                          "text-xl font-extrabold leading-tight",
                          (theme.fontPairing === "editorial" || theme.fontPairing === "heritage") && "font-serif"
                        )}
                      >
                        Learn practical skills with {academyName}
                      </h3>
                      <p className="text-xs opacity-70 leading-relaxed">
                        Your brand colors, logo, and typography update everywhere across your academy site.
                      </p>
                      <div className="flex items-center gap-2 pt-1">
                        <span
                          className={cn("px-4 py-2 text-xs font-bold text-white", previewRadius)}
                          style={{ backgroundColor: theme.primaryColor }}
                        >
                          Explore Courses
                        </span>
                        <span
                          className={cn(
                            "px-4 py-2 text-xs font-bold border",
                            previewRadius,
                            theme.surfaceMode === "dark" ? "border-white/20" : "border-slate-300"
                          )}
                        >
                          About Us
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ================================================================
              SECTION 2: WEBSITE & PAGES + 8 MULTI-PAGE TEMPLATES
              ================================================================ */}
          {section === "pages" && (
            <div className="space-y-6">
              {/* Engine Switcher Card */}
              <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <h2 className="text-base font-extrabold text-ink">Active Website Engine</h2>
                    <p className="text-xs text-slate-500 max-w-xl">
                      Build and preview your full multi-page site (Home, Courses, About, Contact &amp; custom pages) alongside your existing Classic Homepage, then switch live whenever you are ready.
                    </p>
                  </div>
                  <div className="inline-flex p-1 rounded-xl bg-slate-100 border border-slate-200 shrink-0">
                    <button
                      type="button"
                      disabled={switchingEngine}
                      onClick={() => handleSwitchEngine("legacy")}
                      className={cn(
                        "px-3.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer",
                        siteEngine === "legacy" ? "bg-white text-ink shadow-xs" : "text-slate-500 hover:text-ink"
                      )}
                    >
                      Classic Homepage
                    </button>
                    <button
                      type="button"
                      disabled={switchingEngine}
                      onClick={() => handleSwitchEngine("builder")}
                      className={cn(
                        "px-3.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer inline-flex items-center gap-1.5",
                        siteEngine === "builder" ? "bg-brand text-white shadow-xs" : "text-slate-500 hover:text-ink"
                      )}
                    >
                      {switchingEngine && <Loader2 className="h-3 w-3 animate-spin" />}
                      Multi-Page Site Builder
                    </button>
                  </div>
                </div>
              </div>

              {/* Pages List Card */}
              <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base font-extrabold text-ink">Site Pages</h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Every page is editable with drag-and-drop blocks in the Visual Site Builder.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setShowNewPageForm((v) => !v)}
                      className="h-9 rounded-xl text-xs font-bold"
                    >
                      <Plus className="h-3.5 w-3.5 mr-1" /> New Page
                    </Button>
                    <Link
                      href={`/academy/${tenantSlug}/admin/site-builder/home`}
                      className="h-9 px-3.5 rounded-xl text-white text-xs font-bold inline-flex items-center gap-1.5"
                      style={{ backgroundColor: theme.primaryColor }}
                    >
                      <Wand2 className="h-3.5 w-3.5" /> Visual Editor
                    </Link>
                  </div>
                </div>

                {showNewPageForm && (
                  <form
                    onSubmit={handleCreatePage}
                    className="p-4 rounded-xl bg-slate-50 border border-slate-200 grid sm:grid-cols-12 gap-3 items-end"
                  >
                    <div className="sm:col-span-5 space-y-1">
                      <Label className="text-xs font-bold">Page Title</Label>
                      <Input
                        required
                        value={newPageTitle}
                        onChange={(e) => {
                          setNewPageTitle(e.target.value);
                          setNewPageSlug(sanitizePageSlug(e.target.value));
                        }}
                        placeholder="e.g. Admissions, Pricing, Events"
                        className="h-10 bg-white"
                      />
                    </div>
                    <div className="sm:col-span-4 space-y-1">
                      <Label className="text-xs font-bold">URL Slug</Label>
                      <Input
                        required
                        value={newPageSlug}
                        onChange={(e) => setNewPageSlug(sanitizePageSlug(e.target.value))}
                        placeholder="admissions"
                        className="h-10 bg-white font-mono text-xs"
                      />
                    </div>
                    <div className="sm:col-span-3 flex gap-2">
                      <Button type="submit" disabled={creatingPage} className="h-10 flex-1 rounded-xl text-xs font-bold">
                        {creatingPage ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Create"}
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => setShowNewPageForm(false)}
                        className="h-10 w-10"
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  </form>
                )}

                {pages.length === 0 ? (
                  <div className="p-8 rounded-2xl border border-dashed border-slate-200 text-center space-y-3">
                    <FileText className="h-8 w-8 text-slate-300 mx-auto" />
                    <div className="space-y-1">
                      <p className="text-sm font-bold text-ink">No Site Builder pages initialized yet</p>
                      <p className="text-xs text-slate-500 max-w-md mx-auto">
                        Pick any of the 8 multi-page starter templates below — or open the Visual Site Builder — to scaffold your Home, Courses, About, and Contact pages automatically.
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100 border border-slate-200/80 rounded-xl overflow-hidden">
                    {pages.map((page) => {
                      const liveUrl =
                        page.slug === "home"
                          ? `/academy/${tenantSlug}`
                          : `/academy/${tenantSlug}/${page.slug}`;
                      const previewUrl = `${liveUrl}?preview=1`;

                      return (
                        <div
                          key={page.id}
                          className="p-4 bg-white hover:bg-slate-50/70 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="min-w-0 space-y-0.5">
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-sm text-ink truncate">{page.title}</span>
                              <span
                                className={cn(
                                  "px-2 py-0.5 rounded text-[10px] font-bold uppercase",
                                  page.status === "published"
                                    ? "bg-emerald-50 text-emerald-700"
                                    : "bg-amber-50 text-amber-700"
                                )}
                              >
                                {page.status}
                              </span>
                            </div>
                            <p className="text-xs font-mono text-slate-400 truncate">
                              /academy/{tenantSlug}
                              {page.slug === "home" ? "" : `/${page.slug}`}
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            <Link
                              href={`/academy/${tenantSlug}/admin/site-builder/${page.slug}`}
                              className="h-8 px-3 rounded-lg bg-ink hover:bg-brand text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
                            >
                              <Pencil className="h-3 w-3" /> Edit
                            </Link>
                            <Link
                              href={siteEngine === "builder" && page.status === "published" ? liveUrl : previewUrl}
                              target="_blank"
                              className="h-8 px-2.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-white text-xs font-semibold inline-flex items-center gap-1"
                            >
                              <Eye className="h-3 w-3" /> Preview
                            </Link>
                            <button
                              type="button"
                              onClick={() => handleTogglePageStatus(page)}
                              className="h-8 px-2.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-white text-xs font-semibold cursor-pointer"
                            >
                              {page.status === "published" ? "Unpublish" : "Publish"}
                            </button>
                            {page.slug !== "home" && page.page_type === "custom" && (
                              <button
                                type="button"
                                onClick={() => handleDeletePage(page)}
                                className="h-8 w-8 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 inline-flex items-center justify-center cursor-pointer"
                                title="Delete page"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* 8 Distinct Multi-Page Starter Templates */}
              <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-6 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base font-extrabold text-ink">8 Multi-Page Starter Templates</h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Each template creates a distinct 4-page site (Home, Courses, About, Contact) with its own architecture and layout.
                    </p>
                  </div>
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 cursor-pointer shrink-0">
                    <input
                      type="checkbox"
                      checked={keepBrandColorOnTemplate}
                      onChange={(e) => setKeepBrandColorOnTemplate(e.target.checked)}
                      className="rounded border-slate-300"
                    />
                    Keep my current primary color
                  </label>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  {SITE_TEMPLATES.map((tpl) => {
                    const isActive = templateId === tpl.id;
                    const isBusy = applyingTemplateId === tpl.id;
                    return (
                      <div
                        key={tpl.id}
                        className={cn(
                          "rounded-2xl border p-5 flex flex-col justify-between space-y-4 transition-all",
                          isActive ? "border-brand bg-brand-soft/40" : "border-slate-200/80 hover:border-slate-300"
                        )}
                      >
                        <div className="space-y-3">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                              {tpl.category}
                            </span>
                            <div className="flex items-center gap-1">
                              {tpl.previewColors.map((hex, i) => (
                                <span
                                  key={i}
                                  className="h-4 w-4 rounded-full border border-slate-200"
                                  style={{ backgroundColor: hex }}
                                />
                              ))}
                            </div>
                          </div>

                          <div>
                            <h3 className="font-extrabold text-ink text-sm flex items-center gap-2">
                              {tpl.name}
                              {isActive && (
                                <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-brand-text">
                                  <Check className="h-3 w-3" /> Selected
                                </span>
                              )}
                            </h3>
                            <p className="text-xs text-slate-600 mt-1 leading-relaxed">{tpl.description}</p>
                          </div>

                          <div className="text-[11px] font-mono text-slate-500 bg-slate-50 px-3 py-2 rounded-xl border border-slate-100">
                            {tpl.layoutSummary}
                          </div>
                        </div>

                        <Button
                          type="button"
                          variant={isActive ? "outline" : "default"}
                          disabled={Boolean(applyingTemplateId)}
                          onClick={() => handleApplyTemplate(tpl.id)}
                          className="w-full h-9 rounded-xl text-xs font-bold"
                        >
                          {isBusy ? (
                            <>
                              <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> Scaffolding 4 Pages...
                            </>
                          ) : isActive ? (
                            "Re-apply Template"
                          ) : (
                            "Use This Starter Site"
                          )}
                        </Button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* ================================================================
              SECTION 3: NAVIGATION, HEADER, FOOTER & CONTACT INFO
              ================================================================ */}
          {section === "navigation" && (
            <div className="space-y-6">
              {/* Header Config */}
              <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-6 space-y-5">
                <div>
                  <h2 className="text-base font-extrabold text-ink">Header &amp; Navigation Menu</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Configure the top bar style, menu links, and call-to-action button on your Site Builder pages.
                  </p>
                </div>

                <div className="grid sm:grid-cols-4 gap-2">
                  {(
                    [
                      { id: "clean", label: "Clean Bar" },
                      { id: "centered", label: "Centered Links" },
                      { id: "floating", label: "Floating Pill" },
                      { id: "institutional", label: "Institutional" },
                    ] as Array<{ id: HeaderStyle; label: string }>
                  ).map((h) => (
                    <button
                      key={h.id}
                      type="button"
                      onClick={() => setHeaderConfig((prev) => ({ ...prev, style: h.id }))}
                      className={cn(
                        "py-2.5 px-3 rounded-xl border text-xs font-bold cursor-pointer",
                        headerConfig.style === h.id
                          ? "border-brand bg-brand-soft text-brand-text"
                          : "border-slate-200 text-slate-600 hover:bg-slate-50"
                      )}
                    >
                      {h.label}
                    </button>
                  ))}
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold">Primary Header CTA Label</Label>
                    <Input
                      value={headerConfig.ctaLabel}
                      onChange={(e) => setHeaderConfig((prev) => ({ ...prev, ctaLabel: e.target.value }))}
                      placeholder="Explore Courses"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold">Primary Header CTA Link</Label>
                    <Input
                      value={headerConfig.ctaHref}
                      onChange={(e) => setHeaderConfig((prev) => ({ ...prev, ctaHref: e.target.value }))}
                      placeholder="/courses"
                      className="font-mono text-xs"
                    />
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-3">
                  <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(headerConfig.showAnnouncement)}
                      onChange={(e) =>
                        setHeaderConfig((prev) => ({ ...prev, showAnnouncement: e.target.checked }))
                      }
                    />
                    Show Top Announcement Bar
                  </label>
                  {headerConfig.showAnnouncement && (
                    <Input
                      value={headerConfig.announcementText || ""}
                      onChange={(e) =>
                        setHeaderConfig((prev) => ({ ...prev, announcementText: e.target.value }))
                      }
                      placeholder="e.g. Admissions open for 2026 cohorts!"
                      className="bg-white"
                    />
                  )}
                </div>

                {/* Ordered Nav Links */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs font-bold text-slate-700">Menu Links</Label>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        const newLink: SiteNavLink = {
                          id: `nav-${Date.now()}`,
                          label: "New Link",
                          href: "/courses",
                        };
                        setHeaderConfig((prev) => ({ ...prev, links: [...prev.links, newLink] }));
                      }}
                      className="h-8 rounded-lg text-xs font-bold"
                    >
                      <Plus className="h-3.5 w-3.5 mr-1" /> Add Link
                    </Button>
                  </div>

                  <div className="space-y-2">
                    {headerConfig.links.map((link, idx) => (
                      <div
                        key={link.id || idx}
                        className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200/80"
                      >
                        <Input
                          value={link.label}
                          onChange={(e) => {
                            const next = [...headerConfig.links];
                            next[idx] = { ...next[idx], label: e.target.value };
                            setHeaderConfig((prev) => ({ ...prev, links: next }));
                          }}
                          placeholder="Label"
                          className="h-9 bg-white text-xs font-semibold flex-1"
                        />
                        <Input
                          value={link.href}
                          onChange={(e) => {
                            const next = [...headerConfig.links];
                            next[idx] = { ...next[idx], href: e.target.value };
                            setHeaderConfig((prev) => ({ ...prev, links: next }));
                          }}
                          placeholder="/about"
                          className="h-9 bg-white font-mono text-xs flex-1"
                        />
                        <button
                          type="button"
                          onClick={() => moveNavLink(idx, -1)}
                          disabled={idx === 0}
                          className="h-8 w-8 rounded-lg border border-slate-200 bg-white flex items-center justify-center text-slate-500 disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveNavLink(idx, 1)}
                          disabled={idx === headerConfig.links.length - 1}
                          className="h-8 w-8 rounded-lg border border-slate-200 bg-white flex items-center justify-center text-slate-500 disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setHeaderConfig((prev) => ({
                              ...prev,
                              links: prev.links.filter((_, i) => i !== idx),
                            }))
                          }
                          className="h-8 w-8 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Contact Info & Footer */}
              <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-6 space-y-5">
                <div>
                  <h2 className="text-base font-extrabold text-ink">Contact Information &amp; Footer</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Displayed on your Contact Us page and site footer.
                  </p>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold">Public Email</Label>
                    <Input
                      type="email"
                      value={contactInfo.email}
                      onChange={(e) => setContactInfo((prev) => ({ ...prev, email: e.target.value }))}
                      placeholder="admissions@academy.com"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold">Phone Number</Label>
                    <Input
                      value={contactInfo.phone}
                      onChange={(e) => setContactInfo((prev) => ({ ...prev, phone: e.target.value }))}
                      placeholder="+260 97 ..."
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold">WhatsApp Number</Label>
                    <Input
                      value={contactInfo.whatsapp}
                      onChange={(e) => setContactInfo((prev) => ({ ...prev, whatsapp: e.target.value }))}
                      placeholder="+260 97 ..."
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold">Office Hours</Label>
                    <Input
                      value={contactInfo.hours}
                      onChange={(e) => setContactInfo((prev) => ({ ...prev, hours: e.target.value }))}
                      placeholder="Mon – Fri, 8:00 AM – 5:00 PM"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-bold">Campus / Address</Label>
                  <Input
                    value={contactInfo.address}
                    onChange={(e) => setContactInfo((prev) => ({ ...prev, address: e.target.value }))}
                    placeholder="Lusaka, Zambia • Online Worldwide"
                  />
                </div>

                <div className="pt-3 border-t border-slate-100 space-y-4">
                  <div className="space-y-2">
                    <Label className="text-xs font-bold">Footer Style</Label>
                    <div className="grid grid-cols-3 gap-2">
                      {(["columns", "minimal", "dark"] as FooterStyle[]).map((style) => (
                        <button
                          key={style}
                          type="button"
                          onClick={() => setFooterConfig((prev) => ({ ...prev, style }))}
                          className={cn(
                            "py-2.5 rounded-xl border text-xs font-bold capitalize cursor-pointer",
                            footerConfig.style === style
                              ? "border-brand bg-brand-soft text-brand-text"
                              : "border-slate-200 text-slate-600 hover:bg-slate-50"
                          )}
                        >
                          {style}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label className="text-xs font-bold">Footer Tagline</Label>
                      <Input
                        value={footerConfig.tagline}
                        onChange={(e) => setFooterConfig((prev) => ({ ...prev, tagline: e.target.value }))}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs font-bold">Copyright Line</Label>
                      <Input
                        value={footerConfig.copyright}
                        onChange={(e) => setFooterConfig((prev) => ({ ...prev, copyright: e.target.value }))}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ================================================================
              SECTION 4: CONTACT INQUIRIES INBOX
              ================================================================ */}
          {section === "inquiries" && (
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-extrabold text-ink">Contact Page Inquiries</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Messages submitted by prospective students via <code className="font-mono">/academy/{tenantSlug}/contact</code>.
                  </p>
                </div>
                <span className="text-xs font-bold text-slate-500">{inquiries.length} total</span>
              </div>

              {inquiries.length === 0 ? (
                <div className="p-10 rounded-2xl border border-dashed border-slate-200 text-center space-y-2">
                  <Inbox className="h-8 w-8 text-slate-300 mx-auto" />
                  <p className="text-sm font-bold text-ink">No inquiries yet</p>
                  <p className="text-xs text-slate-500">
                    When visitors submit your Contact Us form, their messages will appear right here.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {inquiries.map((inq) => (
                    <div
                      key={inq.id}
                      className="p-4 rounded-2xl border border-slate-200/80 bg-slate-50/50 space-y-3"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-sm text-ink">{inq.name}</span>
                            <span
                              className={cn(
                                "px-2 py-0.5 rounded text-[10px] font-bold uppercase",
                                inq.status === "new"
                                  ? "bg-blue-100 text-blue-700"
                                  : inq.status === "replied"
                                  ? "bg-emerald-100 text-emerald-700"
                                  : "bg-slate-200 text-slate-600"
                              )}
                            >
                              {inq.status}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 mt-1">
                            <a href={`mailto:${inq.email}`} className="inline-flex items-center gap-1 hover:underline">
                              <Mail className="h-3 w-3" /> {inq.email}
                            </a>
                            {inq.phone && (
                              <span className="inline-flex items-center gap-1">
                                <Phone className="h-3 w-3" /> {inq.phone}
                              </span>
                            )}
                            <span className="inline-flex items-center gap-1">
                              <Clock className="h-3 w-3" /> {new Date(inq.created_at).toLocaleDateString()}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5">
                          {(["read", "replied", "archived"] as const).map((st) => (
                            <button
                              key={st}
                              type="button"
                              onClick={() => handleUpdateInquiryStatus(inq.id, st)}
                              className={cn(
                                "px-2.5 py-1 rounded-lg text-[11px] font-bold capitalize border cursor-pointer",
                                inq.status === st
                                  ? "bg-ink text-white border-ink"
                                  : "bg-white text-slate-600 border-slate-200 hover:bg-slate-100"
                              )}
                            >
                              {st}
                            </button>
                          ))}
                        </div>
                      </div>

                      {inq.subject && <p className="text-xs font-bold text-slate-700">Subject: {inq.subject}</p>}
                      <p className="text-sm text-slate-700 whitespace-pre-line bg-white p-3.5 rounded-xl border border-slate-200/70">
                        {inq.message}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ================================================================
              SECTION 5: LEGACY CLASSIC HOMEPAGE (PRESERVED)
              ================================================================ */}
          {section === "legacy" && (
            <div className="space-y-4">
              <div className="bg-slate-900 text-white rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-300">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Legacy Editor (Preserved)
                  </div>
                  <p className="text-xs text-slate-300 max-w-xl">
                    This edits the original single-page homepage. Ready for a multi-page website with drag-and-drop editing? Switch to the new Site Builder under <strong>Website &amp; Pages</strong>.
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => setSection("pages")}
                  className="rounded-xl bg-white text-slate-950 hover:bg-slate-100 text-xs font-bold shrink-0"
                >
                  Explore Site Builder
                </Button>
              </div>

              <LegacySettingsForm
                initialData={{
                  logo_url: logoUrl,
                  primary_color: theme.primaryColor,
                  home_template: legacyTemplate,
                  home_content: legacyContent,
                }}
                tenantSlug={tenantSlug}
                academyName={academyName}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
