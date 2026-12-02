import type { CSSProperties, ReactNode } from "react";
import { ChevronDown, Menu } from "lucide-react";
import type { AnyBlock, PageData } from "@/lib/site/blocks";
import { BLOCKS } from "@/lib/site/blocks";
import { initialsFor, siteTheme, siteThemeVars, type SocialKey } from "@/lib/site/brand";
import { hrefFor, type SiteContext } from "@/lib/site/live";
import { emptyReason } from "@/lib/site/visibility";
import { BRAND } from "@/lib/brand";
import { cn } from "@/lib/utils";
import { siteFontVariables } from "./fonts";
import { EditorEmpty, SiteButton, SocialIcon } from "./primitives";
import { HeroBlock } from "./blocks/hero";
import { ContactBlock, CoursesBlock, InstructorBlock, LiveBlock, PricingBlock, StatsBlock } from "./blocks/academy";
import {
  CtaBlock,
  FaqBlock,
  FeaturesBlock,
  GalleryBlock,
  ImageTextBlock,
  LogosBlock,
  TestimonialsBlock,
  TextBlock,
  VideoBlock,
} from "./blocks/content";

export type EditorHooks = {
  selectedId: string | null;
  onSelect: (id: string) => void;
};

function renderBlock(block: AnyBlock, ctx: SiteContext, editor: boolean): ReactNode {
  switch (block.type) {
    case "hero":
      return <HeroBlock props={block.props} ctx={ctx} />;
    case "courses":
      return <CoursesBlock props={block.props} ctx={ctx} />;
    case "stats":
      return <StatsBlock props={block.props} ctx={ctx} />;
    case "instructor":
      return <InstructorBlock props={block.props} ctx={ctx} />;
    case "live":
      return <LiveBlock props={block.props} ctx={ctx} />;
    case "pricing":
      return <PricingBlock props={block.props} ctx={ctx} />;
    case "features":
      return <FeaturesBlock props={block.props} />;
    case "imageText":
      return <ImageTextBlock props={block.props} ctx={ctx} />;
    case "testimonials":
      return <TestimonialsBlock props={block.props} />;
    case "faq":
      return <FaqBlock props={block.props} />;
    case "cta":
      return <CtaBlock props={block.props} ctx={ctx} />;
    case "contact":
      return <ContactBlock props={block.props} ctx={ctx} />;
    case "video":
      return <VideoBlock props={block.props} editor={editor} />;
    case "gallery":
      return <GalleryBlock props={block.props} />;
    case "logos":
      return <LogosBlock props={block.props} />;
    case "text":
      return <TextBlock props={block.props} />;
    default:
      return null;
  }
}

function Mark({ ctx, size = "md" }: { ctx: SiteContext; size?: "md" | "lg" }) {
  const cls = size === "lg" ? "size-11" : "size-9";
  if (ctx.academy.logoUrl) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={ctx.academy.logoUrl} alt="" className={cn(cls, "rounded-[calc(var(--site-radius)*0.6)] object-contain")} />;
  }
  return (
    <span className={cn(cls, "cs-site-heading grid place-items-center rounded-[calc(var(--site-radius)*0.6)] bg-(--site-primary) text-sm font-bold text-(--site-on-primary)")}>
      {initialsFor(ctx.academy.name)}
    </span>
  );
}

function SiteHeader({ ctx, currentSlug }: { ctx: SiteContext; currentSlug: string }) {
  const base = `/academy/${ctx.academy.slug}`;
  const links = [
    { href: base, label: "Home", active: currentSlug === "" },
    ...ctx.pages.filter((p) => p.slug).map((p) => ({ href: `${base}/${p.slug}`, label: p.title, active: currentSlug === p.slug })),
    { href: `${base}/courses`, label: "Courses", active: false },
  ];
  const { viewer } = ctx;
  const account = viewer.isStaff
    ? { href: `${base}/admin`, label: "Admin" }
    : viewer.isMember
      ? { href: `${base}/classroom`, label: "My classroom" }
      : null;
  return (
    <header className="sticky top-0 z-30 border-b border-(--site-line) bg-[color-mix(in_oklab,var(--site-bg)_82%,transparent)] backdrop-blur-xl backdrop-saturate-150">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-5 @2xl:px-8">
        <a href={base} className="flex min-w-0 items-center gap-2.5">
          <Mark ctx={ctx} />
          <span className="cs-site-heading truncate text-[15px] font-bold tracking-tight">{ctx.academy.name}</span>
        </a>
        <nav aria-label="Main" className="hidden items-center gap-1 @3xl:flex">
          {links.map((l) => (
            <a
              key={l.href}
              href={l.href}
              aria-current={l.active ? "page" : undefined}
              className={cn(
                "rounded-full px-3 py-1.5 text-sm font-medium text-(--site-muted) transition-colors hover:text-(--site-ink)",
                l.active && "bg-(--site-bg-alt) text-(--site-ink)",
              )}
            >
              {l.label}
            </a>
          ))}
        </nav>
        <div className="ml-auto hidden items-center gap-2 @3xl:flex">
          {account ? (
            <SiteButton href={account.href} variant="secondary">
              {account.label}
            </SiteButton>
          ) : (
            <>
              <a href={hrefFor(ctx, "signin")} className="px-3 text-sm font-semibold text-(--site-muted) hover:text-(--site-ink)">
                Sign in
              </a>
              <SiteButton href={hrefFor(ctx, "join")}>Join</SiteButton>
            </>
          )}
        </div>
        <details className="group relative ml-auto @3xl:hidden">
          <summary
            aria-label="Menu"
            className="grid size-10 cursor-pointer list-none place-items-center rounded-(--site-radius) ring-1 ring-(--site-line) [&::-webkit-details-marker]:hidden"
          >
            <Menu className="size-5" aria-hidden />
          </summary>
          <div className="absolute right-0 mt-2 w-64 overflow-hidden rounded-(--site-radius) bg-(--site-card) p-2 shadow-[0_20px_50px_-20px_rgb(9_21_43/0.4)] ring-1 ring-(--site-line)">
            {links.map((l) => (
              <a key={l.href} href={l.href} className="block rounded-[calc(var(--site-radius)*0.6)] px-3 py-2.5 text-[15px] font-medium hover:bg-(--site-bg-alt)">
                {l.label}
              </a>
            ))}
            <div className="mt-2 grid gap-2 border-t border-(--site-line) p-2 pt-3">
              {account ? (
                <SiteButton href={account.href}>{account.label}</SiteButton>
              ) : (
                <>
                  <SiteButton href={hrefFor(ctx, "join")}>Join the academy</SiteButton>
                  <SiteButton href={hrefFor(ctx, "signin")} variant="secondary">
                    Sign in
                  </SiteButton>
                </>
              )}
            </div>
          </div>
        </details>
      </div>
    </header>
  );
}

const SOCIAL_LABELS: Record<SocialKey, string> = {
  facebook: "Facebook",
  instagram: "Instagram",
  youtube: "YouTube",
  tiktok: "TikTok",
  linkedin: "LinkedIn",
  x: "X",
};

function SiteFooter({ ctx }: { ctx: SiteContext }) {
  const base = `/academy/${ctx.academy.slug}`;
  const social = (Object.keys(SOCIAL_LABELS) as SocialKey[]).filter((k) => ctx.brand.social[k]);
  const { contact } = ctx.brand;
  return (
    <footer className="border-t border-(--site-line) bg-(--site-bg-alt) px-5 pt-14 pb-10 @2xl:px-8">
      <div className="mx-auto grid max-w-6xl gap-10 @3xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)]">
        <div className="max-w-sm">
          <div className="flex items-center gap-2.5">
            <Mark ctx={ctx} />
            <span className="cs-site-heading font-bold">{ctx.academy.name}</span>
          </div>
          {ctx.brand.tagline || ctx.brand.description ? (
            <p className="mt-4 text-sm leading-relaxed text-(--site-muted)">{ctx.brand.tagline || ctx.brand.description}</p>
          ) : null}
          {social.length > 0 ? (
            <div className="mt-5 flex gap-2">
              {social.map((k) => (
                <a
                  key={k}
                  href={ctx.brand.social[k]}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={SOCIAL_LABELS[k]}
                  className="grid size-9 place-items-center rounded-full bg-(--site-card) text-(--site-muted) ring-1 ring-(--site-line) transition-colors hover:text-(--site-primary)"
                >
                  <SocialIcon name={k} className="size-4" />
                </a>
              ))}
            </div>
          ) : null}
        </div>
        <div>
          <p className="text-sm font-semibold">Academy</p>
          <ul className="mt-4 space-y-2.5 text-sm text-(--site-muted)">
            <li><a href={`${base}/courses`} className="hover:text-(--site-ink)">Courses</a></li>
            {ctx.pages.filter((p) => p.slug).map((p) => (
              <li key={p.slug}><a href={`${base}/${p.slug}`} className="hover:text-(--site-ink)">{p.title}</a></li>
            ))}
            <li><a href={hrefFor(ctx, "join")} className="hover:text-(--site-ink)">Join</a></li>
            <li><a href={hrefFor(ctx, "signin")} className="hover:text-(--site-ink)">Sign in</a></li>
          </ul>
        </div>
        {contact.email || contact.whatsapp || contact.location ? (
          <div>
            <p className="text-sm font-semibold">Contact</p>
            <ul className="mt-4 space-y-2.5 text-sm text-(--site-muted)">
              {contact.whatsapp ? <li>WhatsApp {contact.whatsapp}</li> : null}
              {contact.email ? <li><a href={`mailto:${contact.email}`} className="hover:text-(--site-ink)">{contact.email}</a></li> : null}
              {contact.location ? <li>{contact.location}</li> : null}
            </ul>
          </div>
        ) : null}
      </div>
      <div className="mx-auto mt-12 flex max-w-6xl flex-wrap items-center justify-between gap-3 border-t border-(--site-line) pt-6 text-xs text-(--site-muted)">
        <p>© {new Date().getFullYear()} {ctx.academy.name}</p>
        <a href={BRAND.url} className="hover:text-(--site-ink)">Powered by {BRAND.name}</a>
      </div>
    </footer>
  );
}

/**
 * Renders an academy page. Used by the public route (server) and by Site Studio's live preview
 * (client), so both always look identical. Layout responds to its container, not the viewport.
 */
export function SiteRenderer({
  page,
  ctx,
  currentSlug = "",
  editor,
  chrome = true,
}: {
  page: PageData;
  ctx: SiteContext;
  currentSlug?: string;
  editor?: EditorHooks;
  chrome?: boolean;
}) {
  const theme = siteTheme(ctx.academy.primaryColor, ctx.brand);
  const style = siteThemeVars(theme) as CSSProperties;

  return (
    <div
      className={cn(
        siteFontVariables,
        "cs-site @container relative min-h-full bg-(--site-bg) font-[family-name:var(--site-body-font)] text-(--site-ink) antialiased",
        theme.mode === "dark" && "cs-site-darkmode",
      )}
      style={style}
    >
      {chrome ? <SiteHeader ctx={ctx} currentSlug={currentSlug} /> : null}
      <div id="content">
        {page.content.map((block) => {
          if (block.props.hidden) return null;
          const reason = emptyReason(block, ctx);
          if (!editor) {
            if (reason && BLOCKS[block.type].hidesWhenEmpty) return null;
            return <div key={block.props.id}>{renderBlock(block, ctx, false)}</div>;
          }
          const selected = editor.selectedId === block.props.id;
          return (
            <div
              key={block.props.id}
              data-block-id={block.props.id}
              onClick={(e) => {
                e.preventDefault();
                editor.onSelect(block.props.id);
              }}
              className={cn(
                "relative cursor-pointer outline-offset-[-2px] transition-[outline-color] duration-150",
                selected ? "outline-2 outline-(--site-primary) outline-solid" : "outline-2 outline-transparent outline-dashed hover:outline-(--site-primary)/60",
              )}
            >
              {selected ? (
                <span className="absolute top-2 left-2 z-10 rounded-full bg-(--site-primary) px-2.5 py-1 text-[11px] font-semibold text-(--site-on-primary) shadow-sm">
                  {BLOCKS[block.type].label}
                </span>
              ) : null}
              {reason && BLOCKS[block.type].hidesWhenEmpty ? (
                <EditorEmpty label={BLOCKS[block.type].label} reason={reason} />
              ) : (
                renderBlock(block, ctx, true)
              )}
            </div>
          );
        })}
        {editor && page.content.length === 0 ? (
          <div className="grid min-h-[50vh] place-items-center px-6 text-center text-(--site-muted)">
            <div>
              <ChevronDown className="mx-auto size-6" aria-hidden />
              <p className="mt-2 text-sm">Add your first section to start building this page.</p>
            </div>
          </div>
        ) : null}
      </div>
      {chrome ? <SiteFooter ctx={ctx} /> : null}
    </div>
  );
}
