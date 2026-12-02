import Link from "next/link";
import { notFound } from "next/navigation";
import { Building2 } from "lucide-react";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import { requireTenantAdmin } from "@/lib/tenants/access";

export const dynamic = "force-dynamic";
export const metadata = { title: "Teams" };

export default async function AcademyTeamsAdminPage({ params }: { params: Promise<{ domain: string }> }) {
  const { domain } = await params;
  const { data: company } = await createClient().from("companies").select("id, slug, name").eq("slug", domain).maybeSingle();
  if (!company) notFound();
  try {
    await requireTenantAdmin(company.id);
  } catch {
    return <p className="mx-auto max-w-4xl px-4 py-16 text-center text-sm text-slate-500">Only the academy owner can see company teams.</p>;
  }

  const db = createServiceClient();
  const { data: teams } = await db
    .from("teams")
    .select("id, name, org_name, size_band, created_at")
    .eq("company_id", company.id)
    .order("created_at", { ascending: false });
  const ids = (teams ?? []).map((t) => t.id);
  const [{ data: members }, { data: assigns }] = ids.length
    ? await Promise.all([
        db.from("team_members").select("team_id").in("team_id", ids),
        db.from("team_course_assignments").select("team_id").in("team_id", ids),
      ])
    : [{ data: [] as { team_id: string }[] }, { data: [] as { team_id: string }[] }];
  const count = (rows: { team_id: string }[] | null, id: string) => (rows ?? []).filter((r) => r.team_id === id).length;

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <div className="mb-8">
        <div className="mb-1 flex items-center gap-2 text-brand-text">
          <Building2 className="h-4 w-4" />
          <span className="text-xs font-bold uppercase tracking-wider">Company training</span>
        </div>
        <h1 className="text-2xl font-black tracking-tight text-ink sm:text-3xl">Teams</h1>
        <p className="mt-1 text-sm text-slate-500">
          Companies that train their staff in your academy. New teams start at{" "}
          <Link href={`/academy/${company.slug}/teams/new`} className="font-semibold text-brand-text hover:underline">
            /academy/{company.slug}/teams/new
          </Link>
          .
        </p>
      </div>
      {(teams ?? []).length === 0 ? (
        <p className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">No teams yet.</p>
      ) : (
        <ul className="space-y-3">
          {(teams ?? []).map((t) => (
            <li key={t.id}>
              <Link href={`/academy/${company.slug}/teams/${t.id}`} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 hover:border-brand">
                <span>
                  <span className="block font-bold text-ink">{t.name}</span>
                  <span className="text-xs text-slate-500">{[t.org_name, t.size_band && `${t.size_band} people`].filter(Boolean).join(" · ")}</span>
                </span>
                <span className="text-xs font-semibold text-slate-500">
                  {count(members, t.id)} members · {count(assigns, t.id)} courses
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
