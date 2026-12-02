"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Compass } from "lucide-react";

/** 404 inside an academy: sends visitors back to that academy, not to the platform. */
export default function AcademyNotFound() {
  const pathname = usePathname();
  const slug = pathname?.match(/^\/academy\/([^/]+)/)?.[1];
  const home = slug ? `/academy/${slug}` : "/";
  return (
    <div className="flex min-h-[70dvh] items-center justify-center bg-surface p-6">
      <div className="w-full max-w-md rounded-3xl bg-white p-8 text-center shadow-[0_24px_48px_-28px_rgb(9_21_43/0.35),0_0_0_1px_rgb(9_21_43/0.06)]">
        <div className="mx-auto mb-5 grid size-14 place-items-center rounded-2xl bg-brand-soft text-brand">
          <Compass className="size-7" aria-hidden />
        </div>
        <h1 className="font-heading text-xl font-bold text-ink">We couldn&apos;t find that page</h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-500">It may have moved, or the link may be mistyped.</p>
        <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
          <Link href={home} className="inline-flex h-11 items-center justify-center rounded-xl bg-ink px-5 text-sm font-semibold text-white hover:bg-ink-hover">
            Back to the academy
          </Link>
          {slug ? (
            <Link href={`${home}/courses`} className="inline-flex h-11 items-center justify-center rounded-xl px-5 text-sm font-semibold text-ink ring-1 ring-slate-200 hover:bg-slate-50">
              Browse courses
            </Link>
          ) : null}
        </div>
      </div>
    </div>
  );
}
