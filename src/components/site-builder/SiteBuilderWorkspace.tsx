"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Puck, type Data } from "@puckeditor/core";
import "@puckeditor/core/puck.css";
import {
  ArrowLeft,
  Check,
  ExternalLink,
  Eye,
  FilePlus2,
  Globe,
  LayoutTemplate,
  Loader2,
  Monitor,
  Pencil,
  Save,
  Smartphone,
  Sparkles,
  Tablet,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { SiteLiveProvider, tenantPuckConfig } from "@/lib/site-builder/puck-config";
import { SITE_TEMPLATES } from "@/lib/site-builder/templates";
import {
  sanitizePageSlug,
  type PuckPageData,
  type SiteLiveContext,
  type TenantPageRecord,
  type TenantSiteRecord,
} from "@/lib/site-builder/types";
import {
  applySiteTemplate,
  createTenantPage,
  publishTenantPage,
  saveTenantPageDraft,
  toggleTenantSiteEngine,
} from "@/actions/site-builder";
import { TenantSiteShell } from "@/components/site-builder/TenantSiteShell";
import { PuckPageRenderer } from "@/components/site-builder/PuckPageRenderer";

interface SiteBuilderWorkspaceProps {
  tenantSlug: string;
  academyName: string;
  site: TenantSiteRecord;
  pages: TenantPageRecord[];
  activePage: TenantPageRecord;
  liveContext: SiteLiveContext;
}

export function SiteBuilderWorkspace({
  tenantSlug,
  academyName,
  site,
  pages,
  activePage,
  liveContext,
}: SiteBuilderWorkspaceProps) {
  const router = useRouter();
  const [currentData, setCurrentData] = useState<Data>(activePage.draft_data as Data);
  const [hasUnsaved, setHasUnsaved] = useState(false);
  const [engine, setEngine] = useState(site.site_engine);
  const [isPreviewMode, setIsPreviewMode] = useState(false);
  const [previewDevice, setPreviewDevice] = useState<"desktop" | "tablet" | "mobile">("desktop");
  const [saving, startSaving] = useTransition();
  const [openingTabPreview, setOpeningTabPreview] = useState(false);
  const [publishing, startPublishing] = useTransition();
  const [switchingEngine, startSwitchingEngine] = useTransition();

  // Keep local editor state synced whenever user switches pages
  useEffect(() => {
    setCurrentData(activePage.draft_data as Data);
    setHasUnsaved(false);
    setIsPreviewMode(false);
  }, [activePage.id, activePage.draft_data]);

  // Modals
  const [showNewPageModal, setShowNewPageModal] = useState(false);
  const [newPageTitle, setNewPageTitle] = useState("");
  const [newPageSlug, setNewPageSlug] = useState("");
  const [creatingPage, startCreatingPage] = useTransition();

  const [showTemplatesModal, setShowTemplatesModal] = useState(false);
  const [applyingTemplateId, setApplyingTemplateId] = useState<string | null>(null);

  const previewHref =
    activePage.slug === "home"
      ? `/academy/${tenantSlug}?preview=1`
      : `/academy/${tenantSlug}/${activePage.slug}?preview=1`;

  const handleSaveDraft = () => {
    startSaving(async () => {
      try {
        await saveTenantPageDraft({
          tenantSlug,
          pageSlug: activePage.slug,
          data: currentData as unknown as PuckPageData,
        });
        setHasUnsaved(false);
        toast.success(`Saved draft for "${activePage.title}"`);
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Failed to save draft");
      }
    });
  };

  /**
   * Saves any unsaved edits to draft_data BEFORE opening ?preview=1 in a new tab
   * so external preview ALWAYS reflects the latest unsaved canvas state.
   */
  const handleOpenPreviewTab = async () => {
    setOpeningTabPreview(true);
    try {
      if (hasUnsaved) {
        await saveTenantPageDraft({
          tenantSlug,
          pageSlug: activePage.slug,
          data: currentData as unknown as PuckPageData,
        });
        setHasUnsaved(false);
      }
      window.open(previewHref, "_blank", "noopener,noreferrer");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save draft before preview");
    } finally {
      setOpeningTabPreview(false);
    }
  };

  const handlePublish = (dataToPublish?: Data) => {
    const payload = (dataToPublish || currentData) as unknown as PuckPageData;
    startPublishing(async () => {
      try {
        await publishTenantPage({
          tenantSlug,
          pageSlug: activePage.slug,
          data: payload,
        });
        setHasUnsaved(false);
        toast.success(`Published "${activePage.title}"!`);
        router.refresh();
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Failed to publish page");
      }
    });
  };

  const handleActivateBuilder = () => {
    startSwitchingEngine(async () => {
      try {
        await toggleTenantSiteEngine(tenantSlug, "builder");
        setEngine("builder");
        toast.success("Your multi-page Site Builder website is now LIVE!");
        router.refresh();
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Failed to switch site engine");
      }
    });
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
        toast.success(`Created "${res.page.title}" page!`);
        setShowNewPageModal(false);
        setNewPageTitle("");
        setNewPageSlug("");
        router.push(`/academy/${tenantSlug}/admin/site-builder/${res.page.slug}`);
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Could not create page");
      }
    });
  };

  const handleApplyTemplate = async (templateId: string) => {
    setApplyingTemplateId(templateId);
    try {
      await applySiteTemplate({
        tenantSlug,
        templateId,
        keepBrandColor: false,
        activateBuilder: false,
      });
      toast.success("Template applied across Home, Courses, About, and Contact!");
      setShowTemplatesModal(false);
      router.refresh();
      window.location.reload();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to apply template");
    } finally {
      setApplyingTemplateId(null);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-100">
      {/* Studio Top Bar — wraps cleanly on narrow mobile/tablet screens */}
      <div className="min-h-14 py-2 bg-[#09152B] text-white border-b border-white/10 px-3 sm:px-5 flex flex-wrap items-center justify-between gap-2 sm:gap-3 sticky top-16 z-40">
        <div className="flex items-center gap-2.5 min-w-0">
          <Link
            href={`/academy/${tenantSlug}/admin/settings/site`}
            className="h-9 px-3 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-bold inline-flex items-center gap-1.5 transition-colors shrink-0"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Settings</span>
          </Link>

          <div className="h-5 w-px bg-white/15 hidden sm:block" />

          {/* Page Switcher */}
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 hidden md:inline">
              Page:
            </span>
            <select
              aria-label="Select page to edit"
              value={activePage.slug}
              onChange={(e) => {
                const nextSlug = e.target.value;
                if (nextSlug === "__new__") {
                  setShowNewPageModal(true);
                  return;
                }
                router.push(`/academy/${tenantSlug}/admin/site-builder/${nextSlug}`);
              }}
              className="h-9 px-3 rounded-lg bg-white/10 border border-white/15 text-xs font-bold text-white outline-none cursor-pointer max-w-[160px] sm:max-w-[210px]"
            >
              {pages.map((p) => (
                <option key={p.id} value={p.slug} className="bg-slate-900 text-white">
                  {p.title} ({p.slug === "home" ? "/" : `/${p.slug}`}) • {p.status}
                </option>
              ))}
              <option value="__new__" className="bg-slate-900 text-sky-300">
                + Create New Page...
              </option>
            </select>

            <button
              type="button"
              onClick={() => setShowNewPageModal(true)}
              title="Add new page"
              className="h-9 w-9 rounded-lg bg-white/10 hover:bg-white/15 flex items-center justify-center transition-colors cursor-pointer shrink-0"
            >
              <FilePlus2 className="h-4 w-4" />
            </button>
          </div>

          {hasUnsaved && (
            <span className="hidden xl:inline-block text-[11px] font-semibold text-amber-300">
              Unsaved changes
            </span>
          )}
        </div>

        {/* Center / Right Controls */}
        <div className="flex items-center gap-2 shrink-0">
          {isPreviewMode && (
            <div className="hidden md:flex items-center gap-1 bg-white/10 p-1 rounded-lg mr-1">
              {(
                [
                  { id: "desktop", icon: Monitor, label: "Desktop" },
                  { id: "tablet", icon: Tablet, label: "Tablet" },
                  { id: "mobile", icon: Smartphone, label: "Mobile" },
                ] as const
              ).map((d) => {
                const Icon = d.icon;
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => setPreviewDevice(d.id)}
                    title={d.label}
                    className={cn(
                      "h-7 w-7 rounded flex items-center justify-center cursor-pointer transition-colors",
                      previewDevice === d.id
                        ? "bg-white text-slate-950"
                        : "text-slate-300 hover:text-white"
                    )}
                  >
                    <Icon className="h-3.5 w-3.5" />
                  </button>
                );
              })}
            </div>
          )}

          {engine === "legacy" && (
            <button
              type="button"
              onClick={handleActivateBuilder}
              disabled={switchingEngine}
              className="hidden 2xl:inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-amber-500/20 border border-amber-400/40 text-amber-200 hover:bg-amber-500/30 text-[11px] font-bold transition-colors cursor-pointer"
              title="Your public academy is still showing the legacy homepage. Click to go live with this Site Builder."
            >
              {switchingEngine ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Globe className="h-3.5 w-3.5" />
              )}
              <span>Go Live</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowTemplatesModal(true)}
            className="h-9 px-3 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <LayoutTemplate className="h-3.5 w-3.5" />
            <span className="hidden lg:inline">Templates</span>
          </button>

          {/* Instant In-Editor Live Preview (includes ALL unsaved changes immediately) */}
          <button
            type="button"
            onClick={() => setIsPreviewMode((prev) => !prev)}
            className={cn(
              "h-9 px-3 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer",
              isPreviewMode
                ? "bg-emerald-500 text-slate-950 hover:bg-emerald-400"
                : "bg-white/10 hover:bg-white/15 text-white"
            )}
          >
            {isPreviewMode ? (
              <>
                <Pencil className="h-3.5 w-3.5" />
                <span>Back to Edit</span>
              </>
            ) : (
              <>
                <Eye className="h-3.5 w-3.5" />
                <span>Preview</span>
              </>
            )}
          </button>

          {/* Save Draft & Open Preview in New Tab */}
          <button
            type="button"
            onClick={handleOpenPreviewTab}
            disabled={openingTabPreview}
            className="h-9 w-9 rounded-lg bg-white/10 hover:bg-white/15 text-white inline-flex items-center justify-center transition-colors cursor-pointer"
            title="Save draft & open full preview in new tab"
          >
            {openingTabPreview ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <ExternalLink className="h-3.5 w-3.5" />
            )}
          </button>

          <button
            type="button"
            onClick={handleSaveDraft}
            disabled={saving}
            className={cn(
              "h-9 px-3.5 rounded-lg border text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer",
              hasUnsaved
                ? "border-sky-400/60 bg-sky-500/20 text-sky-100 hover:bg-sky-500/30"
                : "border-white/15 bg-white/5 text-slate-200 hover:bg-white/10"
            )}
          >
            {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
            <span className="hidden sm:inline">Save Draft</span>
          </button>

          <button
            type="button"
            onClick={() => handlePublish()}
            disabled={publishing}
            className="h-9 px-4 rounded-lg bg-[#075BEB] hover:bg-[#0549C8] text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
          >
            {publishing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
            <span>Publish</span>
          </button>
        </div>
      </div>

      {/* Editor Canvas OR Live Unsaved Preview */}
      {isPreviewMode ? (
        <div className="flex-1 bg-slate-200/80 py-6 px-3 sm:px-6 overflow-auto">
          <div
            className={cn(
              "mx-auto bg-white shadow-2xl border border-slate-300 overflow-hidden transition-all duration-300",
              previewDevice === "mobile"
                ? "max-w-[390px] rounded-2xl"
                : previewDevice === "tablet"
                ? "max-w-[820px] rounded-2xl"
                : "max-w-full rounded-xl"
            )}
          >
            <TenantSiteShell
              tenant={liveContext.tenant}
              site={site}
              userId={null}
              role={null}
              isMember={false}
            >
              <PuckPageRenderer
                data={currentData as unknown as PuckPageData}
                liveContext={{ ...liveContext, isEditorPreview: true }}
              />
            </TenantSiteShell>
          </div>
        </div>
      ) : (
        <div className="flex-1 puck-studio-host">
          <SiteLiveProvider value={{ ...liveContext, isEditorPreview: true }}>
            <Puck
              key={activePage.id}
              config={tenantPuckConfig}
              data={currentData}
              iframe={{ enabled: false }}
              onChange={(nextData) => {
                setCurrentData(nextData);
                setHasUnsaved(true);
              }}
              onPublish={(publishedData) => handlePublish(publishedData)}
              overrides={{
                header: () => <></>,
              }}
            />
          </SiteLiveProvider>
        </div>
      )}

      {/* Create New Page Modal */}
      {showNewPageModal && (
        <div
          className="fixed inset-0 z-[300] bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowNewPageModal(false)}
        >
          <div
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-md w-full p-6 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-extrabold text-slate-900">Create New Page</h2>
                <p className="text-xs text-slate-500">Add a custom page to {academyName}</p>
              </div>
              <button
                type="button"
                onClick={() => setShowNewPageModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreatePage} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">Page Title</label>
                <input
                  type="text"
                  required
                  value={newPageTitle}
                  onChange={(e) => {
                    setNewPageTitle(e.target.value);
                    setNewPageSlug(sanitizePageSlug(e.target.value));
                  }}
                  placeholder="e.g. Admissions, Events, Syllabus"
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-slate-400"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">URL Slug</label>
                <div className="flex items-center rounded-xl border border-slate-200 overflow-hidden bg-slate-50">
                  <span className="px-3 text-xs font-mono text-slate-400 shrink-0">
                    /academy/{tenantSlug}/
                  </span>
                  <input
                    type="text"
                    required
                    value={newPageSlug}
                    onChange={(e) => setNewPageSlug(sanitizePageSlug(e.target.value))}
                    placeholder="admissions"
                    className="flex-1 h-11 px-2 bg-white text-sm font-mono outline-none"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNewPageModal(false)}
                  className="h-10 px-4 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creatingPage}
                  className="h-10 px-5 rounded-xl bg-[#075BEB] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {creatingPage && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Create &amp; Edit
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Starter Site Templates Modal */}
      {showTemplatesModal && (
        <div
          className="fixed inset-0 z-[300] bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowTemplatesModal(false)}
        >
          <div
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-4xl w-full max-h-[85vh] overflow-hidden flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-6 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-extrabold text-slate-900">
                  Multi-Page Site Templates (8 Designs)
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Each template scaffolds a distinct Home, Courses, About, and Contact site with its own layout and typography.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowTemplatesModal(false)}
                className="p-2 rounded-xl text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto grid sm:grid-cols-2 gap-4">
              {SITE_TEMPLATES.map((tpl) => {
                const isCurrent = site.template_id === tpl.id;
                const isLoading = applyingTemplateId === tpl.id;
                return (
                  <div
                    key={tpl.id}
                    className={cn(
                      "rounded-2xl border p-5 flex flex-col justify-between space-y-4 transition-all",
                      isCurrent ? "border-[#075BEB] bg-blue-50/30" : "border-slate-200 hover:border-slate-300"
                    )}
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                          {tpl.category}
                        </span>
                        <div className="flex items-center gap-1.5">
                          {tpl.previewColors.map((hex, idx) => (
                            <span
                              key={idx}
                              className="h-3.5 w-3.5 rounded-sm border border-slate-300"
                              style={{ backgroundColor: hex }}
                            />
                          ))}
                        </div>
                      </div>
                      <div>
                        <h3 className="font-extrabold text-slate-900 text-base flex items-center gap-2">
                          {tpl.name}
                          {isCurrent && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#075BEB]">
                              <Check className="h-3 w-3" /> Active
                            </span>
                          )}
                        </h3>
                        <p className="text-xs text-slate-600 mt-1 leading-relaxed">{tpl.description}</p>
                      </div>
                      <div className="text-[11px] font-mono text-slate-500 bg-slate-50 px-3 py-2 rounded-lg border border-slate-100">
                        {tpl.layoutSummary}
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={Boolean(applyingTemplateId)}
                      onClick={() => handleApplyTemplate(tpl.id)}
                      className="w-full h-10 rounded-xl bg-slate-900 hover:bg-[#075BEB] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {isLoading ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin" /> Applying 4 Pages...
                        </>
                      ) : (
                        "Apply Starter Site"
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
