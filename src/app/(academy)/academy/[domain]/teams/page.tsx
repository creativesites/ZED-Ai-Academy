import Link from "next/link";
import { auth } from "@clerk/nextjs/server";
import { notFound, redirect } from "next/navigation";
import { ArrowRight, Plus } from "lucide-react";
import { createServiceClient } from "@/lib/supabase/server";
import { TeamShell } from "@/components/teams/team-shell";

export const dynamic = "force-dynamic";
export const metadata = { title: "My teams" };

export default async function MyTeamsPage({ params }: { params: Promise<{ domain: string }> }) {
  const { domain } = await params;
  const { userId } = await auth();
  if (!userId) redirect(`/sign-in?redirect_url=${encodeURIComponent(`/academy/${domain}/teams`)}`);
  const db = createServiceClient();
  const { data: academy } = await db
    .from("companies")
    .select("id, slug, name, logo_url, primary_color, status")
    .eq("slug", domain)
    .maybeSingle();
  if (!academy || academy.status !== "active") notFound();

  const { data: memberships } = await db.from("team_members").select("team_id, role").eq("profile_id", userId);
  const teamIds = (memberships ?? []).map((m) => m.team_id);
  const { data: teams } = teamIds.length
    ? await db.from("teams").select("id, name, org_name").in("id", teamIds).eq("company_id", academy.id).order("name")
    : { data: [] as { id: string; name: string; org_name: string | null }[] };
  const roleOf = new Map((memberships ?? []).map((m) => [m.team_id, m.role]));

  return (
    <TeamShell academy={academy} width="max-w-3xl">
      <div className="mb-6 flex items-end justify-between gap-4">
        <h1 className="text-3xl font-black tracking-tight text-ink">My teams</h1>
        <Link href={`/academy/${academy.slug}/teams/new`} className="inline-flex h-10 items-center gap-2 rounded-xl bg-brand px-4 text-sm font-bold text-white hover:bg-brand-hover">
          <Plus className="h-4 w-4" /> New team
        </Link>
      </div>
      {(teams ?? []).length === 0 ? (
        <p className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
          You&apos;re not in a team at {academy.name} yet. Create one to train your staff, or ask your manager for the invite link.
        </p>
      ) : (
        <ul className="space-y-3">
          {(teams ?? []).map((t) => (
            <li key={t.id}>
              <Link href={`/academy/${academy.slug}/teams/${t.id}`} className="flex items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 hover:border-brand">
                <span>
                  <span className="block font-bold text-ink">{t.name}</span>
                  <span className="text-xs text-slate-500">
                    {[t.org_name, roleOf.get(t.id) === "manager" ? "Manager" : "Member"].filter(Boolean).join(" · ")}
                  </span>
                </span>
                <ArrowRight className="h-4 w-4 text-slate-400" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </TeamShell>
  );
}
