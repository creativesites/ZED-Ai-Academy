import Link from "next/link";
import { ArrowRight } from "lucide-react";

export default function FinalCta() {
  return (
    <section className="bg-white pb-24">
      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        <div className="rounded-[2rem] bg-gradient-to-br from-brand to-navy p-8 text-center text-white sm:p-14">
          <h2 className="text-3xl font-black tracking-tight sm:text-4xl">Start today. It&apos;s free while we launch.</h2>
          <p className="mx-auto mt-3 max-w-xl text-sm text-white/80 sm:text-base">
            Launch your academy, set up your team, or find a course to learn.
          </p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Link href="/launch-your-academy" className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-white px-6 text-sm font-bold text-ink hover:bg-slate-100">
              Launch your academy <ArrowRight className="h-4 w-4" />
            </Link>
            <Link href="/academies?intent=team" className="inline-flex h-12 items-center justify-center rounded-xl border border-white/40 px-6 text-sm font-bold text-white hover:bg-white/10">
              Train your team
            </Link>
            <Link href="/courses" className="inline-flex h-12 items-center justify-center rounded-xl border border-white/40 px-6 text-sm font-bold text-white hover:bg-white/10">
              Browse courses
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
