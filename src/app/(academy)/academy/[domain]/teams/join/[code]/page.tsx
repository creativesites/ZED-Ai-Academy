import Link from "next/link";
import { auth } from "@clerk/nextjs/server";
import { notFound, redirect } from "next/navigation";
import { Users } from "lucide-react";
import { createServiceClient } from "@/lib/supabase/server";
import { isValidInviteCode } from "@/lib/tenants/teams";
import { getTeamByInviteCode } from "@/lib/tenants/teams-server";
import { TeamShell } from "@/components/teams/team-shell";
import { JoinTeamButton } from "@/components/teams/join-team-button";

export const metadata = { title: "Join your team", robots: { index: false } };

export default async function JoinTeamPage({ params }: { params: Promise<{ domain: string; code: string }> }) {
  const { domain, code } = await params;
  if (!isValidInviteCode(code)) notFound();
  const db = createServiceClient();
  const team = await getTeamByInviteCode(code, db);
  if (!team) notFound();
  const { data: academy } = await db
    .from("companies")
    .select("id, slug, name, logo_url, primary_color, status")
    .eq("id", team.company_id)
    .maybeSingle();
  if (!academy || academy.status !== "active" || academy.slug !== domain) notFound();

  const { userId } = await auth();
  const here = `/academy/${academy.slug}/teams/join/${code}`;
  if (userId) {
    const { data: already } = await db.from("team_members").select("role").eq("team_id", team.id).eq("profile_id", userId).maybeSingle();
    if (already) redirect(`/academy/${academy.slug}/teams/${team.id}`);
  }

  return (
    <TeamShell academy={academy} width="max-w-md">
      <div className="rounded-3xl border border-slate-200/80 bg-white p-8 text-center shadow-sm">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-soft text-brand-text">
          <Users className="h-7 w-7" />
        </span>
        <h1 className="mt-5 text-2xl font-black tracking-tight text-ink">Join {team.name}</h1>
        <p className="mt-2 text-sm text-slate-600">
          {team.org_name ? `${team.org_name} is` : "Your team is"} learning with {academy.name} on CS Learn.
          Joining is free.
        </p>
        <div className="mt-6 space-y-3">
          {!team.invites_enabled ? (
            <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800">This team isn&apos;t accepting new members right now. Ask your manager.</p>
          ) : userId ? (
            <JoinTeamButton academySlug={academy.slug} code={code} label={`Join ${team.name}`} />
          ) : (
            <>
              <Link
                href={`/sign-up?role=student&tenant=${encodeURIComponent(academy.slug)}&redirect_url=${encodeURIComponent(here)}`}
                className="flex h-12 w-full items-center justify-center rounded-xl bg-brand text-sm font-bold text-white hover:bg-brand-hover"
              >
                Create my account
              </Link>
              <Link
                href={`/sign-in?redirect_url=${encodeURIComponent(here)}`}
                className="flex h-12 w-full items-center justify-center rounded-xl border border-slate-200 text-sm font-bold text-ink hover:border-brand"
              >
                I already have an account
              </Link>
            </>
          )}
        </div>
      </div>
    </TeamShell>
  );
}
