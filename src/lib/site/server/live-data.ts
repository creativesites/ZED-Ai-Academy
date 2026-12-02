import "server-only";
import { createClient } from "@/lib/supabase/server";
import { formatPrice } from "@/lib/course-experience";
import { parseBrandKit, normalizeHex } from "@/lib/site/brand";
import type { SiteContext, SiteCourse, SitePerson, SiteSchedule, SiteStats } from "@/lib/site/live";
import type { PublicTenant } from "@/lib/tenants/public";
import type { PriceType } from "@/types/database";

type Viewer = SiteContext["viewer"];

const STAFF_ROLES = ["company_admin", "teacher", "instructor"] as const;

function roleLabel(role: string): string {
  if (role === "company_admin") return "Academy lead";
  if (role === "instructor") return "Instructor";
  return "Teacher";
}

/**
 * Everything the live blocks need, in parallel. Uses the service-role client, so every query is
 * filtered by this academy's id and only public fields are selected.
 */
export async function loadSiteContext(
  tenant: PublicTenant,
  viewer: Viewer,
  pages: SiteContext["pages"],
): Promise<SiteContext> {
  const supabase = createClient();
  const id = tenant.id;
  const nowIso = new Date().toISOString();

  const [coursesRes, studentsRes, coursesCountRes, lessonsRes, certsRes, classesRes, schedulesRes, ownerRes, teamRes] =
    await Promise.all([
      supabase
        .from("courses")
        .select("id, slug, title, description, thumbnail_url, level, price_type, price_amount, created_at, modules(lessons(count))")
        .eq("company_id", id)
        .eq("status", "published")
        .order("is_featured", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(24),
      supabase
        .from("company_members")
        .select("profile_id", { count: "exact", head: true })
        .eq("company_id", id)
        .eq("role", "learner")
        .eq("status", "active"),
      supabase
        .from("courses")
        .select("id", { count: "exact", head: true })
        .eq("company_id", id)
        .eq("status", "published"),
      supabase
        .from("lesson_progress")
        .select("id, lessons!inner(modules!inner(courses!inner(company_id)))", { count: "exact", head: true })
        .eq("completed", true)
        .eq("lessons.modules.courses.company_id", id),
      supabase
        .from("certificates")
        .select("id, courses!inner(company_id)", { count: "exact", head: true })
        .eq("courses.company_id", id),
      supabase
        .from("class_schedules")
        .select("id", { count: "exact", head: true })
        .eq("company_id", id)
        .lt("ends_at", nowIso),
      supabase
        .from("class_schedules")
        .select("id, title, starts_at, ends_at, schedule_type")
        .eq("company_id", id)
        .in("schedule_type", ["live_session", "workshop"])
        .gte("starts_at", nowIso)
        .order("starts_at", { ascending: true })
        .limit(8),
      tenant.admin_id
        ? supabase.from("profiles").select("full_name, avatar_url, bio").eq("id", tenant.admin_id).maybeSingle()
        : Promise.resolve({ data: null }),
      supabase
        .from("company_members")
        .select("profile_id, role, profiles(full_name, avatar_url, bio)")
        .eq("company_id", id)
        .eq("status", "active")
        .in("role", [...STAFF_ROLES])
        .limit(12),
    ]);

  type CourseRow = {
    id: string;
    slug: string;
    title: string;
    description: string | null;
    thumbnail_url: string | null;
    level: string | null;
    price_type: PriceType;
    price_amount: number | null;
    modules: { lessons: { count: number }[] }[] | null;
  };

  const courses: SiteCourse[] = ((coursesRes.data ?? []) as unknown as CourseRow[]).map((c) => ({
    id: c.id,
    slug: c.slug,
    title: c.title,
    description: (c.description ?? "").slice(0, 280),
    thumbnailUrl: c.thumbnail_url && /^https:\/\//.test(c.thumbnail_url) ? c.thumbnail_url : null,
    level: c.level,
    priceLabel: formatPrice(c.price_type, c.price_amount),
    isFree: c.price_type === "free",
    lessonCount: (c.modules ?? []).reduce((n, m) => n + (m.lessons?.[0]?.count ?? 0), 0),
  }));

  const stats: SiteStats = {
    students: studentsRes.count ?? 0,
    courses: coursesCountRes.count ?? 0,
    lessons: lessonsRes.count ?? 0,
    certificates: certsRes.count ?? 0,
    classes: classesRes.count ?? 0,
  };

  const schedules: SiteSchedule[] = (schedulesRes.data ?? []).map((s) => ({
    id: s.id,
    title: s.title,
    startsAt: s.starts_at,
    endsAt: s.ends_at,
    kind: s.schedule_type,
  }));

  const ownerRow = ownerRes.data as { full_name: string | null; avatar_url: string | null; bio: string | null } | null;
  const owner: SitePerson | null = ownerRow
    ? {
        name: ownerRow.full_name || tenant.name,
        role: "Founder",
        bio: ownerRow.bio ?? "",
        avatarUrl: ownerRow.avatar_url,
      }
    : null;

  type TeamRow = {
    profile_id: string;
    role: string;
    profiles: { full_name: string | null; avatar_url: string | null; bio: string | null } | null;
  };
  const team: SitePerson[] = ((teamRes.data ?? []) as unknown as TeamRow[])
    .filter((r) => r.profiles?.full_name)
    .sort((a, b) => (a.profile_id === tenant.admin_id ? -1 : b.profile_id === tenant.admin_id ? 1 : 0))
    .map((r) => ({
      name: r.profiles!.full_name!,
      role: r.profile_id === tenant.admin_id ? "Founder" : roleLabel(r.role),
      bio: r.profiles!.bio ?? "",
      avatarUrl: r.profiles!.avatar_url,
    }));

  return {
    academy: {
      id: tenant.id,
      name: tenant.name,
      slug: tenant.slug,
      logoUrl: tenant.logo_url,
      primaryColor: normalizeHex(tenant.primary_color),
    },
    brand: parseBrandKit(tenant.brand),
    courses,
    schedules,
    owner,
    team,
    stats,
    pages,
    viewer,
  };
}
