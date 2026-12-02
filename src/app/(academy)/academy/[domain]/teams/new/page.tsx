import { auth } from "@clerk/nextjs/server";
import { notFound, redirect } from "next/navigation";
import { Building2, LineChart, Link2, ListChecks } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { TeamShell } from "@/components/teams/team-shell";
import { CreateTeamForm } from "@/components/teams/create-team-form";

export const metadata = { title: "Train your team" };

export default async function NewTeamPage({ params }: { params: Promise<{ domain: string }> }) {
  const { domain } = await params;
  const supabase = createClient();
  const { data: academy } = await supabase
    .from("companies")
    .select("slug, name, logo_url, primary_color, status")
    .eq("slug", domain)
    .maybeSingle();
  if (!academy || academy.status !== "active") notFound();

  const { userId } = await auth();
  if (!userId) {
    const back = `/academy/${academy.slug}/teams/new`;
    redirect(`/sign-up?role=student&tenant=${encodeURIComponent(academy.slug)}&redirect_url=${encodeURIComponent(back)}`);
  }

  const points = [
    { icon: Link2, text: "One invite link for your whole team" },
    { icon: ListChecks, text: "Assign courses with due dates" },
    { icon: LineChart, text: "Track progress, quiz scores and certificates" },
  ];

  return (
    <TeamShell academy={academy} width="max-w-3xl">
      <div className="mb-8">
        <p className="flex items-center gap-2 text-xs font-black uppercase tracking-widest text-brand-text">
          <Building2 className="h-4 w-4" /> Team training
        </p>
        <h1 className="mt-2 text-3xl font-black tracking-tight text-ink">Set up your team at {academy.name}</h1>
        <p className="mt-2 text-sm text-slate-600">Free during launch. You&apos;ll be the team manager.</p>
        <ul className="mt-5 grid gap-2 sm:grid-cols-3">
          {points.map(({ icon: Icon, text }) => (
            <li key={text} className="flex items-center gap-2 rounded-xl bg-white p-3 text-xs font-semibold text-slate-600 ring-1 ring-slate-200">
              <Icon className="h-4 w-4 shrink-0 text-brand-text" /> {text}
            </li>
          ))}
        </ul>
      </div>
      <CreateTeamForm academySlug={academy.slug} />
    </TeamShell>
  );
}
