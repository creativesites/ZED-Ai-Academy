import { redirect } from "next/navigation";
import { requireTeacher } from "@/lib/tenants/context";
import { classesAdminPath, classroomPath } from "@/lib/routes";

export const metadata = {
  title: "Classes Console — Admin",
};

const LEGACY_ADMIN_TABS: Record<string, string> = {
  overview: "",
  groups: "",
  timetable: "/schedule",
  assignments: "/assignments",
  materials: "/materials",
  notices: "/notices",
  gradebook: "/gradebook",
  history: "/attendance",
};

export default async function AdminClassroomRedirectPage({
  params,
  searchParams,
}: {
  params: Promise<{ domain: string }>;
  searchParams: Promise<{ tab?: string; studentId?: string; cohort?: string }>;
}) {
  const { domain } = await params;
  const { tab, studentId, cohort } = await searchParams;
  const ctx = await requireTeacher(domain);

  if (tab === "session") {
    const qs = cohort && cohort !== "all" ? `?group=${encodeURIComponent(cohort)}` : "";
    redirect(classroomPath(ctx.company.slug, `/live${qs}`, ctx.basePath));
  }

  if (tab === "discussions") {
    const qs = cohort && cohort !== "all" ? `?group=${encodeURIComponent(cohort)}` : "";
    redirect(classroomPath(ctx.company.slug, `/community${qs}`, ctx.basePath));
  }

  const subPath = tab ? LEGACY_ADMIN_TABS[tab] ?? "" : "";
  const target = classesAdminPath(ctx.company.slug, subPath, ctx.basePath);
  if (studentId && subPath === "/gradebook") {
    redirect(`${target}?studentId=${encodeURIComponent(studentId)}`);
  }

  redirect(target);
}
