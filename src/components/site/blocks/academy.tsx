import { ArrowUpRight, BookOpen, Check, Mail, MapPin, MessageCircle, Radio } from "lucide-react";
import type { BlockProps } from "@/lib/site/blocks";
import { formatStat, hrefFor, isStatShown, type SiteContext, type SiteCourse, type SitePerson } from "@/lib/site/live";
import { initialsFor } from "@/lib/site/brand";
import { cn } from "@/lib/utils";
import { Section, SectionHeading, SiteButton } from "../primitives";

const TZ = "Africa/Lusaka";

// ---------- courses -----------------------------------------------------------------------

function CourseThumb({ course, className }: { course: SiteCourse; className?: string }) {
  return (
    <div className={cn("relative overflow-hidden bg-(--site-primary-soft)", className)}>
      {course.thumbnailUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={course.thumbnailUrl} alt="" className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
      ) : (
        <div
          className="relative flex size-full items-end overflow-hidden p-5"
          style={{ background: "linear-gradient(140deg, var(--site-primary) 0%, var(--site-primary-deep) 100%)" }}
        >
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.12]"
            style={{ backgroundImage: "linear-gradient(white 1px, transparent 1px), linear-gradient(90deg, white 1px, transparent 1px)", backgroundSize: "28px 28px" }}
            aria-hidden
          />
          <div className="pointer-events-none absolute -top-1/3 -right-1/4 size-3/4 rounded-full bg-white/20 blur-2xl" aria-hidden />
          <span className="cs-site-heading pointer-events-none absolute -right-2 -bottom-6 text-[7rem] leading-none font-bold text-white/10 select-none" aria-hidden>
            {course.title.trim()[0]?.toUpperCase()}
          </span>
          <BookOpen className="relative size-7 text-(--site-on-primary) opacity-90" aria-hidden />
        </div>
      )}
    </div>
  );
}

function CourseCard({ course, ctx, featured }: { course: SiteCourse; ctx: SiteContext; featured?: boolean }) {
  return (
    <a
      href={`/academy/${ctx.academy.slug}/courses/${course.slug}`}
      className={cn(
        "group flex flex-col overflow-hidden rounded-(--site-radius) bg-(--site-card) ring-1 ring-(--site-line) transition-[box-shadow,transform] duration-300 hover:-translate-y-0.5 hover:shadow-[0_24px_48px_-28px_rgb(9_21_43/0.35)]",
        featured && "@3xl:col-span-2 @3xl:flex-row",
      )}
    >
      <CourseThumb course={course} className={cn("aspect-[16/10]", featured && "@3xl:aspect-auto @3xl:w-1/2")} />
      <div className={cn("flex flex-1 flex-col p-5", featured && "@3xl:p-8")}>
        <div className="mb-3 flex flex-wrap items-center gap-2 text-xs font-medium text-(--site-muted)">
          {course.level ? <span className="capitalize">{course.level}</span> : null}
          {course.level && course.lessonCount > 0 ? <span aria-hidden>·</span> : null}
          {course.lessonCount > 0 ? <span>{course.lessonCount} lessons</span> : null}
        </div>
        <h3 className={cn("cs-site-heading text-lg leading-snug font-bold tracking-tight", featured && "@3xl:text-2xl")}>{course.title}</h3>
        {course.description ? (
          <p className={cn("mt-2 line-clamp-2 text-sm leading-relaxed text-(--site-muted)", featured && "@3xl:line-clamp-4")}>
            {course.description}
          </p>
        ) : null}
        <div className="mt-auto flex items-center justify-between pt-5">
          <span
            className={cn(
              "rounded-full px-3 py-1 text-xs font-semibold",
              course.isFree ? "bg-(--site-primary-soft) text-(--site-primary)" : "bg-(--site-bg-alt) text-(--site-ink)",
            )}
          >
            {course.priceLabel}
          </span>
          <ArrowUpRight className="size-5 text-(--site-muted) transition-colors group-hover:text-(--site-primary)" aria-hidden />
        </div>
      </div>
    </a>
  );
}

export function CoursesBlock({ props: p, ctx }: { props: BlockProps<"courses">; ctx: SiteContext }) {
  const pool =
    p.mode === "picked"
      ? p.courseIds.map((id) => ctx.courses.find((c) => c.id === id)).filter((c): c is SiteCourse => Boolean(c))
      : ctx.courses;
  const courses = pool.slice(0, p.limit);
  const more = ctx.courses.length > courses.length;
  return (
    <Section tone={p.tone} id="courses">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <SectionHeading title={p.title} subtitle={p.subtitle} />
        {more ? (
          <a href={`/academy/${ctx.academy.slug}/courses`} className="mb-10 text-sm font-semibold text-(--site-primary) hover:underline @2xl:mb-14">
            All courses →
          </a>
        ) : null}
      </div>
      {p.variant === "list" ? (
        <div className="divide-y divide-(--site-line) overflow-hidden rounded-(--site-radius) bg-(--site-card) ring-1 ring-(--site-line)">
          {courses.map((c) => (
            <a key={c.id} href={`/academy/${ctx.academy.slug}/courses/${c.slug}`} className="group flex items-center gap-4 p-4 transition-colors hover:bg-(--site-bg-alt) @2xl:p-5">
              <CourseThumb course={c} className="size-16 shrink-0 rounded-[calc(var(--site-radius)*0.7)]" />
              <div className="min-w-0 flex-1">
                <p className="cs-site-heading truncate font-bold">{c.title}</p>
                <p className="mt-0.5 text-sm text-(--site-muted)">
                  {c.lessonCount > 0 ? `${c.lessonCount} lessons · ` : ""}
                  {c.priceLabel}
                </p>
              </div>
              <ArrowUpRight className="size-5 shrink-0 text-(--site-muted) group-hover:text-(--site-primary)" aria-hidden />
            </a>
          ))}
        </div>
      ) : (
        <div className="grid gap-5 @2xl:grid-cols-2 @4xl:grid-cols-3">
          {courses.map((c, i) => (
            <CourseCard key={c.id} course={c} ctx={ctx} featured={p.variant === "featured" && i === 0} />
          ))}
        </div>
      )}
    </Section>
  );
}

// ---------- stats -------------------------------------------------------------------------

const STAT_LABELS: Record<string, string> = {
  students: "Students",
  courses: "Courses",
  lessons: "Lessons completed",
  certificates: "Certificates earned",
  classes: "Live classes held",
};

export function StatsBlock({ props: p, ctx }: { props: BlockProps<"stats">; ctx: SiteContext }) {
  const items = p.show
    .filter((k) => isStatShown(k, ctx.stats))
    .map((k) => ({ key: k, value: formatStat(ctx.stats[k]), label: STAT_LABELS[k]! }));
  if (items.length === 0) return null;
  return (
    <Section tone={p.tone} className="py-12 @2xl:py-16">
      {p.title ? <SectionHeading title={p.title} align="center" /> : null}
      {p.variant === "cards" ? (
        <div className={cn("grid gap-4", items.length > 1 && "grid-cols-2", items.length === 3 && "@3xl:grid-cols-3", items.length === 4 && "@3xl:grid-cols-4")}>
          {items.map((s) => (
            <div key={s.key} className="rounded-(--site-radius) bg-(--site-card) p-6 ring-1 ring-(--site-line)">
              <p className="cs-site-heading text-4xl font-bold tracking-tight text-(--site-primary) tabular-nums @2xl:text-5xl">{s.value}</p>
              <p className="mt-2 text-sm text-(--site-muted)">{s.label}</p>
            </div>
          ))}
        </div>
      ) : (
        <dl className="grid grid-cols-2 gap-y-8 @3xl:flex @3xl:justify-around">
          {items.map((s) => (
            <div key={s.key} className="text-center">
              <dt className="sr-only">{s.label}</dt>
              <dd className="cs-site-heading text-4xl font-bold tracking-tight tabular-nums @2xl:text-5xl">{s.value}</dd>
              <dd className="mt-2 text-sm text-(--site-muted)">{s.label}</dd>
            </div>
          ))}
        </dl>
      )}
    </Section>
  );
}

// ---------- instructor --------------------------------------------------------------------

function Portrait({ person, className }: { person: SitePerson; className?: string }) {
  return person.avatarUrl ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={person.avatarUrl} alt={person.name} className={cn("object-cover", className)} />
  ) : (
    <div className={cn("grid place-items-center bg-(--site-primary-soft) font-bold text-(--site-primary)", className)} aria-hidden>
      <span className="cs-site-heading text-[clamp(1.25rem,6cqi,3rem)]">{initialsFor(person.name)}</span>
    </div>
  );
}

export function InstructorBlock({ props: p, ctx }: { props: BlockProps<"instructor">; ctx: SiteContext }) {
  if (p.variant === "team") {
    const team = ctx.team.length > 0 ? ctx.team : ctx.owner ? [ctx.owner] : [];
    if (team.length === 0) return null;
    return (
      <Section tone={p.tone}>
        <SectionHeading title={p.title} />
        <div className="grid grid-cols-2 gap-5 @3xl:grid-cols-3 @5xl:grid-cols-4">
          {team.map((t, i) => (
            <div key={i} className="group">
              <Portrait person={t} className="aspect-[4/5] w-full rounded-(--site-radius)" />
              <p className="cs-site-heading mt-4 font-bold">{t.name}</p>
              <p className="text-sm text-(--site-muted)">{t.role}</p>
            </div>
          ))}
        </div>
      </Section>
    );
  }

  const fallback = ctx.owner;
  const person: SitePerson = {
    name: p.name || fallback?.name || ctx.academy.name,
    role: p.role || (p.name ? "" : fallback?.role ?? ""),
    bio: p.bio || (p.name ? "" : fallback?.bio ?? ""),
    avatarUrl: p.photo || (p.name ? null : fallback?.avatarUrl ?? null),
  };
  const highlights = p.highlights.filter((h) => h.text);
  return (
    <Section tone={p.tone}>
      <div className="grid items-center gap-10 @3xl:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] @3xl:gap-16">
        <div className={cn("relative mx-auto w-full", person.avatarUrl ? "max-w-sm" : "max-w-[260px] @3xl:mr-0")}>
          <div className="absolute inset-0 translate-x-3 translate-y-3 rounded-(--site-radius) bg-(--site-primary) opacity-15" aria-hidden />
          <Portrait
            person={person}
            className={cn("relative w-full rounded-(--site-radius)", person.avatarUrl ? "aspect-[4/5]" : "aspect-square")}
          />
        </div>
        <div>
          {p.title ? <p className="mb-3 text-sm font-semibold text-(--site-primary)">{p.title}</p> : null}
          <h2 className="cs-site-heading text-[32px] leading-[1.05] font-bold tracking-[-0.03em] @2xl:text-[44px]">{person.name}</h2>
          {person.role ? <p className="mt-2 text-(--site-muted)">{person.role}</p> : null}
          {person.bio ? <p className="mt-6 text-pretty whitespace-pre-line text-lg leading-relaxed">{person.bio}</p> : null}
          {highlights.length > 0 ? (
            <ul className="mt-8 grid gap-3 @xl:grid-cols-2">
              {highlights.map((h, i) => (
                <li key={i} className="flex items-start gap-3 text-sm font-medium">
                  <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-(--site-primary) text-(--site-on-primary)">
                    <Check className="size-3" aria-hidden />
                  </span>
                  {h.text}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </div>
    </Section>
  );
}

// ---------- live classes ------------------------------------------------------------------

function dateParts(iso: string) {
  const d = new Date(iso);
  const fmt = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-GB", { timeZone: TZ, ...o }).format(d);
  return { day: fmt({ day: "numeric" }), month: fmt({ month: "short" }), weekday: fmt({ weekday: "short" }), time: fmt({ hour: "2-digit", minute: "2-digit", hour12: false }) };
}

export function LiveBlock({ props: p, ctx }: { props: BlockProps<"live">; ctx: SiteContext }) {
  const sessions = ctx.schedules.slice(0, p.limit);
  if (sessions.length === 0) return null;
  return (
    <Section tone={p.tone}>
      <SectionHeading title={p.title} subtitle={p.subtitle} />
      <div className={cn(p.variant === "cards" ? "grid gap-4 @2xl:grid-cols-2" : "divide-y divide-(--site-line) overflow-hidden rounded-(--site-radius) bg-(--site-card) ring-1 ring-(--site-line)")}>
        {sessions.map((s) => {
          const d = dateParts(s.startsAt);
          const end = dateParts(s.endsAt);
          return (
            <div
              key={s.id}
              className={cn("flex items-center gap-4 p-4 @2xl:gap-5 @2xl:p-5", p.variant === "cards" && "rounded-(--site-radius) bg-(--site-card) ring-1 ring-(--site-line)")}
            >
              <div className="flex w-14 shrink-0 flex-col items-center rounded-[calc(var(--site-radius)*0.7)] bg-(--site-primary-soft) py-2 text-(--site-primary)">
                <span className="text-[11px] font-semibold uppercase">{d.month}</span>
                <span className="cs-site-heading text-2xl leading-none font-bold tabular-nums">{d.day}</span>
              </div>
              <div className="min-w-0 flex-1">
                <p className="cs-site-heading font-bold leading-snug">{s.title}</p>
                <p className="mt-1 text-sm text-(--site-muted) tabular-nums">
                  {d.weekday} · {d.time}–{end.time}
                </p>
              </div>
              <span className="hidden shrink-0 items-center gap-1.5 rounded-full bg-(--site-bg-alt) px-2.5 py-1 text-xs font-semibold @md:inline-flex">
                <Radio className="size-3.5 text-(--site-primary)" aria-hidden /> Live
              </span>
            </div>
          );
        })}
      </div>
      <p className="mt-4 text-sm text-(--site-muted)">Times shown in Lusaka time (CAT).</p>
    </Section>
  );
}

// ---------- pricing -----------------------------------------------------------------------

export function PricingBlock({ props: p, ctx }: { props: BlockProps<"pricing">; ctx: SiteContext }) {
  const plans =
    p.source === "plans"
      ? p.plans.filter((x) => x.name).map((x) => ({
          name: x.name,
          price: x.price,
          period: x.period,
          features: x.features.split("\n").map((f) => f.trim()).filter(Boolean),
          highlight: x.highlight,
          label: x.buttonLabel || "Get started",
          href: hrefFor(ctx, "join"),
        }))
      : ctx.courses.slice(0, 6).map((c) => ({
          name: c.title,
          price: c.priceLabel,
          period: "",
          features: [c.lessonCount > 0 ? `${c.lessonCount} lessons` : "", c.level ? `${c.level[0]!.toUpperCase()}${c.level.slice(1)} level` : ""].filter(Boolean),
          highlight: false,
          label: "View course",
          href: `/academy/${ctx.academy.slug}/courses/${c.slug}`,
        }));
  if (plans.length === 0) return null;
  return (
    <Section tone={p.tone}>
      <SectionHeading title={p.title} subtitle={p.subtitle} align="center" />
      <div className={cn("mx-auto grid gap-5", plans.length > 1 && "@2xl:grid-cols-2", plans.length > 2 && "@4xl:grid-cols-3", p.variant === "compact" && "max-w-4xl")}>
        {plans.map((plan, i) => (
          <div
            key={i}
            className={cn(
              "relative flex flex-col rounded-(--site-radius) bg-(--site-card) p-6 ring-1 ring-(--site-line) @2xl:p-8",
              plan.highlight && "ring-2 ring-(--site-primary) shadow-[0_30px_60px_-36px_var(--site-primary)]",
            )}
          >
            {plan.highlight ? (
              <span className="absolute -top-3 left-6 rounded-full bg-(--site-primary) px-3 py-1 text-xs font-semibold text-(--site-on-primary)">Most popular</span>
            ) : null}
            <p className="cs-site-heading font-bold">{plan.name}</p>
            <p className="mt-4 flex items-baseline gap-1.5">
              <span className="cs-site-heading text-4xl font-bold tracking-tight">{plan.price}</span>
              {plan.period ? <span className="text-sm text-(--site-muted)">/ {plan.period}</span> : null}
            </p>
            {plan.features.length > 0 ? (
              <ul className="mt-6 space-y-3 text-sm">
                {plan.features.map((f, j) => (
                  <li key={j} className="flex gap-2.5">
                    <Check className="mt-0.5 size-4 shrink-0 text-(--site-primary)" aria-hidden />
                    {f}
                  </li>
                ))}
              </ul>
            ) : null}
            <div className="mt-auto pt-8">
              <SiteButton href={plan.href} variant={plan.highlight ? "primary" : "secondary"} className="w-full">
                {plan.label}
              </SiteButton>
            </div>
          </div>
        ))}
      </div>
    </Section>
  );
}

// ---------- contact -----------------------------------------------------------------------

export function ContactBlock({ props: p, ctx }: { props: BlockProps<"contact">; ctx: SiteContext }) {
  const c = ctx.brand.contact;
  const wa = c.whatsapp.replace(/[^0-9]/g, "");
  const items = [
    c.whatsapp && { icon: MessageCircle, label: "WhatsApp", value: c.whatsapp, href: `https://wa.me/${wa}` },
    c.email && { icon: Mail, label: "Email", value: c.email, href: `mailto:${c.email}` },
    c.location && { icon: MapPin, label: "Location", value: c.location, href: "" },
  ].filter(Boolean) as { icon: typeof Mail; label: string; value: string; href: string }[];
  if (items.length === 0) return null;
  const cards = (
    <div className={cn("grid gap-4", p.variant === "cards" && items.length === 2 && "@2xl:grid-cols-2", p.variant === "cards" && items.length === 3 && "@2xl:grid-cols-3")}>
      {items.map((it) => {
        const inner = (
          <>
            <span className="grid size-11 shrink-0 place-items-center rounded-[calc(var(--site-radius)*0.7)] bg-(--site-primary-soft) text-(--site-primary)">
              <it.icon className="size-5" aria-hidden />
            </span>
            <span className="min-w-0">
              <span className="block text-sm text-(--site-muted)">{it.label}</span>
              <span className="block truncate font-semibold">{it.value}</span>
            </span>
          </>
        );
        const cls = "flex items-center gap-4 rounded-(--site-radius) bg-(--site-card) p-5 ring-1 ring-(--site-line) transition-colors";
        return it.href ? (
          <a key={it.label} href={it.href} target={it.href.startsWith("https") ? "_blank" : undefined} rel="noopener noreferrer" className={cn(cls, "hover:ring-(--site-primary)")}>
            {inner}
          </a>
        ) : (
          <div key={it.label} className={cls}>
            {inner}
          </div>
        );
      })}
    </div>
  );
  return (
    <Section tone={p.tone} id="contact">
      {p.variant === "split" ? (
        <div className="grid gap-10 @3xl:grid-cols-2 @3xl:items-center">
          <SectionHeading title={p.title} subtitle={p.subtitle} className="mb-0 @2xl:mb-0" />
          {cards}
        </div>
      ) : (
        <>
          <SectionHeading title={p.title} subtitle={p.subtitle} />
          {cards}
        </>
      )}
    </Section>
  );
}

