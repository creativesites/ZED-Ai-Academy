"use client";

import { useRef, useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Check, ImagePlus, Loader2, Moon, Sun, Trash2 } from "lucide-react";
import { saveBrandKit } from "@/actions/site";
import { uploadSiteImage } from "@/lib/media/upload-site-image";
import {
  BRAND_SWATCHES,
  CORNER_STYLES,
  FONT_STYLES,
  contrastRatio,
  initialsFor,
  normalizeHex,
  readableOn,
  type BrandKit,
  type CornerStyle,
  type FontStyle,
  type SocialKey,
} from "@/lib/site/brand";
import type { PageData } from "@/lib/site/blocks";
import type { SiteContext } from "@/lib/site/live";
import { SiteRenderer } from "@/components/site/SiteRenderer";
import { siteFontVariables } from "@/components/site/fonts";
import { ScaledPreview } from "./ScaledPreview";
import { SettingsGroup } from "./SettingsUI";
import { cn } from "@/lib/utils";

type Initial = { name: string; primaryColor: string; logoUrl: string; brand: BrandKit };

const HEADING_FONT: Record<FontStyle, string> = {
  modern: "var(--font-manrope), Manrope, sans-serif",
  friendly: "var(--font-site-nunito), Nunito, sans-serif",
  classic: "var(--font-site-lora), Lora, serif",
  bold: "var(--font-site-sora), Sora, sans-serif",
};

const SOCIAL_FIELDS: { key: SocialKey; label: string; placeholder: string }[] = [
  { key: "facebook", label: "Facebook", placeholder: "https://facebook.com/youracademy" },
  { key: "instagram", label: "Instagram", placeholder: "https://instagram.com/youracademy" },
  { key: "youtube", label: "YouTube", placeholder: "https://youtube.com/@youracademy" },
  { key: "tiktok", label: "TikTok", placeholder: "https://tiktok.com/@youracademy" },
  { key: "linkedin", label: "LinkedIn", placeholder: "https://linkedin.com/company/youracademy" },
  { key: "x", label: "X", placeholder: "https://x.com/youracademy" },
];

function Field({ label, hint, counter, children, htmlFor }: { label: string; hint?: ReactNode; counter?: string; children: ReactNode; htmlFor?: string }) {
  return (
    <div className="border-t border-slate-100 px-4 py-4 first:border-t-0 sm:px-5">
      <div className="mb-2 flex items-baseline justify-between gap-3">
        <label htmlFor={htmlFor} className="text-sm font-semibold text-ink">
          {label}
        </label>
        {counter ? <span className="text-xs text-slate-400 tabular-nums">{counter}</span> : null}
      </div>
      {children}
      {hint ? <div className="mt-2 text-[13px] leading-relaxed text-slate-500">{hint}</div> : null}
    </div>
  );
}

const inputCls =
  "h-12 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-base text-ink shadow-[0_1px_0_rgb(9_21_43/0.02)] outline-none transition placeholder:text-slate-400 focus:border-brand focus:ring-4 focus:ring-brand/15 sm:text-[15px]";

function ImagePicker({
  value,
  onChange,
  tenantSlug,
  fallback,
  label,
  size = "lg",
}: {
  value: string;
  onChange: (url: string) => void;
  tenantSlug: string;
  fallback: ReactNode;
  label: string;
  size?: "lg" | "sm";
}) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  async function pick(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    try {
      onChange(await uploadSiteImage(file, tenantSlug, "brand"));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }
  return (
    <div className="flex items-center gap-4">
      <div className={cn("relative shrink-0 overflow-hidden rounded-2xl ring-1 ring-slate-200", size === "lg" ? "size-20" : "size-14")}>
        {value ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={value} alt="" className="size-full bg-white object-contain p-1.5" />
        ) : (
          fallback
        )}
        {busy ? (
          <div className="absolute inset-0 grid place-items-center bg-white/70">
            <Loader2 className="size-5 animate-spin text-brand" aria-hidden />
          </div>
        ) : null}
      </div>
      <div className="flex flex-wrap gap-2">
        <input ref={input} type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="sr-only" onChange={(e) => pick(e.target.files?.[0])} aria-label={label} />
        <button
          type="button"
          onClick={() => input.current?.click()}
          disabled={busy}
          className="inline-flex h-10 items-center gap-2 rounded-xl bg-white px-3.5 text-sm font-semibold text-ink ring-1 ring-slate-200 transition hover:bg-slate-50 disabled:opacity-60"
        >
          <ImagePlus className="size-4" aria-hidden />
          {value ? "Replace" : "Upload"}
        </button>
        {value ? (
          <button
            type="button"
            onClick={() => onChange("")}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl px-3 text-sm font-medium text-slate-500 transition hover:bg-rose-50 hover:text-rose-600"
          >
            <Trash2 className="size-4" aria-hidden />
            Remove
          </button>
        ) : null}
      </div>
    </div>
  );
}

function ChoiceCard({ selected, onClick, children, label }: { selected: boolean; onClick: () => void; children: ReactNode; label: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      aria-label={label}
      className={cn(
        "relative flex min-h-[44px] flex-col rounded-2xl bg-white p-3.5 text-left ring-1 transition-all duration-150",
        selected ? "ring-2 ring-brand shadow-[0_8px_20px_-12px_rgb(7_91_235/0.6)]" : "ring-slate-200 hover:ring-slate-300",
      )}
    >
      {selected ? (
        <span className="absolute top-2.5 right-2.5 grid size-5 place-items-center rounded-full bg-brand text-white">
          <Check className="size-3" aria-hidden />
        </span>
      ) : null}
      {children}
    </button>
  );
}

export function BrandKitForm({
  section,
  tenantSlug,
  initial,
  previewPage,
  ctx,
}: {
  section: "brand" | "profile";
  tenantSlug: string;
  initial: Initial;
  previewPage?: PageData;
  ctx: SiteContext;
}) {
  const router = useRouter();
  const [saved, setSaved] = useState<Initial>(initial);
  const [state, setState] = useState<Initial>(initial);
  const [pending, start] = useTransition();
  const dirty = JSON.stringify(state) !== JSON.stringify(saved);

  const set = <K extends keyof Initial>(k: K, v: Initial[K]) => setState((s) => ({ ...s, [k]: v }));
  const setKit = <K extends keyof BrandKit>(k: K, v: BrandKit[K]) => setState((s) => ({ ...s, brand: { ...s.brand, [k]: v } }));

  const color = normalizeHex(state.primaryColor);
  const onColor = readableOn(color);
  const ratio = contrastRatio(color, onColor);
  const [hexDraft, setHexDraft] = useState(color);

  const previewCtx: SiteContext = {
    ...ctx,
    academy: { ...ctx.academy, name: state.name || ctx.academy.name, logoUrl: state.logoUrl || null, primaryColor: color },
    brand: state.brand,
  };
  const preview = previewPage ? { ...previewPage, content: previewPage.content.slice(0, 2) } : null;

  function save() {
    start(async () => {
      const res = await saveBrandKit(tenantSlug, state);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      setSaved(state);
      toast.success(section === "brand" ? "Brand kit saved. Your site and student portal now use it." : "Academy profile saved.");
      router.refresh();
    });
  }

  const mark = (
    <div className="grid size-full place-items-center font-heading text-xl font-bold" style={{ background: color, color: onColor }}>
      {initialsFor(state.name || "A")}
    </div>
  );

  const brandFields = (
    <>
      <SettingsGroup label="Logo and name">
        <Field label="Logo" hint="A square or wide PNG works best. Without one we show your initials in your brand colour.">
          <ImagePicker value={state.logoUrl} onChange={(v) => set("logoUrl", v)} tenantSlug={tenantSlug} fallback={mark} label="Upload logo" />
        </Field>
        <Field label="Academy name" htmlFor="brand-name" counter={`${state.name.length}/60`}>
          <input id="brand-name" className={inputCls} value={state.name} maxLength={60} onChange={(e) => set("name", e.target.value)} />
        </Field>
        <Field label="Browser icon" hint="The small square shown in browser tabs and phone home screens. Uses your logo if empty.">
          <ImagePicker
            size="sm"
            value={state.brand.iconUrl}
            onChange={(v) => setKit("iconUrl", v)}
            tenantSlug={tenantSlug}
            fallback={<div className="grid size-full place-items-center bg-slate-50 text-xs font-semibold text-slate-400">Logo</div>}
            label="Upload browser icon"
          />
        </Field>
      </SettingsGroup>

      <SettingsGroup label="Brand colour">
        <Field
          label="Main colour"
          hint={
            <span className="inline-flex flex-wrap items-center gap-2">
              <span className="inline-flex h-7 items-center rounded-lg px-2.5 text-xs font-semibold" style={{ background: color, color: onColor }}>
                Button text
              </span>
              <span>
                Text on buttons will be {onColor === "#FFFFFF" ? "white" : "dark"}. Contrast {ratio.toFixed(1)}:1,{" "}
                {ratio >= 4.5 ? <strong className="font-semibold text-emerald-700">easy to read</strong> : <strong className="font-semibold text-amber-700">hard to read for small text</strong>}.
              </span>
            </span>
          }
        >
          <div className="grid grid-cols-5 gap-2.5 sm:grid-cols-9">
            {BRAND_SWATCHES.map((s) => {
              const on = s.hex === color;
              return (
                <button
                  key={s.hex}
                  type="button"
                  onClick={() => {
                    set("primaryColor", s.hex);
                    setHexDraft(s.hex);
                  }}
                  aria-pressed={on}
                  aria-label={s.name}
                  title={s.name}
                  className={cn("relative aspect-square rounded-full transition-transform hover:scale-105", on ? "ring-2 ring-ink ring-offset-2" : "ring-1 ring-black/10")}
                  style={{ background: s.hex }}
                >
                  {on ? <Check className="absolute inset-0 m-auto size-4" style={{ color: readableOn(s.hex) }} aria-hidden /> : null}
                </button>
              );
            })}
            <label
              className={cn(
                "relative grid aspect-square cursor-pointer place-items-center overflow-hidden rounded-full ring-1 ring-black/10",
                !BRAND_SWATCHES.some((s) => s.hex === color) && "ring-2 ring-ink ring-offset-2",
              )}
              style={{ background: "conic-gradient(from 0deg, #f43f5e, #f59e0b, #22c55e, #06b6d4, #6366f1, #d946ef, #f43f5e)" }}
              title="Custom colour"
            >
              <span className="sr-only">Custom colour</span>
              <input
                type="color"
                value={color}
                onChange={(e) => {
                  set("primaryColor", e.target.value.toUpperCase());
                  setHexDraft(e.target.value.toUpperCase());
                }}
                className="absolute inset-0 cursor-pointer opacity-0"
              />
            </label>
          </div>
          <div className="mt-3 flex items-center gap-2">
            <span className="size-12 shrink-0 rounded-xl ring-1 ring-black/10" style={{ background: color }} aria-hidden />
            <input
              aria-label="Hex colour"
              className={cn(inputCls, "font-mono uppercase")}
              value={hexDraft}
              maxLength={7}
              onChange={(e) => {
                const v = e.target.value.startsWith("#") ? e.target.value : `#${e.target.value}`;
                setHexDraft(v.toUpperCase());
                if (/^#[0-9a-fA-F]{6}$/.test(v)) set("primaryColor", v.toUpperCase());
              }}
            />
          </div>
        </Field>
      </SettingsGroup>

      <SettingsGroup label="Style">
        <Field label="Fonts">
          <div className="grid grid-cols-2 gap-2.5">
            {(Object.keys(FONT_STYLES) as FontStyle[]).map((f) => (
              <ChoiceCard key={f} selected={state.brand.font === f} onClick={() => setKit("font", f)} label={`${FONT_STYLES[f].label} fonts`}>
                <span className="text-[28px] leading-none font-bold text-ink" style={{ fontFamily: HEADING_FONT[f] }}>
                  Aa
                </span>
                <span className="mt-3 text-sm font-semibold text-ink">{FONT_STYLES[f].label}</span>
                <span className="text-xs text-slate-500">{FONT_STYLES[f].note}</span>
              </ChoiceCard>
            ))}
          </div>
        </Field>
        <Field label="Corners">
          <div className="grid grid-cols-3 gap-2.5">
            {(Object.keys(CORNER_STYLES) as CornerStyle[]).map((c) => (
              <ChoiceCard key={c} selected={state.brand.corners === c} onClick={() => setKit("corners", c)} label={`${CORNER_STYLES[c].label} corners`}>
                <span className="block h-8 w-full" style={{ background: color, borderRadius: CORNER_STYLES[c].radius }} aria-hidden />
                <span className="mt-2.5 text-sm font-semibold text-ink">{CORNER_STYLES[c].label}</span>
              </ChoiceCard>
            ))}
          </div>
        </Field>
        <Field label="Website background">
          <div className="grid grid-cols-2 gap-2.5">
            {(["light", "dark"] as const).map((m) => (
              <ChoiceCard key={m} selected={state.brand.mode === m} onClick={() => setKit("mode", m)} label={`${m} website`}>
                <span
                  className={cn("flex h-12 items-end gap-1.5 rounded-lg p-2 ring-1", m === "light" ? "bg-white ring-slate-200" : "ring-white/10")}
                  style={m === "dark" ? { background: "#070E1D" } : undefined}
                  aria-hidden
                >
                  <span className="h-2 w-8 rounded-full" style={{ background: color }} />
                  <span className={cn("h-2 w-12 rounded-full", m === "light" ? "bg-slate-200" : "bg-white/15")} />
                </span>
                <span className="mt-2.5 inline-flex items-center gap-1.5 text-sm font-semibold text-ink">
                  {m === "light" ? <Sun className="size-4" aria-hidden /> : <Moon className="size-4" aria-hidden />}
                  {m === "light" ? "Light" : "Dark"}
                </span>
              </ChoiceCard>
            ))}
          </div>
        </Field>
      </SettingsGroup>
    </>
  );

  const kit = state.brand;
  const profileFields = (
    <>
      <SettingsGroup label="About your academy" footer="Used on your website footer, in search results and when your link is shared on WhatsApp.">
        <Field label="Tagline" htmlFor="p-tagline" counter={`${kit.tagline.length}/90`}>
          <input id="p-tagline" className={inputCls} maxLength={90} placeholder="Grade 12 maths, explained step by step" value={kit.tagline} onChange={(e) => setKit("tagline", e.target.value)} />
        </Field>
        <Field label="Short description" htmlFor="p-desc" counter={`${kit.description.length}/400`}>
          <textarea
            id="p-desc"
            rows={4}
            maxLength={400}
            className={cn(inputCls, "h-auto py-3 leading-relaxed")}
            placeholder="Who you teach, what they learn and how classes work."
            value={kit.description}
            onChange={(e) => setKit("description", e.target.value)}
          />
        </Field>
      </SettingsGroup>
      <SettingsGroup label="Contact" footer="Shown in the Contact section and footer of your website. Leave anything empty to hide it.">
        <Field label="WhatsApp number" htmlFor="p-wa">
          <input id="p-wa" inputMode="tel" className={inputCls} placeholder="+260 97 123 4567" value={kit.contact.whatsapp} onChange={(e) => setKit("contact", { ...kit.contact, whatsapp: e.target.value })} />
        </Field>
        <Field label="Email" htmlFor="p-email">
          <input id="p-email" type="email" inputMode="email" className={inputCls} placeholder="hello@youracademy.com" value={kit.contact.email} onChange={(e) => setKit("contact", { ...kit.contact, email: e.target.value })} />
        </Field>
        <Field label="Location" htmlFor="p-loc">
          <input id="p-loc" className={inputCls} placeholder="Lusaka, Zambia" value={kit.contact.location} onChange={(e) => setKit("contact", { ...kit.contact, location: e.target.value })} />
        </Field>
      </SettingsGroup>
      <SettingsGroup label="Social links">
        {SOCIAL_FIELDS.map((f) => (
          <Field key={f.key} label={f.label} htmlFor={`p-${f.key}`}>
            <input
              id={`p-${f.key}`}
              type="url"
              inputMode="url"
              className={inputCls}
              placeholder={f.placeholder}
              value={kit.social[f.key]}
              onChange={(e) => setKit("social", { ...kit.social, [f.key]: e.target.value })}
            />
          </Field>
        ))}
      </SettingsGroup>
    </>
  );

  return (
    <div className={siteFontVariables}>
      {section === "brand" && preview ? (
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
          <div className="lg:order-last">
            <div className="lg:sticky lg:top-24">
              <p className="mb-2.5 px-1 text-[13px] font-semibold text-slate-500">Live preview</p>
              <div className="overflow-hidden rounded-2xl bg-white shadow-[0_24px_48px_-28px_rgb(9_21_43/0.35),0_0_0_1px_rgb(9_21_43/0.06)]">
                <div className="lg:hidden">
                  <ScaledPreview width={390} maxHeight={330}>
                    <SiteRenderer page={preview} ctx={previewCtx} />
                  </ScaledPreview>
                </div>
                <div className="hidden lg:block">
                  <ScaledPreview width={1200} maxHeight={520}>
                    <SiteRenderer page={preview} ctx={previewCtx} />
                  </ScaledPreview>
                </div>
              </div>
              <p className="mt-2.5 px-1 text-[13px] text-slate-500">Your homepage with these settings. Nothing changes for visitors until you save.</p>
            </div>
          </div>
          <div>{brandFields}</div>
        </div>
      ) : section === "brand" ? (
        brandFields
      ) : (
        profileFields
      )}

      {/* Floating save bar: appears only with unsaved changes, sits above the mobile tab bar. */}
      <div
        className={cn(
          "fixed inset-x-0 bottom-[76px] z-[95] flex justify-center px-4 transition-all duration-200 md:bottom-6",
          dirty ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-4 opacity-0",
        )}
        aria-hidden={!dirty}
      >
        <div className="flex w-full max-w-md items-center gap-2 rounded-2xl bg-ink p-2 pl-4 text-white shadow-[0_20px_40px_-12px_rgb(9_21_43/0.55)]">
          <span className="flex-1 text-sm font-medium">Unsaved changes</span>
          <button
            type="button"
            onClick={() => {
              setState(saved);
              setHexDraft(normalizeHex(saved.primaryColor));
            }}
            disabled={pending}
            className="h-10 rounded-xl px-3.5 text-sm font-semibold text-white/75 transition hover:bg-white/10 hover:text-white"
          >
            Discard
          </button>
          <button
            type="button"
            onClick={save}
            disabled={pending}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-white px-4 text-sm font-semibold text-ink transition hover:bg-white/90 disabled:opacity-70"
          >
            {pending ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
            Save
          </button>
        </div>
      </div>
    </div>
  );
}
