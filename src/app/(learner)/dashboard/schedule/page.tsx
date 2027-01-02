import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { CalendarDays, ArrowLeft } from "lucide-react";
import { LearnerScheduleClient } from "@/components/learner/schedule-client";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Class Schedule & Timetable",
  description: "View your weekly school schedule, recurring classes, live workshops, and 1:1 sessions.",
};

export const dynamic = "force-dynamic";

export default async function LearnerSchedulePage() {
  const { userId } = await auth();
  if (!userId) redirect("/sign-in?redirect_url=/dashboard/schedule");

  const supabase = createClient();

  const [{ data: memberRows }, { data: groupMemberships }] = await Promise.all([
    supabase
      .from("company_members")
      .select(`
        company_id,
        role,
        companies (
          id,
          name,
          slug,
          is_session_active
        )
      `)
      .eq("profile_id", userId)
      .eq("status", "active"),
    supabase
      .from("classroom_group_members")
      .select("group_id, classroom_groups(id, is_session_active)")
      .eq("profile_id", userId),
  ]);

  const companyList: { id: string; name: string; slug: string }[] = [];
  const companyIds: string[] = [];
  const teachingCompanyIds = new Set<string>();
  const myGroupIds = new Set<string>();
  const activeGroupIds = new Set<string>();

  for (const gm of (groupMemberships ?? []) as any[]) {
    if (gm.group_id) myGroupIds.add(gm.group_id);
    const grp = Array.isArray(gm.classroom_groups) ? gm.classroom_groups[0] : gm.classroom_groups;
    if (grp?.is_session_active) activeGroupIds.add(grp.id);
  }

  (memberRows ?? []).forEach((m: any) => {
    const comp = Array.isArray(m.companies) ? m.companies[0] : m.companies;
    if (comp) {
      companyList.push({
        id: comp.id,
        name: comp.name,
        slug: comp.slug,
      });
      companyIds.push(comp.id);
      if (m.role === "company_admin" || m.role === "teacher" || m.role === "instructor") {
        teachingCompanyIds.add(comp.id);
      }
    }
  });

  let schedules: any[] = [];
  if (companyIds.length > 0) {
    const { data: scheduleRows } = await supabase
      .from("class_schedules")
      .select(`
        *,
        companies!company_id (
          id,
          name,
          slug,
          is_session_active
        )
      `)
      .in("company_id", companyIds)
      .order("day_of_week", { ascending: true })
      .order("start_time_only", { ascending: true });

    // Enforce cohort isolation for learners (never leak private cohort schedules)
    schedules = (scheduleRows ?? [])
      .filter((s: any) => {
        if (!s.group_id) return true;
        if (teachingCompanyIds.has(s.company_id)) return true;
        return myGroupIds.has(s.group_id);
      })
      .map((s: any) => ({
        ...s,
        is_cohort_live: s.group_id ? activeGroupIds.has(s.group_id) : false,
      }));
  }

  return (
    <div className="min-h-screen bg-slate-50/60 px-4 py-8 sm:py-12">
      <div className="container max-w-7xl mx-auto space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200/60 pb-6">
          <div className="space-y-1">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-400 hover:text-brand-text transition-colors mb-2"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Dashboard
            </Link>
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-ink text-brand-text shadow-md">
                <CalendarDays className="h-6 w-6" />
              </div>
              <div>
                <h1 className="text-2xl sm:text-4xl font-black text-ink tracking-tight">
                  School Timetable &amp; Live Classes
                </h1>
                <p className="text-xs sm:text-sm font-medium text-slate-500">
                  Weekly recurring live lessons, one-off workshops, and class calendar.
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="rounded-full bg-white px-4 py-2 text-xs font-black uppercase tracking-wider text-ink border border-slate-200 shadow-xs">
              {companyList.length} {companyList.length === 1 ? "Academy" : "Academies"} Connected
            </span>
          </div>
        </div>

        <LearnerScheduleClient schedules={schedules} companies={companyList} />
      </div>
    </div>
  );
}
