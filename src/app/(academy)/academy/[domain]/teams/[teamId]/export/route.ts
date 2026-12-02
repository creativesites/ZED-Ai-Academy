import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/server";
import { getTeamAccess, loadTeamReport } from "@/lib/tenants/teams-server";
import { progressPercent, toCsv } from "@/lib/tenants/teams";

export async function GET(_req: Request, ctx: { params: Promise<{ domain: string; teamId: string }> }) {
  const { domain, teamId } = await ctx.params;
  const { userId } = await auth();
  if (!userId) return new NextResponse("Unauthorized", { status: 401 });
  const db = createServiceClient();
  const access = await getTeamAccess(teamId, userId, db);
  if (!access || access.academy.slug !== domain || !access.canManage) {
    return new NextResponse("Not found", { status: 404 });
  }
  const report = await loadTeamReport(teamId, db);
  const rows: (string | number | null)[][] = [
    ["Member", "Email", "Team role", "Joined", "Course", "Due", "Enrolled", "Progress %", "Completed", "Quiz average %", "Certificate"],
  ];
  for (const m of report.members) {
    if (report.courses.length === 0) {
      rows.push([m.name, m.email, m.role, m.joinedAt.slice(0, 10), "", "", "", "", "", "", ""]);
    }
    for (const c of report.courses) {
      const p = report.progress[m.profileId]?.[c.id];
      rows.push([
        m.name,
        m.email,
        m.role,
        m.joinedAt.slice(0, 10),
        c.title,
        c.dueDate,
        p?.enrolled ? "yes" : "no",
        p ? progressPercent(p) : 0,
        p?.completed ? "yes" : "no",
        p?.quizAverage ?? null,
        p?.certificate ? "yes" : "no",
      ]);
    }
  }
  const safeName = access.team.name.replace(/[^A-Za-z0-9-_ ]/g, "").trim().replace(/\s+/g, "-") || "team";
  return new NextResponse(toCsv(rows), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${safeName}-progress.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
