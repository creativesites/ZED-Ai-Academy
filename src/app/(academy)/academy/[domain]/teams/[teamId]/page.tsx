import Link from "next/link";
import { headers } from "next/headers";
import { auth } from "@clerk/nextjs/server";
import { notFound, redirect } from "next/navigation";
import { Award, Download, Users } from "lucide-react";
import { createServiceClient } from "@/lib/supabase/server";
import { getTeamAccess, loadTeamReport } from "@/lib/tenants/teams-server";
import { progressPercent } from "@/lib/tenants/teams";
import { TeamShell } from "@/components/teams/team-shell";
import {
  AssignCourseForm,
  InviteLinkCard,
  MemberActions,
  UnassignCourseButton,
} from "@/components/teams/team-manager-controls";

export const dynamic = "force-dynamic";
export const metadata = { title: "Team", robots: { index: false } };

function Bar({ value }: { value: number }) {
  return (
    <div className="flex items-center gap-2">
      <div className="h-1.5 w-16 overflow-hidden rounded-full bg-slate-100">
        <div className="h-full rounded-full bg-brand" style={{ width: `${value}%` }} />
      </div>
      <span className="w-9 text-right text-xs font-semibold tabular-nums text-slate-600">{value}%</span>
    </div>
  );
}

export default async function TeamPage({ params }: { params: Promise<{ domain: string; teamId: string }> }) {
  const { domain, teamId } = await params;
  const { userId } = await auth();
  if (!userId) redirect(`/sign-in?redirect_url=${encodeURIComponent(`/academy/${domain}/teams/${teamId}`)}`);

  const db = createServiceClient();
  const access = await getTeamAccess(teamId, userId, db);
  if (!access || access.academy.slug !== domain || !access.canView) notFound();
  const { team, academy } = access;

  const [report, { data: academyRow }] = await Promise.all([
    loadTeamReport(team.id, db),
    db.from("companies").select("slug, name, logo_url, primary_color").eq("id", academy.id).single(),
  ]);

  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  const inviteUrl = `${proto}://${host}/academy/${academy.slug}/teams/join/${team.invite_code}`;

  // Member view: just my assigned courses.
  if (!access.canManage) {
    const mine = report.progress[userId] ?? {};
    return (
      <TeamShell academy={academyRow!}>
        <p className="text-xs font-black uppercase tracking-widest text-brand-text">Your team</p>
        <h1 className="mt-2 text-3xl font-black tracking-tight text-ink">{team.name}</h1>
        {team.org_name && <p className="mt-1 text-sm text-slate-500">{team.org_name}</p>}
        <h2 className="mb-3 mt-10 text-sm font-black uppercase tracking-wider text-ink">Assigned courses</h2>
        {report.courses.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
            Your manager hasn&apos;t assigned any courses yet.
          </p>
        ) : (
          <ul className="space-y-3">
            {report.courses.map((c) => {
              const p = mine[c.id];
              const pct = p ? progressPercent(p) : 0;
              return (
                <li key={c.id} className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center">
                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-ink">{c.title}</p>
                    {c.dueDate && <p className="text-xs text-slate-500">Due {new Date(c.dueDate).toLocaleDateString()}</p>}
                  </div>
                  <Bar value={pct} />
                  <Link href={`/academy/${academy.slug}/courses/${c.slug}`} className="inline-flex h-10 items-center justify-center rounded-xl bg-brand px-4 text-sm font-bold text-white hover:bg-brand-hover">
                    {pct === 0 ? "Start" : pct === 100 ? "Review" : "Continue"}
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
        <div className="mt-8">
          <MemberActions teamId={team.id} profileId={userId} role="member" isSelf />
        </div>
      </TeamShell>
    );
  }

  const { data: academyCourses } = await db
    .from("courses")
    .select("id, title, price_type")
    .eq("company_id", academy.id)
    .eq("status", "published")
    .order("title");
  const assigned = new Set(report.courses.map((c) => c.id));
  const options = (academyCourses ?? [])
    .filter((c) => !assigned.has(c.id))
    .map((c) => ({ id: c.id, title: c.title, free: c.price_type === "free" }));

  const completions = report.members.reduce(
    (n, m) => n + report.courses.filter((c) => report.progress[m.profileId]?.[c.id]?.completed).length,
    0
  );

  return (
    <TeamShell academy={academyRow!} width="max-w-6xl">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-black uppercase tracking-widest text-brand-text">Team dashboard</p>
          <h1 className="mt-2 text-3xl font-black tracking-tight text-ink">{team.name}</h1>
          {team.org_name && <p className="mt-1 text-sm text-slate-500">{team.org_name}</p>}
        </div>
        <a
          href={`/academy/${academy.slug}/teams/${team.id}/export`}
          className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-bold text-ink hover:border-brand"
        >
          <Download className="h-4 w-4" /> Export CSV
        </a>
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        {[
          { label: "Members", value: report.members.length, icon: Users },
          { label: "Assigned courses", value: report.courses.length, icon: Award },
          { label: "Course completions", value: completions, icon: Award },
        ].map((s) => (
          <div key={s.label} className="rounded-2xl border border-slate-200 bg-white p-5">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">{s.label}</p>
            <p className="mt-1 text-3xl font-black text-ink tabular-nums">{s.value}</p>
          </div>
        ))}
      </div>

      <div className="mt-6">
        <InviteLinkCard teamId={team.id} url={inviteUrl} enabled={team.invites_enabled} />
      </div>

      <section className="mt-6 rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm">
        <h2 className="text-sm font-black uppercase tracking-wider text-ink">Assigned courses</h2>
        <p className="mb-4 mt-1 text-xs text-slate-500">Everyone in the team (and anyone who joins later) is enrolled automatically.</p>
        {report.courses.length > 0 && (
          <ul className="mb-4 divide-y divide-slate-100">
            {report.courses.map((c) => (
              <li key={c.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                <span className="font-semibold text-ink">{c.title}</span>
                <span className="flex items-center gap-4 text-xs text-slate-500">
                  {c.dueDate ? `Due ${new Date(c.dueDate).toLocaleDateString()}` : "No due date"}
                  <UnassignCourseButton teamId={team.id} courseId={c.id} />
                </span>
              </li>
            ))}
          </ul>
        )}
        <AssignCourseForm teamId={team.id} options={options} />
      </section>

      <section className="mt-6 overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm">
        <h2 className="px-6 pt-6 text-sm font-black uppercase tracking-wider text-ink">Progress</h2>
        <div className="overflow-x-auto p-6 pt-4">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-xs uppercase tracking-wider text-slate-500">
                <th className="py-2 pr-4 font-bold">Member</th>
                {report.courses.map((c) => (
                  <th key={c.id} className="max-w-[10rem] truncate py-2 pr-4 font-bold" title={c.title}>
                    {c.title}
                  </th>
                ))}
                <th className="py-2 text-right font-bold">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {report.members.map((m) => (
                <tr key={m.profileId}>
                  <td className="py-3 pr-4">
                    <p className="font-semibold text-ink">
                      {m.name} {m.role === "manager" && <span className="ml-1 rounded-full bg-brand-soft px-2 py-0.5 text-[10px] font-bold uppercase text-brand-text">Manager</span>}
                    </p>
                    {m.email && <p className="text-xs text-slate-500">{m.email}</p>}
                  </td>
                  {report.courses.map((c) => {
                    const p = report.progress[m.profileId]?.[c.id];
                    if (!p?.enrolled) return <td key={c.id} className="py-3 pr-4 text-xs text-slate-400">Not enrolled</td>;
                    return (
                      <td key={c.id} className="py-3 pr-4">
                        <Bar value={progressPercent(p)} />
                        <p className="mt-1 text-[11px] text-slate-500">
                          {p.quizAverage != null ? `Quiz ${p.quizAverage}%` : "No quizzes yet"}
                          {p.certificate && " · Certificate"}
                        </p>
                      </td>
                    );
                  })}
                  <td className="py-3">
                    <MemberActions teamId={team.id} profileId={m.profileId} role={m.role} isSelf={m.profileId === userId} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {report.members.length <= 1 && (
            <p className="mt-4 text-center text-xs text-slate-500">Share the invite link above to add your team.</p>
          )}
        </div>
      </section>
    </TeamShell>
  );
}
