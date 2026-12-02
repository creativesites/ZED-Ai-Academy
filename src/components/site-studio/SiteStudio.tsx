"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  ArrowUpRight,
  Check,
  ChevronDown,
  CloudUpload,
  History,
  LayoutTemplate,
  Loader2,
  Monitor,
  Palette,
  Plus,
  Redo2,
  Rocket,
  SlidersHorizontal,
  Smartphone,
  Tablet,
  Undo2,
  X,
} from "lucide-react";
import {
  buildStarterDraft,
  createSharePreviewLink,
  deleteSitePage,
  listPageVersions,
  publishPage,
  restorePageVersion,
  savePageDraft,
  setPageInNav,
} from "@/actions/site";
import { BLOCKS, createBlock, newBlockId, type AnyBlock, type BlockType, type PageData } from "@/lib/site/blocks";
import { STANDARD_PAGES, type PageSeo } from "@/lib/site/pages";
import type { SiteContext } from "@/lib/site/live";
import type { StarterId } from "@/lib/site/starters";
import { SiteRenderer } from "@/components/site/SiteRenderer";
import { ScaledPreview } from "@/components/tenant/settings/ScaledPreview";
import { BRAND } from "@/lib/brand";
import { cn } from "@/lib/utils";
import { BottomSheet } from "./BottomSheet";
import { AddSectionPanel, BlockEditor, PageSettingsPanel, SectionList, StarterPanel, VersionsPanel } from "./panels";

export type StudioPage = {
  slug: string;
  title: string;
  exists: boolean;
  showInNav: boolean;
  draft: PageData;
  published: PageData | null;
  seo: PageSeo;
};

type Doc = StudioPage & { saved: string; publishedJson: string | null };
type Panel =
  | { kind: "sections" }
  | { kind: "edit" }
  | { kind: "add"; at: number }
  | { kind: "settings" }
  | { kind: "versions" }
  | { kind: "starter" };
type Device = "phone" | "tablet" | "desktop";

const DEVICES: { id: Device; label: string; width: number; icon: typeof Monitor }[] = [
  { id: "phone", label: "Phone", width: 390, icon: Smartphone },
  { id: "tablet", label: "Tablet", width: 834, icon: Tablet },
  { id: "desktop", label: "Desktop", width: 1280, icon: Monitor },
];

const snapshot = (d: { draft: PageData; seo: PageSeo }) => JSON.stringify({ d: d.draft, s: d.seo });

function useIsDesktop() {
  const [desktop, setDesktop] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const on = () => setDesktop(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return desktop;
}

export function SiteStudio({
  tenantSlug,
  academyName,
  initialPages,
  initialSlug,
  ctx,
  hasV1,
}: {
  tenantSlug: string;
  academyName: string;
  initialPages: StudioPage[];
  initialSlug: string;
  ctx: SiteContext;
  hasV1: boolean;
}) {
  const isDesktop = useIsDesktop();
  const [docs, setDocs] = useState<Record<string, Doc>>(() =>
    Object.fromEntries(
      initialPages.map((p) => [
        p.slug,
        {
          ...p,
          // A homepage that was never saved starts "clean": opening the editor writes nothing.
          saved: snapshot(p),
          publishedJson: p.published ? JSON.stringify(p.published) : null,
        },
      ]),
    ),
  );
  const [slug, setSlug] = useState(initialPages.some((p) => p.slug === initialSlug && p.exists) ? initialSlug : "");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [panel, setPanel] = useState<Panel>({ kind: "sections" });
  const [device, setDevice] = useState<Device>("desktop");
  const [mobileView, setMobileView] = useState<"edit" | "preview">("edit");
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [pagesOpen, setPagesOpen] = useState(false);
  const [starterBusy, setStarterBusy] = useState<string | null>(null);
  const [history, setHistory] = useState<{ past: PageData[]; future: PageData[] }>({ past: [], future: [] });
  const canvas = useRef<HTMLDivElement>(null);

  const doc = docs[slug]!;
  const blocks = doc.draft.content;
  const selected = blocks.find((b) => b.props.id === selectedId) ?? null;
  const dirty = snapshot(doc) !== doc.saved;
  const live = doc.publishedJson !== null && doc.publishedJson === JSON.stringify(doc.draft);

  // ---------- mutations (all go through here so undo works) --------------------------------
  // Typing in one field within a short pause counts as one undo step.
  const lastEdit = useRef<{ key: string; at: number }>({ key: "", at: 0 });
  const commit = useCallback(
    (next: PageData, opts: { record?: boolean; coalesceKey?: string } = {}) => {
      const now = Date.now();
      const same = opts.coalesceKey && lastEdit.current.key === opts.coalesceKey && now - lastEdit.current.at < 1000;
      lastEdit.current = { key: opts.coalesceKey ?? "", at: now };
      if (opts.record !== false && !same) {
        const prev = docs[slug]!.draft;
        setHistory((h) => ({ past: [...h.past.slice(-49), prev], future: [] }));
      }
      setDocs((all) => ({ ...all, [slug]: { ...all[slug]!, draft: next } }));
    },
    [docs, slug],
  );
  const setBlocks = (content: AnyBlock[], coalesceKey?: string) => commit({ ...doc.draft, content }, { coalesceKey });
  const patchBlock = (id: string, patch: Record<string, unknown>) =>
    setBlocks(
      blocks.map((b) => (b.props.id === id ? ({ ...b, props: { ...b.props, ...patch } } as AnyBlock) : b)),
      `${id}:${Object.keys(patch).join(",")}`,
    );
  const setSeo = (seo: PageSeo) => setDocs((all) => ({ ...all, [slug]: { ...all[slug]!, seo } }));

  const undo = useCallback(() => {
    const prev = history.past.at(-1);
    if (!prev) return;
    const current = docs[slug]!.draft;
    setHistory((h) => ({ past: h.past.slice(0, -1), future: [...h.future, current] }));
    setDocs((all) => ({ ...all, [slug]: { ...all[slug]!, draft: prev } }));
  }, [docs, slug, history]);
  const redo = useCallback(() => {
    const next = history.future.at(-1);
    if (!next) return;
    const current = docs[slug]!.draft;
    setHistory((h) => ({ past: [...h.past, current], future: h.future.slice(0, -1) }));
    setDocs((all) => ({ ...all, [slug]: { ...all[slug]!, draft: next } }));
  }, [docs, slug, history]);

  // ---------- autosave ----------------------------------------------------------------------
  const saveNow = useCallback(async () => {
    const d = docs[slug]!;
    const snap = snapshot(d);
    if (snap === d.saved) return true;
    setSaving(true);
    const res = await savePageDraft(tenantSlug, slug, d.draft, d.seo);
    setSaving(false);
    if (!res.ok) {
      toast.error(res.error);
      return false;
    }
    setDocs((all) => ({ ...all, [slug]: { ...all[slug]!, saved: snap, exists: true } }));
    return true;
  }, [docs, slug, tenantSlug]);

  useEffect(() => {
    if (!dirty) return;
    const t = setTimeout(saveNow, 1200);
    return () => clearTimeout(t);
  }, [dirty, saveNow, doc.draft, doc.seo]);

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (Object.values(docs).some((d) => snapshot(d) !== d.saved)) e.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [docs]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      const typing = el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z" && !typing) {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        void saveNow();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [undo, redo, saveNow]);

  // ---------- selection ---------------------------------------------------------------------
  const select = useCallback((id: string) => {
    setSelectedId(id);
    setPanel({ kind: "edit" });
    requestAnimationFrame(() => {
      canvas.current?.querySelector(`[data-block-id="${CSS.escape(id)}"]`)?.scrollIntoView({ block: "center", behavior: "smooth" });
    });
  }, []);
  const closePanel = () => {
    setPanel({ kind: "sections" });
    setSelectedId(null);
  };

  function addBlock(type: BlockType, at: number) {
    const block = createBlock(type) as AnyBlock;
    const next = [...blocks];
    next.splice(at, 0, block);
    setBlocks(next);
    toast.success(`${BLOCKS[type].label} added`);
    select(block.props.id);
  }

  // ---------- AI ----------------------------------------------------------------------------
  const onAI = useCallback(
    async (key: string, current: string, label: string) => {
      try {
        const res = await fetch("/api/ai/branding-assistant", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "enhance_copy",
            field: `${selected ? BLOCKS[selected.type].label : "Section"}: ${label}`,
            currentText: current || "(empty)",
            academyName,
            niche: ctx.brand.tagline || ctx.courses.slice(0, 3).map((c) => c.title).join(", "),
            instruction: current
              ? "Improve this text: clearer, warmer and more specific. Keep the same length or shorter. Do not invent facts, numbers, awards or testimonials."
              : "Write this text from scratch for this academy. Keep it short and plain. Do not invent facts, numbers, awards or testimonials.",
          }),
        });
        const json = (await res.json()) as { enhancedText?: string; error?: string };
        if (!res.ok || !json.enhancedText) throw new Error(json.error || "AI is unavailable right now.");
        toast.success("Suggestion added. Undo with Ctrl+Z if you prefer the old text.");
        return json.enhancedText.trim();
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "AI is unavailable right now.");
        return null;
      }
    },
    [academyName, ctx.brand.tagline, ctx.courses, selected],
  );

  // ---------- publish -----------------------------------------------------------------------
  async function publish() {
    setPublishing(true);
    const res = await publishPage(tenantSlug, slug, doc.draft, doc.seo);
    setPublishing(false);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    setDocs((all) => ({
      ...all,
      [slug]: { ...all[slug]!, exists: true, saved: snapshot(all[slug]!), published: all[slug]!.draft, publishedJson: JSON.stringify(all[slug]!.draft) },
    }));
    toast.success(`${doc.title} is live`, {
      action: { label: "View", onClick: () => window.open(pageUrl(slug), "_blank", "noopener") },
    });
  }

  const pageUrl = (s: string) => `/academy/${tenantSlug}${s ? `/${s}` : ""}`;

  // ---------- pages -------------------------------------------------------------------------
  async function openPage(s: string) {
    setPagesOpen(false);
    if (s === slug) return;
    await saveNow();
    setHistory({ past: [], future: [] });
    setSelectedId(null);
    setPanel({ kind: "sections" });
    if (!docs[s]?.exists) {
      const res = await buildStarterDraft(tenantSlug, s, "solo");
      if (!res.ok) return toast.error(res.error);
      const std = STANDARD_PAGES.find((p) => p.slug === s)!;
      const draft = res.page;
      const seo = { title: "", description: "", image: "" };
      // saved = "" makes autosave create the page row straight away.
      setDocs((all) => ({ ...all, [s]: { slug: s, title: std.title, exists: false, showInNav: true, draft, published: null, seo, saved: "", publishedJson: null } }));
      toast.success(`${std.title} page added. Publish it when you're happy.`);
    }
    setSlug(s);
  }

  async function applyStarter(id: StarterId | "v1") {
    setStarterBusy(id);
    const res = await buildStarterDraft(tenantSlug, slug, id);
    setStarterBusy(null);
    if (!res.ok) return toast.error(res.error);
    commit({ ...res.page, content: res.page.content.map((b) => ({ ...b, props: { ...b.props, id: newBlockId() } }) as AnyBlock) });
    setPanel({ kind: "sections" });
    toast.success("Layout applied. Undo with Ctrl+Z, or restore from History.");
  }

  const loadVersions = useCallback(async () => {
    const r = await listPageVersions(tenantSlug, slug);
    if (!r.ok) {
      toast.error(r.error);
      return null;
    }
    return r.versions;
  }, [tenantSlug, slug]);

  async function restore(id: string) {
    const r = await restorePageVersion(tenantSlug, id);
    if (!r.ok) return void toast.error(r.error);
    commit(r.page);
    setSeo(r.seo);
    setPanel({ kind: "sections" });
    toast.success("Version restored into the editor. Publish to make it live.");
  }

  // ---------- rendering ---------------------------------------------------------------------
  const deviceWidth = DEVICES.find((d) => d.id === device)!.width;
  const editorHooks = useMemo(() => ({ selectedId, onSelect: select }), [selectedId, select]);

  const status = saving ? (
    <span className="inline-flex items-center gap-1.5 text-slate-500">
      <Loader2 className="size-3.5 animate-spin" aria-hidden /> Saving
    </span>
  ) : dirty ? (
    <span className="text-slate-500">Unsaved</span>
  ) : live ? (
    <span className="inline-flex items-center gap-1.5 text-emerald-700">
      <span className="size-1.5 rounded-full bg-emerald-500" aria-hidden /> Live
    </span>
  ) : (
    <span className="inline-flex items-center gap-1.5 text-amber-700">
      <CloudUpload className="size-3.5" aria-hidden /> {doc.publishedJson ? "Draft saved" : "Not published"}
    </span>
  );

  const panelTitle: Record<Panel["kind"], string> = {
    sections: "Sections",
    edit: selected ? BLOCKS[selected.type].label : "Section",
    add: "Add a section",
    settings: "Page settings",
    versions: "History",
    starter: "Start from a layout",
  };

  const panelBody = (inSheet: boolean) => {
    switch (panel.kind) {
      case "edit":
        return selected ? (
          <BlockEditor
            block={selected}
            ctx={ctx}
            tenantSlug={tenantSlug}
            showBack={!inSheet}
            onChange={(patch) => patchBlock(selected.props.id, patch)}
            onBack={closePanel}
            onAI={onAI}
            onDuplicate={() => {
              const i = blocks.findIndex((b) => b.props.id === selected.props.id);
              const copy = { ...selected, props: { ...selected.props, id: newBlockId() } } as AnyBlock;
              const next = [...blocks];
              next.splice(i + 1, 0, copy);
              setBlocks(next);
              select(copy.props.id);
            }}
            onRemove={() => {
              setBlocks(blocks.filter((b) => b.props.id !== selected.props.id));
              closePanel();
              toast("Section removed", { action: { label: "Undo", onClick: undo } });
            }}
          />
        ) : null;
      case "add":
        return <AddSectionPanel onPick={(t) => addBlock(t, panel.at)} />;
      case "settings":
        return (
          <PageSettingsPanel
            seo={doc.seo}
            onChange={setSeo}
            pageTitle={doc.title}
            academyName={academyName}
            url={`${tenantSlug}.${BRAND.domain}${slug ? `/${slug}` : ""}`}
            showInNav={slug ? doc.showInNav : undefined}
            onToggleNav={
              slug
                ? async () => {
                    const next = !doc.showInNav;
                    setDocs((all) => ({ ...all, [slug]: { ...all[slug]!, showInNav: next } }));
                    const r = await setPageInNav(tenantSlug, slug, next);
                    if (!r.ok) toast.error(r.error);
                  }
                : undefined
            }
            canDelete={slug !== ""}
            onShare={async () => {
              const saved = await saveNow();
              if (!saved) return null;
              const r = await createSharePreviewLink(tenantSlug, slug);
              if (!r.ok) {
                toast.error(r.error);
                return null;
              }
              return `${window.location.origin}${r.path}`;
            }}
            onDelete={async () => {
              const r = await deleteSitePage(tenantSlug, slug);
              if (!r.ok) return void toast.error(r.error);
              const gone = slug;
              setSlug("");
              setDocs((all) => {
                const copy = { ...all };
                delete copy[gone];
                return copy;
              });
              setPanel({ kind: "sections" });
              toast.success("Page deleted");
            }}
          />
        );
      case "versions":
        return <VersionsPanel load={loadVersions} onRestore={restore} />;
      case "starter":
        return <StarterPanel onPick={applyStarter} hasV1={hasV1 && slug === ""} busy={starterBusy} />;
      default:
        return null;
    }
  };

  const sectionsView = (
    <div>
      <SectionList
        blocks={blocks}
        selectedId={selectedId}
        ctx={ctx}
        onSelect={select}
        onReorder={setBlocks}
        onToggle={(id) => {
          const b = blocks.find((x) => x.props.id === id);
          if (b) patchBlock(id, { hidden: !b.props.hidden });
        }}
        onAdd={(at) => setPanel({ kind: "add", at })}
      />
      <div className="mt-6 grid grid-cols-3 gap-2">
        {[
          { kind: "settings" as const, label: "Page & SEO", icon: SlidersHorizontal },
          { kind: "starter" as const, label: "Layouts", icon: LayoutTemplate },
          { kind: "versions" as const, label: "History", icon: History },
        ].map((x) => (
          <button
            key={x.kind}
            type="button"
            onClick={() => setPanel({ kind: x.kind })}
            className="flex min-h-[68px] flex-col items-center justify-center gap-1.5 rounded-2xl bg-white text-xs font-semibold text-slate-600 ring-1 ring-slate-200 transition hover:text-ink hover:ring-slate-300"
          >
            <x.icon className="size-[18px]" aria-hidden />
            {x.label}
          </button>
        ))}
      </div>
      <Link
        href={`/academy/${tenantSlug}/admin/settings/brand`}
        className="mt-2 flex items-center gap-3 rounded-2xl bg-white p-3.5 ring-1 ring-slate-200 transition hover:ring-slate-300"
      >
        <span className="grid size-10 place-items-center rounded-xl" style={{ background: ctx.academy.primaryColor }}>
          <Palette className="size-[18px] text-white" aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold text-ink">Colours, fonts and logo</span>
          <span className="block text-xs text-slate-500">Edit in Brand kit. Applies to every page.</span>
        </span>
        <ArrowUpRight className="size-4 text-slate-400" aria-hidden />
      </Link>
    </div>
  );

  const previewCanvas = (interactive: boolean) => (
    <SiteRenderer page={doc.draft} ctx={ctx} currentSlug={slug} editor={interactive ? editorHooks : undefined} />
  );

  const pagesMenu = (
    <div className="relative">
      <button
        type="button"
        onClick={() => setPagesOpen((o) => !o)}
        aria-expanded={pagesOpen}
        aria-haspopup="menu"
        className="inline-flex h-10 items-center gap-2 rounded-xl px-3 text-[15px] font-semibold text-ink ring-1 ring-slate-200 hover:bg-slate-50"
      >
        <span className="max-w-[9rem] truncate">{doc.title}</span>
        <ChevronDown className="size-4 text-slate-400" aria-hidden />
      </button>
      {pagesOpen ? (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setPagesOpen(false)} aria-hidden />
          <div role="menu" className="absolute top-12 left-0 z-20 w-64 overflow-hidden rounded-2xl bg-white p-1.5 shadow-[0_20px_50px_-20px_rgb(9_21_43/0.4)] ring-1 ring-slate-200">
            {STANDARD_PAGES.map((p) => {
              const d = docs[p.slug];
              const exists = Boolean(d?.exists || d);
              return (
                <button
                  key={p.slug}
                  role="menuitem"
                  type="button"
                  onClick={() => openPage(p.slug)}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-slate-50"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-ink">{p.title}</span>
                    <span className="block text-xs text-slate-500">
                      {!exists ? "Not created" : d?.publishedJson ? "Published" : "Draft"}
                    </span>
                  </span>
                  {p.slug === slug ? <Check className="size-4 text-brand" aria-hidden /> : !exists ? <Plus className="size-4 text-slate-400" aria-hidden /> : null}
                </button>
              );
            })}
          </div>
        </>
      ) : null}
    </div>
  );

  const canUndo = history.past.length > 0;
  const canRedo = history.future.length > 0;

  return (
    <div className="fixed inset-0 z-[120] flex flex-col bg-surface">
      {/* Top bar */}
      <header className="flex h-16 shrink-0 items-center gap-2 border-b border-slate-200/80 bg-white/90 px-3 backdrop-blur-xl sm:px-4">
        <Link
          href={`/academy/${tenantSlug}/admin/settings`}
          onClick={() => void saveNow()}
          aria-label="Close Site Studio"
          className="grid size-10 shrink-0 place-items-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-ink"
        >
          <X className="size-5" aria-hidden />
        </Link>
        <div className="hidden h-6 w-px bg-slate-200 sm:block" aria-hidden />
        <span className="hidden font-heading text-[15px] font-bold text-ink sm:block">Site Studio</span>
        {pagesMenu}
        <span className="ml-1 hidden text-[13px] font-medium md:block">{status}</span>

        <div className="mx-auto hidden items-center gap-1 rounded-xl bg-slate-100 p-1 lg:flex" role="radiogroup" aria-label="Preview size">
          {DEVICES.map((d) => (
            <button
              key={d.id}
              type="button"
              role="radio"
              aria-checked={device === d.id}
              aria-label={d.label}
              title={d.label}
              onClick={() => setDevice(d.id)}
              className={cn("grid h-8 w-10 place-items-center rounded-lg text-slate-500 transition", device === d.id && "bg-white text-ink shadow-sm")}
            >
              <d.icon className="size-4" aria-hidden />
            </button>
          ))}
        </div>

        <div className="ml-auto flex items-center gap-1.5 lg:ml-0">
          <button type="button" onClick={undo} disabled={!canUndo} aria-label="Undo" title="Undo (Ctrl+Z)" className="hidden size-10 place-items-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-ink disabled:opacity-30 sm:grid">
            <Undo2 className="size-4" aria-hidden />
          </button>
          <button type="button" onClick={redo} disabled={!canRedo} aria-label="Redo" title="Redo (Ctrl+Shift+Z)" className="hidden size-10 place-items-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-ink disabled:opacity-30 sm:grid">
            <Redo2 className="size-4" aria-hidden />
          </button>
          <a
            href={`${pageUrl(slug)}?preview=1`}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => void saveNow()}
            className="hidden h-10 items-center gap-1.5 rounded-xl px-3 text-sm font-semibold text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50 md:inline-flex"
          >
            Preview
            <ArrowUpRight className="size-3.5" aria-hidden />
          </a>
          <button
            type="button"
            onClick={publish}
            disabled={publishing || (live && !dirty)}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-brand px-4 text-sm font-semibold text-white shadow-[0_8px_20px_-10px_rgb(7_91_235/0.8)] transition hover:bg-brand-hover disabled:bg-slate-200 disabled:text-slate-500 disabled:shadow-none"
          >
            {publishing ? <Loader2 className="size-4 animate-spin" aria-hidden /> : live && !dirty ? <Check className="size-4" aria-hidden /> : <Rocket className="size-4" aria-hidden />}
            {live && !dirty ? "Published" : "Publish"}
          </button>
        </div>
      </header>

      {/* Mobile: Edit / Preview switch */}
      <div className="flex shrink-0 items-center gap-3 border-b border-slate-200/80 bg-white px-4 py-2 lg:hidden">
        <div className="grid flex-1 grid-cols-2 rounded-xl bg-slate-100 p-1" role="tablist" aria-label="Editor view">
          {(["edit", "preview"] as const).map((v) => (
            <button
              key={v}
              type="button"
              role="tab"
              aria-selected={mobileView === v}
              onClick={() => setMobileView(v)}
              className={cn("h-9 rounded-lg text-sm font-semibold capitalize text-slate-500 transition", mobileView === v && "bg-white text-ink shadow-sm")}
            >
              {v}
            </button>
          ))}
        </div>
        <span className="shrink-0 text-xs font-medium">{status}</span>
      </div>

      <div className="flex min-h-0 flex-1">
        {/* Left panel (desktop) / main list (mobile) */}
        <aside className={cn("min-h-0 w-full shrink-0 overflow-y-auto border-slate-200/80 bg-surface lg:w-[400px] lg:border-r", mobileView === "preview" && "hidden lg:block")}>
          <div className="px-4 pt-4 pb-10 sm:px-5">
            {isDesktop && panel.kind !== "sections" ? (
              <div>
                {panel.kind !== "edit" ? (
                  <div className="mb-5 flex items-center gap-3">
                    <button type="button" onClick={closePanel} aria-label="Back to sections" className="grid size-10 place-items-center rounded-xl text-slate-500 ring-1 ring-slate-200 hover:bg-slate-50 hover:text-ink">
                      <ChevronDown className="size-4 rotate-90" aria-hidden />
                    </button>
                    <p className="font-heading text-lg font-bold text-ink">{panelTitle[panel.kind]}</p>
                  </div>
                ) : null}
                {panelBody(false)}
              </div>
            ) : (
              <>
                <div className="mb-4 flex items-end justify-between">
                  <div>
                    <p className="font-heading text-lg font-bold text-ink">Sections</p>
                    <p className="text-[13px] text-slate-500">Tap a section to edit. Drag or use arrows to reorder.</p>
                  </div>
                </div>
                {sectionsView}
              </>
            )}
          </div>
        </aside>

        {/* Canvas */}
        <main
          ref={canvas}
          className={cn(
            "min-h-0 flex-1 overflow-y-auto bg-[radial-gradient(circle_at_1px_1px,rgb(9_21_43/0.06)_1px,transparent_0)] [background-size:20px_20px]",
            mobileView === "edit" && "hidden lg:block",
          )}
        >
          <div className={cn("mx-auto py-6 lg:px-8 lg:py-8", device === "phone" && "lg:max-w-[430px]", device === "tablet" && "lg:max-w-[880px]")}>
            {isDesktop ? (
              <div className={cn("overflow-hidden bg-white shadow-[0_30px_70px_-35px_rgb(9_21_43/0.45),0_0_0_1px_rgb(9_21_43/0.06)]", device === "phone" ? "rounded-[32px]" : "rounded-2xl")}>
                <div className="flex h-8 items-center gap-1.5 border-b border-slate-100 bg-slate-50/80 px-3" aria-hidden>
                  <span className="size-2 rounded-full bg-slate-300" />
                  <span className="size-2 rounded-full bg-slate-300" />
                  <span className="size-2 rounded-full bg-slate-300" />
                  <span className="ml-2 truncate text-[11px] text-slate-400">
                    {tenantSlug}.{BRAND.domain}
                    {slug ? `/${slug}` : ""}
                  </span>
                </div>
                <ScaledPreview width={deviceWidth} interactive>
                  {previewCanvas(true)}
                </ScaledPreview>
              </div>
            ) : (
              <div className="mx-4 overflow-hidden rounded-2xl bg-white shadow-[0_20px_50px_-30px_rgb(9_21_43/0.45),0_0_0_1px_rgb(9_21_43/0.06)]">
                <ScaledPreview width={390} interactive>
                  {previewCanvas(true)}
                </ScaledPreview>
              </div>
            )}
          </div>
        </main>
      </div>

      {/* Mobile sheet for editing, adding and page tools */}
      <BottomSheet open={!isDesktop && panel.kind !== "sections"} title={panelTitle[panel.kind]} onClose={closePanel}>
        {panelBody(true)}
      </BottomSheet>
    </div>
  );
}
