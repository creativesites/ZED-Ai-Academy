import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

/**
 * Normalizes and validates a pre-uploaded storage path or external URL.
 * Rejects path traversal (`..`) and any `classroom-materials` path outside `expectedPrefix`.
 */
export function validatePreUploadedPath(
  rawPathOrUrl: string | null | undefined,
  expectedPrefix: string
): string {
  const value = (rawPathOrUrl || "").trim();
  if (!value) {
    throw new Error("Missing uploaded file path.");
  }
  if (/^https?:\/\//i.test(value)) {
    throw new Error("Pre-uploaded file must reference an internal storage path.");
  }
  const normalized = value.replace(/^\/+/, "");
  if (normalized.includes("..") || normalized.includes("\\")) {
    throw new Error("Invalid file path.");
  }
  const prefix = expectedPrefix.replace(/^\/+/, "");
  if (!normalized.startsWith(prefix)) {
    throw new Error("Unauthorized file path for this workspace.");
  }
  return normalized;
}

/**
 * Returns the cohort IDs a learner belongs to inside a given company.
 */
export async function getLearnerCohortIds(
  supabase: SupabaseClient<Database>,
  companyId: string,
  userId: string
): Promise<string[]> {
  const { data: groups } = await supabase
    .from("classroom_groups")
    .select("id")
    .eq("company_id", companyId);

  const companyGroupIds = new Set((groups ?? []).map((g) => g.id));
  if (companyGroupIds.size === 0) return [];

  const { data: memberships } = await supabase
    .from("classroom_group_members")
    .select("group_id")
    .eq("profile_id", userId);

  return (memberships ?? [])
    .map((m) => m.group_id)
    .filter((gid) => companyGroupIds.has(gid));
}
