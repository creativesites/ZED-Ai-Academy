import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { DEFAULT_PRIMARY_COLOR } from "@/lib/brand";

/** Simple page frame for team pages inside an academy. */
export function TeamShell({
  academy,
  children,
  width = "max-w-5xl",
}: {
  academy: { slug: string; name: string; logo_url?: string | null; primary_color?: string | null };
  children: React.ReactNode;
  width?: string;
}) {
  const color = academy.primary_color || DEFAULT_PRIMARY_COLOR;
  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className={`mx-auto flex h-16 items-center justify-between gap-4 px-4 sm:px-6 ${width}`}>
          <Link href={`/academy/${academy.slug}`} className="flex min-w-0 items-center gap-2.5">
            <span
              className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl text-sm font-bold text-white"
              style={{ backgroundColor: color }}
              aria-hidden
            >
              {academy.logo_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={academy.logo_url} alt="" className="h-full w-full object-cover" />
              ) : (
                academy.name.charAt(0)
              )}
            </span>
            <span className="truncate font-bold text-ink">{academy.name}</span>
          </Link>
          <Link href={`/academy/${academy.slug}/teams`} className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-brand-text">
            <ArrowLeft className="h-3.5 w-3.5" /> My teams
          </Link>
        </div>
      </header>
      <main className={`mx-auto px-4 py-10 sm:px-6 ${width}`}>{children}</main>
    </div>
  );
}
