import Link from "next/link";
import { AlertTriangle } from "lucide-react";

/** Shown wherever a suspended academy's content would appear (site, checkout, course player). */
export function AcademyUnavailable({ name, reason }: { name?: string | null; reason?: string | null }) {
  return (
    <div className="flex min-h-[70dvh] items-center justify-center bg-surface p-6">
      <div className="w-full max-w-md rounded-3xl bg-white p-8 text-center shadow-[0_24px_48px_-28px_rgb(9_21_43/0.35),0_0_0_1px_rgb(9_21_43/0.06)]">
        <div className="mx-auto mb-5 grid size-14 place-items-center rounded-2xl bg-amber-50 text-amber-600">
          <AlertTriangle className="size-7" aria-hidden />
        </div>
        <h1 className="font-heading text-xl font-bold text-ink">{name ? `${name} is unavailable` : "This academy is unavailable"}</h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-500">
          {reason ? reason : "Please contact your teacher or CS Learn support for help."}
        </p>
        <Link href="/" className="mt-6 inline-flex h-11 items-center rounded-xl bg-ink px-5 text-sm font-semibold text-white hover:bg-ink-hover">
          Back to CS Learn
        </Link>
      </div>
    </div>
  );
}
