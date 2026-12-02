import { ArrowRight, BookOpen, PlayCircle } from "lucide-react";
import type { BlockProps } from "@/lib/site/blocks";
import { formatStat, hrefFor, MIN_PUBLIC_STAT, type SiteContext } from "@/lib/site/live";
import { cn } from "@/lib/utils";
import { SiteButton } from "../primitives";

type Props = { props: BlockProps<"hero">; ctx: SiteContext };

function Buttons({ props: p, ctx, inverse }: Props & { inverse?: boolean }) {
  if (!p.primaryLabel && !p.secondaryLabel) return null;
  return (
    <div className="mt-8 flex flex-wrap gap-3">
      {p.primaryLabel ? (
        <SiteButton href={hrefFor(ctx, p.primaryAction, p.primaryLink)} size="lg" variant={inverse ? "inverse" : "primary"}>
          {p.primaryLabel}
          <ArrowRight className="size-4 transition-transform duration-200 group-hover/btn:translate-x-0.5" aria-hidden />
        </SiteButton>
      ) : null}
      {p.secondaryLabel ? (
        <SiteButton href={hrefFor(ctx, p.secondaryAction, p.secondaryLink)} size="lg" variant={inverse ? "ghostInverse" : "secondary"}>
          {p.secondaryLabel}
        </SiteButton>
      ) : null}
    </div>
  );
}

function Proof({ ctx, inverse }: { ctx: SiteContext; inverse?: boolean }) {
  const { students, courses } = ctx.stats;
  const parts: string[] = [];
  if (students >= MIN_PUBLIC_STAT) parts.push(`${formatStat(students)} students learning`);
  if (courses >= 2) parts.push(`${courses} courses`);
  if (parts.length === 0) return null;
  const initials = ctx.team.slice(0, 3).map((t) => t.name.trim()[0]?.toUpperCase() ?? "");
  return (
    <div className={cn("mt-8 flex items-center gap-3 text-sm", inverse ? "text-white/80" : "text-(--site-muted)")}>
      {initials.length > 0 ? (
        <div className="flex -space-x-2" aria-hidden>
          {initials.map((l, i) => (
            <span
              key={i}
              className={cn(
                "grid size-8 place-items-center rounded-full text-xs font-bold ring-2",
                inverse ? "bg-white/15 text-white ring-white/20" : "bg-(--site-primary-soft) text-(--site-primary) ring-(--site-bg)",
              )}
            >
              {l}
            </span>
          ))}
        </div>
      ) : null}
      <span>{parts.join(" · ")}</span>
    </div>
  );
}

const TITLE = "cs-site-heading text-balance font-bold tracking-[-0.035em] leading-[1.02]";

/** When there is no photo: the academy's real courses, stacked like cards on a desk. */
function CourseStack({ ctx }: { ctx: SiteContext }) {
  const cards = ctx.courses.slice(0, 3);
  if (cards.length === 0) {
    return (
      <div className="relative aspect-[5/4] w-full overflow-hidden rounded-[calc(var(--site-radius)*1.5)] bg-(--site-primary-soft)">
        <div className="absolute -top-1/4 -right-1/4 size-3/4 rounded-full bg-(--site-primary) opacity-25 blur-3xl" />
        <div className="absolute inset-x-[12%] top-[18%] bottom-[18%] rounded-(--site-radius) bg-(--site-card) shadow-[0_30px_60px_-30px_rgb(9_21_43/0.45)] ring-1 ring-(--site-line)">
          <div className="flex h-full flex-col justify-between p-6">
            <span className="grid size-11 place-items-center rounded-(--site-radius) bg-(--site-primary) text-(--site-on-primary)">
              <BookOpen className="size-5" aria-hidden />
            </span>
            <div className="space-y-2.5" aria-hidden>
              <div className="h-3 w-3/4 rounded-full bg-(--site-line)" />
              <div className="h-3 w-1/2 rounded-full bg-(--site-line)" />
              <div className="mt-5 h-2 w-full overflow-hidden rounded-full bg-(--site-bg-alt)">
                <div className="h-full w-2/3 rounded-full bg-(--site-primary)" />
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }
  return (
    <div className="relative aspect-[5/4] w-full">
      <div className="absolute inset-0 rounded-[calc(var(--site-radius)*1.5)] bg-(--site-primary-soft)" />
      <div className="absolute -top-[10%] right-[5%] size-1/2 rounded-full bg-(--site-primary) opacity-20 blur-3xl" />
      {cards.map((c, i) => (
        <div
          key={c.id}
          className="absolute overflow-hidden rounded-(--site-radius) bg-(--site-card) shadow-[0_24px_50px_-24px_rgb(9_21_43/0.45)] ring-1 ring-(--site-line)"
          style={{
            left: `${8 + i * 6}%`,
            right: `${20 - i * 6}%`,
            top: `${14 + i * 24}%`,
            transform: `rotate(${(i - 1) * 2}deg)`,
            zIndex: i,
          }}
        >
          <div className="flex items-center gap-3 p-3.5">
            <div
              className="size-12 shrink-0 rounded-[calc(var(--site-radius)*0.7)] bg-cover bg-center"
              style={
                c.thumbnailUrl
                  ? { backgroundImage: `url("${c.thumbnailUrl}")` }
                  : { background: "linear-gradient(135deg, var(--site-primary), var(--site-primary-deep))" }
              }
            />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-(--site-ink)">{c.title}</p>
              <p className="text-xs text-(--site-muted)">
                {c.lessonCount > 0 ? `${c.lessonCount} lessons · ` : ""}
                {c.priceLabel}
              </p>
            </div>
            <PlayCircle className="ml-auto size-5 shrink-0 text-(--site-primary)" aria-hidden />
          </div>
        </div>
      ))}
    </div>
  );
}

export function HeroBlock({ props: p, ctx }: Props) {
  if (p.variant === "band" || (p.variant === "photo" && !p.image)) {
    return (
      <section className="relative overflow-hidden bg-(--site-primary-deep) px-5 py-20 text-white @2xl:px-8 @2xl:py-32">
        <div
          className="pointer-events-none absolute inset-0 opacity-90"
          style={{
            background:
              "radial-gradient(60% 80% at 15% 0%, color-mix(in oklab, var(--site-primary) 85%, white 0%) 0%, transparent 60%), radial-gradient(50% 60% at 100% 100%, color-mix(in oklab, var(--site-primary) 60%, transparent) 0%, transparent 70%)",
          }}
          aria-hidden
        />
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{ backgroundImage: "linear-gradient(white 1px, transparent 1px), linear-gradient(90deg, white 1px, transparent 1px)", backgroundSize: "56px 56px" }}
          aria-hidden
        />
        <div className="relative mx-auto max-w-4xl text-center">
          <h1 className={cn(TITLE, "text-[40px] text-white @2xl:text-[64px]")}>{p.title}</h1>
          {p.subtitle ? <p className="mx-auto mt-6 max-w-2xl text-pretty text-lg leading-relaxed text-white/80 @2xl:text-xl">{p.subtitle}</p> : null}
          <div className="flex justify-center">
            <Buttons props={p} ctx={ctx} inverse />
          </div>
          {p.showProof ? (
            <div className="flex justify-center">
              <Proof ctx={ctx} inverse />
            </div>
          ) : null}
        </div>
      </section>
    );
  }

  if (p.variant === "photo") {
    return (
      <section className="relative isolate overflow-hidden px-5 py-24 text-white @2xl:px-8 @2xl:py-36">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={p.image} alt="" className="absolute inset-0 -z-20 size-full object-cover" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[rgb(5_13_32/0.88)] via-[rgb(5_13_32/0.6)] to-[rgb(5_13_32/0.2)]" />
        <div className="mx-auto max-w-6xl">
          <div className="max-w-2xl">
            <h1 className={cn(TITLE, "text-[40px] text-white @2xl:text-[60px]")}>{p.title}</h1>
            {p.subtitle ? <p className="mt-6 text-pretty text-lg leading-relaxed text-white/80">{p.subtitle}</p> : null}
            <Buttons props={p} ctx={ctx} inverse />
            {p.showProof ? <Proof ctx={ctx} inverse /> : null}
          </div>
        </div>
      </section>
    );
  }

  if (p.variant === "centered") {
    return (
      <section className="relative overflow-hidden px-5 pt-20 pb-16 @2xl:px-8 @2xl:pt-32 @2xl:pb-24">
        <div
          className="pointer-events-none absolute inset-x-0 -top-40 mx-auto h-96 max-w-3xl rounded-full bg-(--site-primary) opacity-[0.14] blur-3xl"
          aria-hidden
        />
        <div className="relative mx-auto max-w-3xl text-center">
          <h1 className={cn(TITLE, "text-[40px] @2xl:text-[64px]")}>{p.title}</h1>
          {p.subtitle ? <p className="mx-auto mt-6 max-w-2xl text-pretty text-lg leading-relaxed text-(--site-muted) @2xl:text-xl">{p.subtitle}</p> : null}
          <div className="flex justify-center">
            <Buttons props={p} ctx={ctx} />
          </div>
          {p.showProof ? (
            <div className="flex justify-center">
              <Proof ctx={ctx} />
            </div>
          ) : null}
        </div>
      </section>
    );
  }

  // split
  return (
    <section className="relative overflow-hidden px-5 pt-12 pb-16 @2xl:px-8 @4xl:pt-20 @4xl:pb-24">
      <div className="pointer-events-none absolute -top-48 -left-40 size-[36rem] rounded-full bg-(--site-primary) opacity-[0.1] blur-3xl" aria-hidden />
      <div className="relative mx-auto grid max-w-6xl items-center gap-12 @4xl:grid-cols-[1.05fr_1fr] @4xl:gap-16">
        <div>
          <h1 className={cn(TITLE, "text-[40px] @2xl:text-[56px] @5xl:text-[64px]")}>{p.title}</h1>
          {p.subtitle ? <p className="mt-6 max-w-xl text-pretty text-lg leading-relaxed text-(--site-muted)">{p.subtitle}</p> : null}
          <Buttons props={p} ctx={ctx} />
          {p.showProof ? <Proof ctx={ctx} /> : null}
        </div>
        {p.image ? (
          <div className="relative">
            <div className="absolute -inset-3 -z-0 rounded-[calc(var(--site-radius)*1.6)] bg-(--site-primary-soft)" aria-hidden />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={p.image}
              alt=""
              className="relative aspect-[5/4] w-full rounded-[calc(var(--site-radius)*1.4)] object-cover shadow-[0_40px_80px_-40px_rgb(9_21_43/0.5)]"
            />
          </div>
        ) : (
          <CourseStack ctx={ctx} />
        )}
      </div>
    </section>
  );
}
