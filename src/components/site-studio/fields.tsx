"use client";

import { useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";
import {
  AlignLeft,
  ArrowDown,
  ArrowUp,
  Building2,
  CalendarDays,
  ChartColumn,
  Check,
  ChevronDown,
  CircleHelp,
  CirclePlay,
  ImageIcon,
  ImagePlus,
  Images,
  LayoutGrid,
  Loader2,
  MessageCircle,
  Minus,
  MousePointerClick,
  PanelTop,
  Plus,
  Quote,
  Sparkles,
  Tag,
  Trash2,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import { uploadSiteImage } from "@/lib/media/upload-site-image";
import { youtubeIdFrom, type FieldDef } from "@/lib/site/blocks";
import type { SiteCourse } from "@/lib/site/live";
import { cn } from "@/lib/utils";

export const BLOCK_ICONS: Record<string, LucideIcon> = {
  hero: PanelTop,
  courses: LayoutGrid,
  stats: ChartColumn,
  instructor: UserRound,
  live: CalendarDays,
  pricing: Tag,
  features: Sparkles,
  imageText: ImageIcon,
  testimonials: Quote,
  faq: CircleHelp,
  cta: MousePointerClick,
  contact: MessageCircle,
  video: CirclePlay,
  gallery: Images,
  logos: Building2,
  text: AlignLeft,
};

export const inputCls =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 text-base text-ink outline-none transition placeholder:text-slate-400 focus:border-brand focus:ring-4 focus:ring-brand/15 sm:text-[15px]";

type Ctx = {
  tenantSlug: string;
  courses: SiteCourse[];
  onAI?: (key: string, current: string, label: string) => Promise<string | null>;
};

function Label({ children, counter, htmlFor, action }: { children: ReactNode; counter?: string; htmlFor?: string; action?: ReactNode }) {
  return (
    <div className="mb-2 flex min-h-6 items-center justify-between gap-3">
      <label htmlFor={htmlFor} className="text-[13px] font-semibold text-slate-700">
        {children}
      </label>
      <span className="flex items-center gap-2">
        {counter ? <span className="text-xs text-slate-400 tabular-nums">{counter}</span> : null}
        {action}
      </span>
    </div>
  );
}

function AIButton({ onClick, busy }: { onClick: () => void; busy: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={busy}
      className="inline-flex h-7 items-center gap-1.5 rounded-full bg-gradient-to-r from-brand to-brand-purple px-2.5 text-xs font-semibold text-white shadow-sm transition hover:brightness-110 disabled:opacity-70"
    >
      {busy ? <Loader2 className="size-3.5 animate-spin" aria-hidden /> : <Sparkles className="size-3.5" aria-hidden />}
      {busy ? "Writing" : "Write with AI"}
    </button>
  );
}

export function Segmented({
  options,
  value,
  onChange,
  label,
}: {
  options: { value: string; label: string }[];
  value: string;
  onChange: (v: string) => void;
  label: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-1.5">
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(o.value)}
            className={cn(
              "inline-flex min-h-10 items-center gap-1.5 rounded-xl px-3.5 text-sm font-semibold ring-1 transition",
              on ? "bg-brand-soft text-brand ring-brand/40" : "bg-white text-slate-600 ring-slate-200 hover:ring-slate-300",
            )}
          >
            {on ? <Check className="size-3.5" aria-hidden /> : null}
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

function ImageField({ value, onChange, tenantSlug, aspect = "wide", label }: { value: string; onChange: (v: string) => void; tenantSlug: string; aspect?: string; label: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  async function pick(file?: File) {
    if (!file) return;
    setBusy(true);
    try {
      onChange(await uploadSiteImage(file, tenantSlug, "site"));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }
  return (
    <div>
      <input ref={input} type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="sr-only" aria-label={label} onChange={(e) => pick(e.target.files?.[0])} />
      {value ? (
        <div className="group relative overflow-hidden rounded-xl ring-1 ring-slate-200">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={value} alt="" className={cn("w-full bg-slate-50 object-cover", aspect === "square" ? "aspect-square max-h-48" : aspect === "portrait" ? "aspect-[4/5] max-h-60" : "aspect-[16/9]")} />
          <div className="absolute inset-x-2 bottom-2 flex gap-2">
            <button type="button" onClick={() => input.current?.click()} className="h-9 flex-1 rounded-lg bg-white/95 text-sm font-semibold text-ink shadow-sm backdrop-blur hover:bg-white">
              {busy ? "Uploading…" : "Replace"}
            </button>
            <button type="button" onClick={() => onChange("")} aria-label="Remove image" className="grid size-9 place-items-center rounded-lg bg-white/95 text-rose-600 shadow-sm hover:bg-white">
              <Trash2 className="size-4" aria-hidden />
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => input.current?.click()}
          disabled={busy}
          className="flex h-28 w-full flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-slate-200 bg-slate-50/60 text-sm font-semibold text-slate-600 transition hover:border-brand/50 hover:bg-brand-soft/40 hover:text-brand"
        >
          {busy ? <Loader2 className="size-5 animate-spin" aria-hidden /> : <ImagePlus className="size-5" aria-hidden />}
          {busy ? "Uploading…" : "Upload image"}
          <span className="text-xs font-normal text-slate-400">PNG, JPG or WebP, up to 5 MB</span>
        </button>
      )}
    </div>
  );
}

const ACTION_OPTIONS = [
  { value: "join", label: "Join the academy" },
  { value: "courses", label: "Courses page" },
  { value: "contact", label: "Contact" },
  { value: "signin", label: "Sign in" },
  { value: "link", label: "Another link" },
];

/** Renders one field from the block registry. Values are read and written by key. */
export function FieldControl({
  field,
  values,
  onChange,
  ctx,
  idPrefix,
}: {
  field: FieldDef;
  values: Record<string, unknown>;
  onChange: (patch: Record<string, unknown>) => void;
  ctx: Ctx;
  idPrefix: string;
}) {
  const [aiBusy, setAiBusy] = useState(false);
  const id = `${idPrefix}-${field.key}`;
  const v = values[field.key];
  const str = typeof v === "string" ? v : "";

  async function runAI() {
    if (!ctx.onAI) return;
    setAiBusy(true);
    try {
      const out = await ctx.onAI(field.key, str, field.label);
      if (out) onChange({ [field.key]: out.slice(0, "max" in field ? field.max : 400) });
    } finally {
      setAiBusy(false);
    }
  }

  switch (field.kind) {
    case "text":
    case "textarea": {
      const ai = field.ai && ctx.onAI ? <AIButton onClick={runAI} busy={aiBusy} /> : null;
      return (
        <div>
          <Label htmlFor={id} counter={`${str.length}/${field.max}`} action={ai}>
            {field.label}
          </Label>
          {field.kind === "text" ? (
            <input id={id} className={cn(inputCls, "h-12")} value={str} maxLength={field.max} placeholder={field.placeholder} onChange={(e) => onChange({ [field.key]: e.target.value })} />
          ) : (
            <textarea
              id={id}
              rows={field.rows ?? 3}
              className={cn(inputCls, "py-3 leading-relaxed")}
              value={str}
              maxLength={field.max}
              placeholder={field.placeholder}
              onChange={(e) => onChange({ [field.key]: e.target.value })}
            />
          )}
        </div>
      );
    }
    case "image":
      return (
        <div>
          <Label>{field.label}</Label>
          <ImageField value={str} onChange={(url) => onChange({ [field.key]: url })} tenantSlug={ctx.tenantSlug} aspect={field.aspect} label={field.label} />
          {field.hint ? <p className="mt-2 text-xs leading-relaxed text-slate-500">{field.hint}</p> : null}
        </div>
      );
    case "toggle": {
      const on = v === true;
      return (
        <button type="button" role="switch" aria-checked={on} onClick={() => onChange({ [field.key]: !on })} className="flex w-full items-start gap-3 text-left">
          <span className={cn("relative mt-0.5 h-6 w-10 shrink-0 rounded-full transition-colors", on ? "bg-brand" : "bg-slate-200")}>
            <span className={cn("absolute top-0.5 left-0.5 size-5 rounded-full bg-white shadow transition-transform", on && "translate-x-4")} />
          </span>
          <span>
            <span className="block text-sm font-semibold text-ink">{field.label}</span>
            {field.hint ? <span className="mt-0.5 block text-xs leading-relaxed text-slate-500">{field.hint}</span> : null}
          </span>
        </button>
      );
    }
    case "choice":
      return (
        <div>
          <Label>{field.label}</Label>
          <Segmented options={field.options} value={str} onChange={(x) => onChange({ [field.key]: x })} label={field.label} />
          {field.hint ? <p className="mt-2 text-xs text-slate-500">{field.hint}</p> : null}
        </div>
      );
    case "multi": {
      const arr = Array.isArray(v) ? (v as string[]) : [];
      return (
        <div>
          <Label>{field.label}</Label>
          <div className="flex flex-wrap gap-1.5">
            {field.options.map((o) => {
              const on = arr.includes(o.value);
              return (
                <button
                  key={o.value}
                  type="button"
                  aria-pressed={on}
                  onClick={() => onChange({ [field.key]: on ? arr.filter((x) => x !== o.value) : [...arr, o.value] })}
                  className={cn(
                    "inline-flex min-h-10 items-center gap-1.5 rounded-xl px-3 text-sm font-semibold ring-1 transition",
                    on ? "bg-brand-soft text-brand ring-brand/40" : "bg-white text-slate-600 ring-slate-200 hover:ring-slate-300",
                  )}
                >
                  {on ? <Check className="size-3.5" aria-hidden /> : <Plus className="size-3.5" aria-hidden />}
                  {o.label}
                </button>
              );
            })}
          </div>
          {field.hint ? <p className="mt-2 text-xs leading-relaxed text-slate-500">{field.hint}</p> : null}
        </div>
      );
    }
    case "number": {
      const n = typeof v === "number" ? v : field.min;
      return (
        <div className="flex items-center justify-between gap-4">
          <span className="text-[13px] font-semibold text-slate-700">{field.label}</span>
          <div className="flex items-center rounded-xl ring-1 ring-slate-200">
            <button type="button" aria-label="Fewer" onClick={() => onChange({ [field.key]: Math.max(field.min, n - 1) })} className="grid size-10 place-items-center text-slate-600 hover:text-ink disabled:opacity-40" disabled={n <= field.min}>
              <Minus className="size-4" aria-hidden />
            </button>
            <span className="w-8 text-center text-sm font-semibold tabular-nums">{n}</span>
            <button type="button" aria-label="More" onClick={() => onChange({ [field.key]: Math.min(field.max, n + 1) })} className="grid size-10 place-items-center text-slate-600 hover:text-ink disabled:opacity-40" disabled={n >= field.max}>
              <Plus className="size-4" aria-hidden />
            </button>
          </div>
        </div>
      );
    }
    case "video": {
      const idOk = youtubeIdFrom(str);
      return (
        <div>
          <Label htmlFor={id}>{field.label}</Label>
          <input id={id} inputMode="url" className={cn(inputCls, "h-12")} placeholder="https://www.youtube.com/watch?v=…" value={str} onChange={(e) => onChange({ [field.key]: e.target.value })} />
          {str && !idOk ? <p className="mt-2 text-xs text-amber-700">That doesn&apos;t look like a YouTube link.</p> : null}
          {idOk ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={`https://i.ytimg.com/vi/${idOk}/mqdefault.jpg`} alt="" className="mt-3 aspect-video w-full rounded-xl object-cover ring-1 ring-slate-200" />
          ) : null}
        </div>
      );
    }
    case "courses": {
      if (values.mode !== "picked") return null;
      const picked = Array.isArray(v) ? (v as string[]) : [];
      if (ctx.courses.length === 0) return <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500">Publish a course first, then pick it here.</p>;
      return (
        <div>
          <Label>{field.label}</Label>
          <div className="divide-y divide-slate-100 overflow-hidden rounded-xl ring-1 ring-slate-200">
            {ctx.courses.map((c) => {
              const on = picked.includes(c.id);
              return (
                <button
                  key={c.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => onChange({ [field.key]: on ? picked.filter((x) => x !== c.id) : [...picked, c.id] })}
                  className="flex w-full items-center gap-3 bg-white px-3.5 py-3 text-left transition hover:bg-slate-50"
                >
                  <span className={cn("grid size-5 shrink-0 place-items-center rounded-md ring-1", on ? "bg-brand text-white ring-brand" : "ring-slate-300")}>
                    {on ? <Check className="size-3.5" aria-hidden /> : null}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-sm font-medium text-ink">{c.title}</span>
                  <span className="text-xs text-slate-500">{c.priceLabel}</span>
                </button>
              );
            })}
          </div>
        </div>
      );
    }
    case "button": {
      const labelKey = `${field.key}Label`;
      const label = typeof values[labelKey] === "string" ? (values[labelKey] as string) : "";
      const action = typeof values[field.actionKey] === "string" ? (values[field.actionKey] as string) : "join";
      const link = typeof values[field.linkKey] === "string" ? (values[field.linkKey] as string) : "";
      return (
        <div className="rounded-2xl bg-slate-50/80 p-3.5 ring-1 ring-slate-200/70">
          <Label htmlFor={`${id}-label`} counter={`${label.length}/28`}>
            {field.label}
          </Label>
          <input id={`${id}-label`} className={cn(inputCls, "h-11")} maxLength={28} placeholder="Leave empty to hide" value={label} onChange={(e) => onChange({ [labelKey]: e.target.value })} />
          {label ? (
            <div className="mt-3">
              <span className="mb-2 block text-xs font-semibold text-slate-500">Goes to</span>
              <div className="relative">
                <select
                  aria-label={`${field.label} goes to`}
                  value={action}
                  onChange={(e) => onChange({ [field.actionKey]: e.target.value })}
                  className={cn(inputCls, "h-11 appearance-none pr-10")}
                >
                  {ACTION_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-slate-400" aria-hidden />
              </div>
              {action === "link" ? (
                <input
                  aria-label="Link"
                  inputMode="url"
                  className={cn(inputCls, "mt-2 h-11")}
                  placeholder="https://… or /academy/…"
                  value={link}
                  onChange={(e) => onChange({ [field.linkKey]: e.target.value })}
                />
              ) : null}
            </div>
          ) : null}
        </div>
      );
    }
    case "list":
      return <ListField field={field} values={values} onChange={onChange} ctx={ctx} idPrefix={id} />;
    default:
      return null;
  }
}

function ListField({
  field,
  values,
  onChange,
  ctx,
  idPrefix,
}: {
  field: Extract<FieldDef, { kind: "list" }>;
  values: Record<string, unknown>;
  onChange: (patch: Record<string, unknown>) => void;
  ctx: Ctx;
  idPrefix: string;
}) {
  const items = (Array.isArray(values[field.key]) ? values[field.key] : []) as Record<string, unknown>[];
  const [open, setOpen] = useState<number | null>(items.length === 0 ? null : 0);
  const write = (next: Record<string, unknown>[]) => onChange({ [field.key]: next });
  const blank = () => Object.fromEntries(field.fields.map((f) => [f.key, f.kind === "toggle" ? false : f.kind === "choice" ? f.options[0]!.value : ""]));
  const move = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= items.length) return;
    const next = [...items];
    [next[i], next[j]] = [next[j]!, next[i]!];
    write(next);
    setOpen(j);
  };

  return (
    <div>
      <Label counter={`${items.length}/${field.max}`}>{field.label}</Label>
      <div className="space-y-2">
        {items.map((item, i) => {
          const title = typeof item[field.titleKey] === "string" && item[field.titleKey] ? (item[field.titleKey] as string) : `New ${field.itemLabel}`;
          const isOpen = open === i;
          return (
            <div key={i} className={cn("overflow-hidden rounded-xl bg-white ring-1 transition", isOpen ? "ring-brand/40 shadow-sm" : "ring-slate-200")}>
              <div className="flex items-center">
                <button type="button" onClick={() => setOpen(isOpen ? null : i)} aria-expanded={isOpen} className="flex min-h-12 min-w-0 flex-1 items-center gap-2 px-3.5 text-left">
                  <ChevronDown className={cn("size-4 shrink-0 text-slate-400 transition-transform", !isOpen && "-rotate-90")} aria-hidden />
                  <span className="truncate text-sm font-semibold text-ink">{title}</span>
                </button>
                <button type="button" aria-label="Move up" onClick={() => move(i, -1)} disabled={i === 0} className="grid size-10 place-items-center text-slate-400 hover:text-ink disabled:opacity-30">
                  <ArrowUp className="size-4" aria-hidden />
                </button>
                <button type="button" aria-label="Move down" onClick={() => move(i, 1)} disabled={i === items.length - 1} className="grid size-10 place-items-center text-slate-400 hover:text-ink disabled:opacity-30">
                  <ArrowDown className="size-4" aria-hidden />
                </button>
                <button
                  type="button"
                  aria-label={`Remove ${field.itemLabel}`}
                  onClick={() => {
                    write(items.filter((_, k) => k !== i));
                    setOpen(null);
                  }}
                  className="grid size-10 place-items-center text-slate-400 hover:text-rose-600"
                >
                  <Trash2 className="size-4" aria-hidden />
                </button>
              </div>
              {isOpen ? (
                <div className="space-y-4 border-t border-slate-100 p-3.5">
                  {field.fields.map((f) => (
                    <FieldControl
                      key={f.key}
                      field={f}
                      values={item}
                      ctx={{ ...ctx, onAI: undefined }}
                      idPrefix={`${idPrefix}-${i}`}
                      onChange={(patch) => write(items.map((x, k) => (k === i ? { ...x, ...patch } : x)))}
                    />
                  ))}
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
      {items.length < field.max ? (
        <button
          type="button"
          onClick={() => {
            write([...items, blank()]);
            setOpen(items.length);
          }}
          className="mt-2 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 text-sm font-semibold text-slate-600 transition hover:border-brand/50 hover:bg-brand-soft/40 hover:text-brand"
        >
          <Plus className="size-4" aria-hidden />
          Add {field.itemLabel}
        </button>
      ) : null}
    </div>
  );
}
