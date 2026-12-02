import "server-only";
import { cache } from "react";
import { createServiceClient } from "@/lib/supabase/server";

export const ACADEMY_SUSPENDED_MESSAGE =
  "This academy is currently unavailable. Please contact the academy or CS Learn support.";

/** One lookup per request per academy. Unknown academies count as not suspended (callers 404 them). */
export const isAcademySuspended = cache(async (companyId: string | null | undefined): Promise<boolean> => {
  if (!companyId) return false;
  const { data } = await createServiceClient().from("companies").select("status").eq("id", companyId).maybeSingle();
  return data?.status === "suspended";
});

/** For server actions: stops any write to a suspended academy. */
export async function assertAcademyActive(companyId: string | null | undefined) {
  if (await isAcademySuspended(companyId)) throw new Error(ACADEMY_SUSPENDED_MESSAGE);
}
