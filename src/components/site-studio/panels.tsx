"use client";

import { useEffect, useId, useState, type ReactNode } from "react";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Copy,
  Eye,
  EyeOff,
  GripVertical,
  History,
  Loader2,
  Plus,
  RotateCcw,
  Trash2,
} from "lucide-react";
import { BLOCKS, BLOCK_TYPES, type AnyBlock, type BlockType } from "@/lib/site/blocks";
import { STARTERS, type StarterId } from "@/lib/site/starters";
import type { PageSeo } from "@/lib/site/pages";
import type { SiteContext } from "@/lib/site/live";
import { emptyReason } from "@/lib/site/visibility";
import { cn } from "@/lib/utils";
import { BLOCK_ICONS, FieldControl, Segmented, inputCls } from "./fields";

// ---------- section list ------------------------------------------------------------------

function SortableCard({
  block,
  index,
  count,
  selected,
  reason,
  onSelect,
  onMove,
  onToggle,
}: {
  block: AnyBlock;
  index: number;
  count: number;
  selected: boolean;
  reason: string | null;
  onSelect: () => void;
  onMove: (d: number) => void;
  onToggle: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: block.props.id });
  const meta = BLOCKS[block.type];
  const Icon = BLOCK_ICONS[block.type]!;
  const hidden = block.props.hidden;
  const hiddenOnSite = !hidden && reason && meta.hidesWhenEmpty;
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(
        "group relative flex items-center gap-1 rounded-2xl bg-white pr-1 ring-1 transition-shadow",
        selected ? "ring-2 ring-brand shadow-[0_10px_24px_-14px_rgb(7_91_235/0.6)]" : "ring-slate-200/90 hover:ring-slate-300",
        isDragging && "z-10 shadow-xl ring-brand/50",
      )}
    >
      <button
        type="button"
        {...attributes}
        {...listeners}
        aria-label={`Drag to reorder ${meta.label}`}
        className="grid h-14 w-8 shrink-0 cursor-grab touch-none place-items-center text-slate-300 hover:text-slate-500 active:cursor-grabbing"
      >
        <GripVertical className="size-4" aria-hidden />
      </button>
      <button type="button" onClick={onSelect} className={cn("flex min-h-16 min-w-0 flex-1 items-center gap-3 py-2.5 text-left", hidden && "opacity-50")}>
        <span className={cn("grid size-10 shrink-0 place-items-center rounded-xl", meta.live ? "bg-brand-soft text-brand" : "bg-slate-100 text-slate-600")}>
          <Icon className="size-[18px]" aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1.5">
            <span className="truncate text-[15px] font-semibold text-ink">{meta.label}</span>
            {meta.live ? <span className="shrink-0 rounded-md bg-brand-soft px-1.5 py-0.5 text-[10px] font-bold text-brand">LIVE</span> : null}
          </span>
          <span className={cn("block truncate text-[13px]", hiddenOnSite ? "text-amber-700" : "text-slate-500")}>
            {hidden ? "Hidden" : hiddenOnSite ? reason : meta.summary(block.props as Record<string, unknown>)}
          </span>
        </span>
      </button>
      <button
        type="button"
        onClick={onToggle}
        aria-label={hidden ? `Show ${meta.label}` : `Hide ${meta.label}`}
        className="grid size-9 shrink-0 place-items-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-ink"
      >
        {hidden ? <EyeOff className="size-4" aria-hidden /> : <Eye className="size-4" aria-hidden />}
      </button>
      <span className="flex shrink-0 flex-col">
        <button type="button" onClick={() => onMove(-1)} disabled={index === 0} aria-label="Move up" className="grid h-7 w-8 place-items-center text-slate-400 hover:text-ink disabled:opacity-25">
          <ArrowUp className="size-3.5" aria-hidden />
        </button>
        <button type="button" onClick={() => onMove(1)} disabled={index === count - 1} aria-label="Move down" className="grid h-7 w-8 place-items-center text-slate-400 hover:text-ink disabled:opacity-25">
          <ArrowDown className="size-3.5" aria-hidden />
        </button>
      </span>
    </div>
  );
}

export function SectionList({
  blocks,
  selectedId,
  ctx,
  onSelect,
  onReorder,
  onToggle,
  onAdd,
}: {
  blocks: AnyBlock[];
  selectedId: string | null;
  ctx: SiteContext;
  onSelect: (id: string) => void;
  onReorder: (next: AnyBlock[]) => void;
  onToggle: (id: string) => void;
  onAdd: (index: number) => void;
}) {
  const dndId = useId();
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  function onDragEnd(e: DragEndEvent) {
    if (!e.over || e.active.id === e.over.id) return;
    const from = blocks.findIndex((b) => b.props.id === e.active.id);
    const to = blocks.findIndex((b) => b.props.id === e.over!.id);
    onReorder(arrayMove(blocks, from, to));
  }
  const move = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= blocks.length) return;
    onReorder(arrayMove(blocks, i, j));
  };

  return (
    <div>
      <DndContext id={dndId} sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
        <SortableContext items={blocks.map((b) => b.props.id)} strategy={verticalListSortingStrategy}>
          <div className="space-y-0">
            {blocks.map((b, i) => (
              <div key={b.props.id}>
                <SortableCard
                  block={b}
                  index={i}
                  count={blocks.length}
                  selected={selectedId === b.props.id}
                  reason={emptyReason(b, ctx)}
                  onSelect={() => onSelect(b.props.id)}
                  onMove={(d) => move(i, d)}
                  onToggle={() => onToggle(b.props.id)}
                />
                <InsertButton onClick={() => onAdd(i + 1)} last={i === blocks.length - 1} />
              </div>
            ))}
          </div>
        </SortableContext>
      </DndContext>
      {blocks.length === 0 ? <InsertButton onClick={() => onAdd(0)} last /> : null}
    </div>
  );
}

function InsertButton({ onClick, last }: { onClick: () => void; last?: boolean }) {
  return (
    <div className={cn("group/ins relative flex justify-center", last ? "py-3" : "h-3 hover:h-10 focus-within:h-10")}>
      <button
        type="button"
        onClick={onClick}
        className={cn(
          "inline-flex items-center gap-1.5 rounded-full text-sm font-semibold text-brand transition",
          last
            ? "h-11 w-full justify-center rounded-2xl border-2 border-dashed border-slate-200 hover:border-brand/50 hover:bg-brand-soft/50"
            : "absolute top-1/2 h-8 -translate-y-1/2 bg-white px-3 opacity-0 shadow-sm ring-1 ring-slate-200 group-hover/ins:opacity-100 focus:opacity-100",
        )}
      >
        <Plus className="size-4" aria-hidden />
        Add section
      </button>
    </div>
  );
}

// ---------- block editor ------------------------------------------------------------------

export function BlockEditor({
  block,
  ctx,
  tenantSlug,
  onChange,
  onBack,
  onDuplicate,
  onRemove,
  onAI,
  showBack = true,
}: {
  block: AnyBlock;
  ctx: SiteContext;
  tenantSlug: string;
  onChange: (patch: Record<string, unknown>) => void;
  onBack: () => void;
  onDuplicate: () => void;
  onRemove: () => void;
  onAI: (key: string, current: string, label: string) => Promise<string | null>;
  showBack?: boolean;
}) {
  const meta = BLOCKS[block.type];
  const Icon = BLOCK_ICONS[block.type]!;
  const values = block.props as Record<string, unknown>;
  const reason = emptyReason(block, ctx);
  return (
    <div>
      {showBack ? (
        <div className="mb-5 flex items-center gap-3">
          <button type="button" onClick={onBack} aria-label="All sections" className="grid size-10 shrink-0 place-items-center rounded-xl text-slate-500 ring-1 ring-slate-200 hover:bg-slate-50 hover:text-ink">
            <ArrowLeft className="size-4" aria-hidden />
          </button>
          <span className={cn("grid size-10 shrink-0 place-items-center rounded-xl", meta.live ? "bg-brand-soft text-brand" : "bg-slate-100 text-slate-600")}>
            <Icon className="size-[18px]" aria-hidden />
          </span>
          <div className="min-w-0">
            <p className="font-heading text-lg leading-tight font-bold text-ink">{meta.label}</p>
            <p className="truncate text-[13px] text-slate-500">{meta.description}</p>
          </div>
        </div>
      ) : (
        <p className="-mt-1 mb-5 text-[13px] text-slate-500">{meta.description}</p>
      )}
      {meta.live ? (
        <p className="mb-5 rounded-xl bg-brand-soft/70 px-3.5 py-3 text-[13px] leading-relaxed text-ink">
          <strong className="font-semibold">Updates by itself.</strong>{" "}This section reads your academy&apos;s real data, so it stays current without editing.
        </p>
      ) : null}
      {reason && meta.hidesWhenEmpty ? (
        <p className="mb-5 rounded-xl bg-amber-50 px-3.5 py-3 text-[13px] leading-relaxed text-amber-900">{reason} Until then it&apos;s hidden on your live site.</p>
      ) : null}
      <div className="space-y-6">
        {meta.variants.length > 1 ? (
          <div>
            <p className="mb-2 text-[13px] font-semibold text-slate-700">Layout</p>
            <Segmented options={meta.variants} value={String(values.variant)} onChange={(v) => onChange({ variant: v })} label="Layout" />
          </div>
        ) : null}
        {meta.fields.map((f) => (
          <FieldControl key={f.key} field={f} values={values} onChange={onChange} ctx={{ tenantSlug, courses: ctx.courses, onAI }} idPrefix={block.props.id} />
        ))}
      </div>
      <div className="mt-8 flex gap-2 border-t border-slate-100 pt-5">
        <button type="button" onClick={onDuplicate} className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl text-sm font-semibold text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50">
          <Copy className="size-4" aria-hidden /> Duplicate
        </button>
        <button type="button" onClick={onRemove} className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl text-sm font-semibold text-rose-600 ring-1 ring-rose-200 hover:bg-rose-50">
          <Trash2 className="size-4" aria-hidden /> Remove
        </button>
      </div>
    </div>
  );
}

// ---------- add section -------------------------------------------------------------------

const GROUPS = ["Essentials", "Your academy", "Content", "Media"] as const;

export function AddSectionPanel({ onPick }: { onPick: (type: BlockType) => void }) {
  return (
    <div className="space-y-6">
      {GROUPS.map((g) => (
        <div key={g}>
          <p className="mb-2.5 text-[13px] font-semibold text-slate-500">
            {g}
            {g === "Your academy" ? <span className="ml-1.5 font-normal">· fill themselves from your data</span> : null}
          </p>
          <div className="grid grid-cols-2 gap-2.5">
            {BLOCK_TYPES.filter((t) => BLOCKS[t].group === g).map((t) => {
              const m = BLOCKS[t];
              const Icon = BLOCK_ICONS[t]!;
              return (
                <button
                  key={t}
                  type="button"
                  onClick={() => onPick(t)}
                  className="group flex min-h-[104px] flex-col items-start rounded-2xl bg-white p-3.5 text-left ring-1 ring-slate-200 transition hover:-translate-y-0.5 hover:ring-brand/50 hover:shadow-[0_12px_24px_-16px_rgb(7_91_235/0.5)]"
                >
                  <span className={cn("grid size-9 place-items-center rounded-xl transition-colors", m.live ? "bg-brand-soft text-brand" : "bg-slate-100 text-slate-600 group-hover:bg-brand-soft group-hover:text-brand")}>
                    <Icon className="size-[18px]" aria-hidden />
                  </span>
                  <span className="mt-2.5 flex items-center gap-1.5 text-sm font-semibold text-ink">
                    {m.label}
                    {m.live ? <span className="rounded bg-brand-soft px-1 py-px text-[9px] font-bold text-brand">LIVE</span> : null}
                  </span>
                  <span className="mt-0.5 text-xs leading-snug text-slate-500">{m.description}</span>
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

// ---------- starting points ---------------------------------------------------------------

function StarterItem({
  id,
  title,
  desc,
  children,
  onPick,
  busy,
}: {
  id: StarterId | "v1";
  title: string;
  desc: string;
  children?: ReactNode;
  onPick: (id: StarterId | "v1") => void;
  busy: string | null;
}) {
  return (
    <button
      type="button"
      onClick={() => onPick(id)}
      disabled={Boolean(busy)}
      className="flex w-full items-center gap-3.5 rounded-2xl bg-white p-3.5 text-left ring-1 ring-slate-200 transition hover:ring-brand/50 disabled:opacity-60"
    >
      {children}
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-semibold text-ink">{title}</span>
        <span className="block text-[13px] text-slate-500">{desc}</span>
      </span>
      {busy === id ? <Loader2 className="size-4 animate-spin text-brand" aria-hidden /> : null}
    </button>
  );
}

export function StarterPanel({ onPick, hasV1, busy }: { onPick: (id: StarterId | "v1") => void; hasV1: boolean; busy: string | null }) {
  return (
    <div className="space-y-2.5">
      <p className="mb-4 text-sm leading-relaxed text-slate-600">
        Replaces the sections on this page with a ready-made layout. Your current version stays in History, and your brand kit is not changed.
      </p>
      {hasV1 ? (
        <StarterItem id="v1" title="My previous homepage" desc="Rebuilt from what you entered in the old editor" onPick={onPick} busy={busy}>
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-slate-100 text-slate-600">
            <RotateCcw className="size-5" aria-hidden />
          </span>
        </StarterItem>
      ) : null}
      {STARTERS.map((s) => (
        <StarterItem key={s.id} id={s.id} title={s.label} desc={s.description} onPick={onPick} busy={busy}>
          <span className="flex size-11 shrink-0 flex-col justify-center gap-1 rounded-xl bg-brand-soft p-2" aria-hidden>
            <span className="h-1.5 w-full rounded-full bg-brand" />
            <span className="h-1 w-3/4 rounded-full bg-brand/40" />
            <span className="h-1 w-1/2 rounded-full bg-brand/25" />
          </span>
        </StarterItem>
      ))}
    </div>
  );
}

// ---------- page settings -----------------------------------------------------------------

export function PageSettingsPanel({
  seo,
  onChange,
  pageTitle,
  academyName,
  url,
  showInNav,
  onToggleNav,
  onDelete,
  canDelete,
  onShare,
}: {
  onShare?: () => Promise<string | null>;
  seo: PageSeo;
  onChange: (seo: PageSeo) => void;
  pageTitle: string;
  academyName: string;
  url: string;
  showInNav?: boolean;
  onToggleNav?: () => void;
  onDelete?: () => void;
  canDelete: boolean;
}) {
  const title = seo.title || (pageTitle === "Home" ? academyName : `${pageTitle} · ${academyName}`);
  const desc = seo.description || "Add a short description so people know what they'll find.";
  return (
    <div className="space-y-6">
      <div>
        <p className="mb-2.5 text-[13px] font-semibold text-slate-500">How it looks in Google and WhatsApp</p>
        <div className="rounded-2xl bg-white p-4 ring-1 ring-slate-200">
          <p className="truncate text-xs text-emerald-700">{url}</p>
          <p className="mt-1 line-clamp-1 text-[17px] font-medium text-blue-800">{title}</p>
          <p className="mt-1 line-clamp-2 text-sm text-slate-600">{desc}</p>
        </div>
      </div>
      <div>
        <div className="mb-2 flex items-center justify-between">
          <label htmlFor="seo-title" className="text-[13px] font-semibold text-slate-700">Page title</label>
          <span className="text-xs text-slate-400 tabular-nums">{seo.title.length}/70</span>
        </div>
        <input id="seo-title" maxLength={70} className={cn(inputCls, "h-12")} placeholder={title} value={seo.title} onChange={(e) => onChange({ ...seo, title: e.target.value })} />
      </div>
      <div>
        <div className="mb-2 flex items-center justify-between">
          <label htmlFor="seo-desc" className="text-[13px] font-semibold text-slate-700">Description</label>
          <span className="text-xs text-slate-400 tabular-nums">{seo.description.length}/170</span>
        </div>
        <textarea id="seo-desc" rows={3} maxLength={170} className={cn(inputCls, "py-3")} placeholder="Grade 12 maths lessons and live revision classes in Lusaka." value={seo.description} onChange={(e) => onChange({ ...seo, description: e.target.value })} />
      </div>
      {onShare ? <SharePreviewCard onShare={onShare} /> : null}
      {onToggleNav ? (
        <button type="button" role="switch" aria-checked={Boolean(showInNav)} onClick={onToggleNav} className="flex w-full items-center gap-3 rounded-2xl bg-white p-4 text-left ring-1 ring-slate-200">
          <span className={cn("relative h-6 w-10 shrink-0 rounded-full transition-colors", showInNav ? "bg-brand" : "bg-slate-200")}>
            <span className={cn("absolute top-0.5 left-0.5 size-5 rounded-full bg-white shadow transition-transform", showInNav && "translate-x-4")} />
          </span>
          <span>
            <span className="block text-sm font-semibold text-ink">Show in the menu</span>
            <span className="block text-xs text-slate-500">Adds a link to this page in your site header and footer.</span>
          </span>
        </button>
      ) : null}
      {canDelete && onDelete ? (
        <button type="button" onClick={onDelete} className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl text-sm font-semibold text-rose-600 ring-1 ring-rose-200 hover:bg-rose-50">
          <Trash2 className="size-4" aria-hidden /> Delete this page
        </button>
      ) : null}
    </div>
  );
}

function SharePreviewCard({ onShare }: { onShare: () => Promise<string | null> }) {
  const [url, setUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  async function create() {
    setBusy(true);
    const u = await onShare();
    setBusy(false);
    if (!u) return;
    setUrl(u);
    try {
      await navigator.clipboard.writeText(u);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Clipboard blocked: the link is still shown for manual copying.
    }
  }
  return (
    <div className="rounded-2xl bg-white p-4 ring-1 ring-slate-200">
      <p className="text-sm font-semibold text-ink">Share a preview</p>
      <p className="mt-1 text-xs leading-relaxed text-slate-500">
        A private link to this page&apos;s draft that works for 7 days, for anyone you send it to. They can&apos;t edit anything.
      </p>
      {url ? (
        <input readOnly value={url} onFocus={(e) => e.currentTarget.select()} aria-label="Preview link" className={cn(inputCls, "mt-3 h-11 font-mono text-xs")} />
      ) : null}
      <button
        type="button"
        onClick={create}
        disabled={busy}
        className="mt-3 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-ink text-sm font-semibold text-white hover:bg-ink-hover disabled:opacity-60"
      >
        {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Copy className="size-4" aria-hidden />}
        {copied ? "Link copied" : url ? "Copy a new link" : "Create and copy link"}
      </button>
    </div>
  );
}

// ---------- version history ---------------------------------------------------------------

export function VersionsPanel({
  load,
  onRestore,
}: {
  load: () => Promise<{ id: string; createdAt: string; blocks: number }[] | null>;
  onRestore: (id: string) => Promise<void>;
}) {
  const [versions, setVersions] = useState<{ id: string; createdAt: string; blocks: number }[] | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    load().then((v) => alive && setVersions(v ?? []));
    return () => {
      alive = false;
    };
  }, [load]);
  if (versions === null) {
    return (
      <div className="grid place-items-center py-12 text-slate-400">
        <Loader2 className="size-5 animate-spin" aria-hidden />
      </div>
    );
  }
  if (versions.length === 0) {
    return (
      <div className="rounded-2xl bg-white p-6 text-center ring-1 ring-slate-200">
        <History className="mx-auto size-6 text-slate-400" aria-hidden />
        <p className="mt-2 text-sm font-semibold text-ink">No published versions yet</p>
        <p className="mt-1 text-[13px] text-slate-500">Each time you publish, a copy is kept here. The last 20 are saved.</p>
      </div>
    );
  }
  const fmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  return (
    <div>
      <p className="mb-3 text-[13px] leading-relaxed text-slate-500">Restoring loads that version into the editor. Visitors see it after you publish.</p>
      <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl bg-white ring-1 ring-slate-200">
        {versions.map((v, i) => (
          <div key={v.id} className="flex items-center gap-3 px-4 py-3">
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold text-ink">
                {fmt.format(new Date(v.createdAt))}
                {i === 0 ? <span className="ml-2 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">Live</span> : null}
              </span>
              <span className="block text-xs text-slate-500">{v.blocks} sections</span>
            </span>
            <button
              type="button"
              disabled={Boolean(busy)}
              onClick={async () => {
                setBusy(v.id);
                await onRestore(v.id);
                setBusy(null);
              }}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-sm font-semibold text-brand ring-1 ring-slate-200 hover:bg-brand-soft disabled:opacity-60"
            >
              {busy === v.id ? <Loader2 className="size-3.5 animate-spin" aria-hidden /> : <RotateCcw className="size-3.5" aria-hidden />}
              Restore
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
