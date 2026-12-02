import Link from "next/link";
import type { ReactNode } from "react";
import { ChevronLeft, ChevronRight, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/** Frame for every settings page: back link, title, optional actions. Mobile first. */
export function SettingsShell({
  backHref,
  backLabel = "Settings",
  title,
  description,
  actions,
  children,
  wide = false,
}: {
  backHref?: string;
  backLabel?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
  wide?: boolean;
}) {
  return (
    <div className="min-h-[calc(100dvh-4rem)] bg-surface">
      <div className={cn("mx-auto px-4 pt-5 pb-28 sm:px-6 sm:pt-8 md:pb-16", wide ? "max-w-6xl" : "max-w-3xl")}>
        {backHref ? (
          <Link
            href={backHref}
            className="-ml-1.5 inline-flex h-9 items-center gap-1 rounded-lg px-1.5 text-sm font-medium text-slate-500 transition-colors hover:text-ink"
          >
            <ChevronLeft className="size-4" aria-hidden />
            {backLabel}
          </Link>
        ) : null}
        <div className="mt-2 mb-7 flex flex-col gap-4 sm:mb-9 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <h1 className="font-heading text-[28px] leading-tight font-bold tracking-[-0.025em] text-ink sm:text-[34px]">{title}</h1>
            {description ? <p className="mt-1.5 max-w-xl text-[15px] leading-relaxed text-slate-500">{description}</p> : null}
          </div>
          {actions ? <div className="flex shrink-0 items-center gap-2">{actions}</div> : null}
        </div>
        {children}
      </div>
    </div>
  );
}

export function SettingsGroup({ label, footer, children, className }: { label?: string; footer?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn("mb-7", className)}>
      {label ? <h2 className="mb-2.5 px-1 text-[13px] font-semibold text-slate-500">{label}</h2> : null}
      <div className="overflow-hidden rounded-2xl bg-white shadow-[0_1px_2px_rgb(9_21_43/0.04),0_0_0_1px_rgb(9_21_43/0.06)]">{children}</div>
      {footer ? <div className="mt-2.5 px-1 text-[13px] leading-relaxed text-slate-500">{footer}</div> : null}
    </section>
  );
}

export function SettingsRow({
  href,
  icon: Icon,
  title,
  description,
  trailing,
  tone = "brand",
  external,
}: {
  href: string;
  icon: LucideIcon;
  title: string;
  description?: string;
  trailing?: ReactNode;
  tone?: "brand" | "violet" | "emerald" | "amber" | "slate" | "rose";
  external?: boolean;
}) {
  const wells: Record<string, string> = {
    brand: "bg-brand-soft text-brand",
    violet: "bg-violet-50 text-violet-600",
    emerald: "bg-emerald-50 text-emerald-600",
    amber: "bg-amber-50 text-amber-600",
    slate: "bg-slate-100 text-slate-600",
    rose: "bg-rose-50 text-rose-600",
  };
  const content = (
    <>
      <span className={cn("grid size-10 shrink-0 place-items-center rounded-xl", wells[tone])}>
        <Icon className="size-[18px]" aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-semibold text-ink">{title}</span>
        {description ? <span className="mt-0.5 block truncate text-[13px] text-slate-500">{description}</span> : null}
      </span>
      {trailing}
      <ChevronRight className="size-4 shrink-0 text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:text-slate-400" aria-hidden />
    </>
  );
  const cls =
    "group flex min-h-[68px] items-center gap-3.5 border-t border-slate-100 px-4 py-3 transition-colors first:border-t-0 hover:bg-slate-50/80 focus-visible:bg-slate-50 focus-visible:outline-none sm:px-5";
  return external ? (
    <a href={href} className={cls}>
      {content}
    </a>
  ) : (
    <Link href={href} className={cls}>
      {content}
    </Link>
  );
}

export function StatusPill({ status }: { status: "live" | "changes" | "unpublished" }) {
  const map = {
    live: { label: "Live", cls: "bg-emerald-50 text-emerald-700 ring-emerald-600/15", dot: "bg-emerald-500" },
    changes: { label: "Unpublished changes", cls: "bg-amber-50 text-amber-800 ring-amber-600/20", dot: "bg-amber-500" },
    unpublished: { label: "Not published", cls: "bg-slate-100 text-slate-600 ring-slate-500/15", dot: "bg-slate-400" },
  }[status];
  return (
    <span className={cn("inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset", map.cls)}>
      <span className={cn("size-1.5 rounded-full", map.dot)} aria-hidden />
      {map.label}
    </span>
  );
}
