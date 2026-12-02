import { ArrowRight, Plus, Quote } from "lucide-react";
import type { BlockProps } from "@/lib/site/blocks";
import { hrefFor, type SiteContext } from "@/lib/site/live";
import { initialsFor } from "@/lib/site/brand";
import { cn } from "@/lib/utils";
import { FEATURE_ICONS, Section, SectionHeading, SiteButton } from "../primitives";

// ---------- features ----------------------------------------------------------------------

export function FeaturesBlock({ props: p }: { props: BlockProps<"features"> }) {
  const items = p.items.filter((i) => i.title || i.text);
  if (items.length === 0) return null;
  const cols = items.length % 3 === 0 || items.length > 4 ? "@4xl:grid-cols-3" : "@4xl:grid-cols-2";

  if (p.variant === "checklist") {
    return (
      <Section tone={p.tone}>
        <SectionHeading title={p.title} subtitle={p.subtitle} />
        <ul className="grid gap-x-10 gap-y-6 @2xl:grid-cols-2">
          {items.map((it, i) => {
            const Icon = FEATURE_ICONS[it.icon] ?? FEATURE_ICONS.check!;
            return (
              <li key={i} className="flex gap-4 border-t border-(--site-line) pt-6">
                <Icon className="mt-0.5 size-5 shrink-0 text-(--site-primary)" aria-hidden />
                <div>
                  <p className="cs-site-heading font-bold">{it.title}</p>
                  {it.text ? <p className="mt-1 text-sm leading-relaxed text-(--site-muted)">{it.text}</p> : null}
                </div>
              </li>
            );
          })}
        </ul>
      </Section>
    );
  }

  const grid = (
    <div className={cn("grid gap-4 @2xl:grid-cols-2", p.variant === "cards" && cols)}>
      {items.map((it, i) => {
        const Icon = FEATURE_ICONS[it.icon] ?? FEATURE_ICONS.check!;
        return (
          <div key={i} className="rounded-(--site-radius) bg-(--site-card) p-6 ring-1 ring-(--site-line) @2xl:p-7">
            <span className="grid size-11 place-items-center rounded-[calc(var(--site-radius)*0.7)] bg-(--site-primary-soft) text-(--site-primary)">
              <Icon className="size-5" aria-hidden />
            </span>
            <p className="cs-site-heading mt-5 text-lg font-bold tracking-tight">{it.title}</p>
            {it.text ? <p className="mt-2 text-sm leading-relaxed text-(--site-muted)">{it.text}</p> : null}
          </div>
        );
      })}
    </div>
  );

  if (p.variant === "split") {
    return (
      <Section tone={p.tone}>
        <div className="grid gap-10 @4xl:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] @4xl:gap-16">
          <div className="@4xl:sticky @4xl:top-24 @4xl:self-start">
            <SectionHeading title={p.title} subtitle={p.subtitle} className="mb-0 @2xl:mb-0" />
          </div>
          {grid}
        </div>
      </Section>
    );
  }

  return (
    <Section tone={p.tone}>
      <SectionHeading title={p.title} subtitle={p.subtitle} />
      {grid}
    </Section>
  );
}

// ---------- image and text ----------------------------------------------------------------

export function ImageTextBlock({ props: p, ctx }: { props: BlockProps<"imageText">; ctx: SiteContext }) {
  if (!p.title && !p.text) return null;
  const textCol = (
    <div>
      {p.title ? <h2 className="cs-site-heading text-balance text-[28px] leading-[1.1] font-bold tracking-[-0.025em] @2xl:text-[40px]">{p.title}</h2> : null}
      {p.text ? <p className="mt-5 text-pretty whitespace-pre-line text-lg leading-relaxed text-(--site-muted)">{p.text}</p> : null}
      {p.buttonLabel ? (
        <div className="mt-8">
          <SiteButton href={hrefFor(ctx, p.buttonAction, p.buttonLink)}>
            {p.buttonLabel}
            <ArrowRight className="size-4" aria-hidden />
          </SiteButton>
        </div>
      ) : null}
    </div>
  );
  if (!p.image) {
    return (
      <Section tone={p.tone} width="narrow">
        {textCol}
      </Section>
    );
  }
  return (
    <Section tone={p.tone}>
      <div className="grid items-center gap-10 @3xl:grid-cols-2 @3xl:gap-16">
        <div className={cn(p.variant === "imageLeft" ? "@3xl:order-first" : "@3xl:order-last")}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={p.image} alt="" className="aspect-[4/3] w-full rounded-(--site-radius) object-cover shadow-[0_30px_60px_-36px_rgb(9_21_43/0.45)]" />
        </div>
        {textCol}
      </div>
    </Section>
  );
}

// ---------- testimonials ------------------------------------------------------------------

export function TestimonialsBlock({ props: p }: { props: BlockProps<"testimonials"> }) {
  const items = p.items.filter((i) => i.quote && i.name);
  if (items.length === 0) return null;

  const person = (it: (typeof items)[number], large?: boolean) => (
    <div className="flex items-center gap-3">
      {it.photo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={it.photo} alt="" className={cn("rounded-full object-cover", large ? "size-12" : "size-10")} />
      ) : (
        <span className={cn("grid place-items-center rounded-full bg-(--site-primary-soft) text-sm font-bold text-(--site-primary)", large ? "size-12" : "size-10")}>
          {initialsFor(it.name)}
        </span>
      )}
      <div>
        <p className="font-semibold">{it.name}</p>
        {it.detail ? <p className="text-sm text-(--site-muted)">{it.detail}</p> : null}
      </div>
    </div>
  );

  if (p.variant === "spotlight") {
    return (
      <Section tone={p.tone}>
        <SectionHeading title={p.title} align="center" />
        <div className="-mx-5 flex snap-x snap-mandatory gap-5 overflow-x-auto px-5 pb-2 [scrollbar-width:none] @2xl:-mx-8 @2xl:px-8">
          {items.map((it, i) => (
            <figure key={i} className="w-full shrink-0 snap-center rounded-(--site-radius) bg-(--site-card) p-8 ring-1 ring-(--site-line) @2xl:p-12">
              <Quote className="size-8 text-(--site-primary) opacity-80" aria-hidden />
              <blockquote className="cs-site-heading mt-5 text-pretty text-xl leading-snug font-semibold tracking-tight @2xl:text-3xl">
                {it.quote}
              </blockquote>
              <figcaption className="mt-8">{person(it, true)}</figcaption>
            </figure>
          ))}
        </div>
        {items.length > 1 ? <p className="mt-4 text-center text-sm text-(--site-muted)">Swipe for more</p> : null}
      </Section>
    );
  }

  return (
    <Section tone={p.tone}>
      <SectionHeading title={p.title} />
      <div className="columns-1 gap-5 @2xl:columns-2 @4xl:columns-3">
        {items.map((it, i) => (
          <figure key={i} className="mb-5 break-inside-avoid rounded-(--site-radius) bg-(--site-card) p-6 ring-1 ring-(--site-line)">
            <Quote className="size-6 text-(--site-primary) opacity-70" aria-hidden />
            <blockquote className="mt-4 text-pretty leading-relaxed">{it.quote}</blockquote>
            <figcaption className="mt-6">{person(it)}</figcaption>
          </figure>
        ))}
      </div>
    </Section>
  );
}

// ---------- faq ---------------------------------------------------------------------------

export function FaqBlock({ props: p }: { props: BlockProps<"faq"> }) {
  const items = p.items.filter((i) => i.question && i.answer);
  if (items.length === 0) return null;
  const list = (subset: typeof items) => (
    <div className="divide-y divide-(--site-line) border-y border-(--site-line)">
      {subset.map((it, i) => (
        <details key={i} className="group py-5 [&_summary::-webkit-details-marker]:hidden">
          <summary className="flex cursor-pointer list-none items-start justify-between gap-6 font-semibold">
            <span className="text-pretty">{it.question}</span>
            <span className="grid size-7 shrink-0 place-items-center rounded-full bg-(--site-bg-alt) transition-transform duration-200 group-open:rotate-45">
              <Plus className="size-4" aria-hidden />
            </span>
          </summary>
          <p className="mt-3 pr-12 text-pretty whitespace-pre-line leading-relaxed text-(--site-muted)">{it.answer}</p>
        </details>
      ))}
    </div>
  );
  if (p.variant === "columns") {
    const half = Math.ceil(items.length / 2);
    return (
      <Section tone={p.tone}>
        <SectionHeading title={p.title} />
        <div className="grid gap-x-12 @3xl:grid-cols-2">
          {list(items.slice(0, half))}
          {items.length > 1 ? list(items.slice(half)) : null}
        </div>
      </Section>
    );
  }
  return (
    <Section tone={p.tone} width="narrow">
      <SectionHeading title={p.title} align="center" />
      {list(items)}
    </Section>
  );
}

// ---------- call to action ----------------------------------------------------------------

export function CtaBlock({ props: p, ctx }: { props: BlockProps<"cta">; ctx: SiteContext }) {
  const inner = (
    <div className="relative mx-auto max-w-3xl text-center">
      <h2 className="cs-site-heading text-balance text-[32px] leading-[1.05] font-bold tracking-[-0.03em] text-white @2xl:text-[48px]">{p.title}</h2>
      {p.subtitle ? <p className="mx-auto mt-5 max-w-xl text-pretty text-lg text-white/75">{p.subtitle}</p> : null}
      {p.buttonLabel ? (
        <div className="mt-9 flex justify-center">
          <SiteButton href={hrefFor(ctx, p.buttonAction, p.buttonLink)} variant="inverse" size="lg">
            {p.buttonLabel}
            <ArrowRight className="size-4" aria-hidden />
          </SiteButton>
        </div>
      ) : null}
    </div>
  );
  const glow = (
    <div
      className="pointer-events-none absolute inset-0"
      style={{
        background:
          "radial-gradient(70% 90% at 50% 0%, color-mix(in oklab, var(--site-primary) 70%, transparent) 0%, transparent 70%)",
      }}
      aria-hidden
    />
  );
  if (p.variant === "card") {
    return (
      <section className="px-5 py-16 @2xl:px-8 @2xl:py-24">
        <div className="relative mx-auto max-w-6xl overflow-hidden rounded-[calc(var(--site-radius)*1.5)] bg-(--site-primary-deep) px-6 py-16 @2xl:px-16 @2xl:py-20">
          {glow}
          {inner}
        </div>
      </section>
    );
  }
  return (
    <section className="relative overflow-hidden bg-(--site-primary-deep) px-5 py-20 @2xl:px-8 @2xl:py-28">
      {glow}
      {inner}
    </section>
  );
}

// ---------- text --------------------------------------------------------------------------

export function TextBlock({ props: p }: { props: BlockProps<"text"> }) {
  if (!p.title && !p.body) return null;
  return (
    <Section tone={p.tone} width={p.variant === "wide" ? "wide" : "narrow"}>
      {p.title ? <h2 className="cs-site-heading text-balance text-[28px] leading-[1.1] font-bold tracking-[-0.025em] @2xl:text-[36px]">{p.title}</h2> : null}
      {p.body ? (
        <div className={cn("space-y-4 text-pretty text-lg leading-relaxed text-(--site-muted)", p.title && "mt-5", p.variant === "wide" && "@4xl:columns-2 @4xl:gap-12")}>
          {p.body.split(/\n{2,}/).map((para, i) => (
            <p key={i} className="whitespace-pre-line">
              {para}
            </p>
          ))}
        </div>
      ) : null}
    </Section>
  );
}

// ---------- media -------------------------------------------------------------------------

export function VideoBlock({ props: p, editor }: { props: BlockProps<"video">; editor?: boolean }) {
  if (!p.youtube) return null;
  const frame = (
    <div className="relative aspect-video overflow-hidden rounded-(--site-radius) bg-black shadow-[0_30px_60px_-36px_rgb(9_21_43/0.5)] ring-1 ring-(--site-line)">
      {editor ? (
        // In the editor a thumbnail stands in for the player so clicks select the block.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={`https://i.ytimg.com/vi/${p.youtube}/hqdefault.jpg`} alt="" className="size-full object-cover opacity-90" />
      ) : (
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${p.youtube}?rel=0`}
          title={p.title || "Video"}
          loading="lazy"
          allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen"
          referrerPolicy="strict-origin-when-cross-origin"
          className="absolute inset-0 size-full"
        />
      )}
    </div>
  );
  if (p.variant === "beside" && (p.title || p.text)) {
    return (
      <Section tone={p.tone}>
        <div className="grid items-center gap-10 @3xl:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] @3xl:gap-14">
          <SectionHeading title={p.title} subtitle={p.text} className="mb-0 @2xl:mb-0" />
          {frame}
        </div>
      </Section>
    );
  }
  return (
    <Section tone={p.tone}>
      <SectionHeading title={p.title} subtitle={p.text} align="center" />
      <div className="mx-auto max-w-4xl">{frame}</div>
    </Section>
  );
}

export function GalleryBlock({ props: p }: { props: BlockProps<"gallery"> }) {
  const images = p.images.filter((i) => i.url);
  if (images.length === 0) return null;
  return (
    <Section tone={p.tone}>
      <SectionHeading title={p.title} />
      {p.variant === "strip" ? (
        <div className="-mx-5 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-2 [scrollbar-width:none] @2xl:-mx-8 @2xl:px-8">
          {images.map((img, i) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={i} src={img.url} alt={img.alt} className="aspect-[4/5] w-64 shrink-0 snap-start rounded-(--site-radius) object-cover @2xl:w-80" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 @3xl:grid-cols-3 @3xl:gap-4">
          {images.map((img, i) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={i}
              src={img.url}
              alt={img.alt}
              className={cn("aspect-square w-full rounded-(--site-radius) object-cover", i === 0 && images.length > 4 && "@3xl:col-span-2 @3xl:row-span-2 @3xl:aspect-auto @3xl:h-full")}
            />
          ))}
        </div>
      )}
    </Section>
  );
}

export function LogosBlock({ props: p }: { props: BlockProps<"logos"> }) {
  const items = p.items.filter((i) => i.url);
  if (items.length === 0) return null;
  return (
    <Section tone={p.tone} className="py-12 @2xl:py-16">
      {p.title ? <p className="mb-8 text-center text-sm font-medium text-(--site-muted)">{p.title}</p> : null}
      <div className="flex flex-wrap items-center justify-center gap-x-12 gap-y-8">
        {items.map((it, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={i} src={it.url} alt={it.alt} className="h-9 w-auto max-w-[140px] object-contain opacity-70 grayscale transition hover:opacity-100 hover:grayscale-0 @2xl:h-10" />
        ))}
      </div>
    </Section>
  );
}
