import Link from "next/link";
import { ArrowRight, Building2, CheckCircle2 } from "lucide-react";

const POINTS = [
  "Create a team in minutes and share one invite link with your staff",
  "Assign practical AI courses with due dates",
  "See who has started, their progress, quiz scores and certificates",
  "Export a progress report as a spreadsheet",
];

export default function ForCompanies() {
  return (
    <section id="for-companies" className="bg-navy py-20 text-white sm:py-24">
      <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-2">
        <div>
          <p className="flex items-center gap-2 text-xs font-black uppercase tracking-widest text-brand-electric">
            <Building2 className="h-4 w-4" /> For companies
          </p>
          <h2 className="mt-3 text-3xl font-black tracking-tight sm:text-4xl">Get your whole team using AI at work</h2>
          <p className="mt-4 text-sm leading-relaxed text-white/70 sm:text-base">
            Beginner-friendly courses for office workers: writing, meetings, spreadsheets, presentations,
            research and automation. Your staff learn at their own pace on their phone or laptop, and you can
            follow their progress.
          </p>
          <Link href="/academies?intent=team" className="mt-6 inline-flex h-12 items-center gap-2 rounded-xl bg-brand px-6 text-sm font-bold text-white hover:bg-brand-hover">
            Set up your team (free) <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <ul className="space-y-4 rounded-3xl border border-white/10 bg-white/5 p-8">
          {POINTS.map((p) => (
            <li key={p} className="flex gap-3 text-sm text-white/85">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-brand-electric" />
              <span>{p}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
