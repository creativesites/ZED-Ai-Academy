import "server-only";

import { createServiceClient } from "@/lib/supabase/server";
import { getLearnerCohortIds } from "@/lib/classroom/authz-helpers";

export type StudentEnrolledCourse = {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  thumbnail_url: string | null;
  enrolled_at: string;
  completed_at: string | null;
};

export async function loadStudentCourses(
  companyId: string,
  userId: string
): Promise<StudentEnrolledCourse[]> {
  const supabase = createServiceClient();
  const { data } = await supabase
    .from("enrollments")
    .select(
      "enrolled_at, completed_at, courses!inner(id, title, slug, description, thumbnail_url, company_id)"
    )
    .eq("user_id", userId)
    .eq("courses.company_id", companyId)
    .order("enrolled_at", { ascending: false });

  return (data || [])
    .map((row: any) => {
      const c = Array.isArray(row.courses) ? row.courses[0] : row.courses;
      if (!c) return null;
      return {
        id: c.id,
        title: c.title,
        slug: c.slug,
        description: c.description,
        thumbnail_url: c.thumbnail_url,
        enrolled_at: row.enrolled_at,
        completed_at: row.completed_at,
      };
    })
    .filter(Boolean) as StudentEnrolledCourse[];
}

export async function loadStudentAssignmentDetail(params: {
  companyId: string;
  assignmentId: string;
  userId: string;
  isTeacher: boolean;
}) {
  const supabase = createServiceClient();
  const { data: assignment } = await supabase
    .from("classroom_assignments")
    .select("*")
    .eq("id", params.assignmentId)
    .eq("company_id", params.companyId)
    .maybeSingle();

  if (!assignment) return null;

  if (!params.isTeacher) {
    if (!assignment.is_published) return null;
    if (assignment.cohort_id) {
      const cohorts = await getLearnerCohortIds(supabase, params.companyId, params.userId);
      if (!cohorts.includes(assignment.cohort_id)) {
        return null;
      }
    }
  }

  const { data: submission } = await supabase
    .from("classroom_assignment_submissions")
    .select("*")
    .eq("assignment_id", assignment.id)
    .eq("company_id", params.companyId)
    .eq("student_id", params.userId)
    .maybeSingle();

  return {
    assignment,
    submission: submission || null,
  };
}
