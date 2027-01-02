import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createServiceClient } from "@/lib/supabase/server";

/** Service-role client. It skips row level security, so check permission before every read or write. */
export type Db = SupabaseClient;
export const serverDb = (): Db => createServiceClient() as unknown as Db;

/** Unwraps a Supabase result. A database error is ours, never the caller's. */
export async function must<T>(query: PromiseLike<{ data: T; error: { message: string; code?: string } | null }>): Promise<T> {
  const { data, error } = await query;
  if (error) throw Object.assign(new Error(error.message), { code: error.code });
  return data;
}
