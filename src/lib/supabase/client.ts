import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

// Thin unauthenticated client for public client-side reads.
// For mutations or authenticated Realtime/RLS reads, provide the Clerk JWT.
let unauthenticatedClient: ReturnType<typeof createSupabaseClient<Database>> | undefined;

export const createClient = (clerkToken?: string) => {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;

  if (clerkToken) {
    const client = createSupabaseClient<Database>(supabaseUrl, supabaseKey, {
      global: {
        headers: {
          Authorization: `Bearer ${clerkToken}`,
        },
      },
      auth: {
        persistSession: false,
      },
    });
    client.realtime.setAuth(clerkToken);
    return client;
  }

  if (typeof window === "undefined") {
    return createSupabaseClient<Database>(supabaseUrl, supabaseKey, {
      auth: { persistSession: false },
    });
  }

  if (!unauthenticatedClient) {
    unauthenticatedClient = createSupabaseClient<Database>(supabaseUrl, supabaseKey, {
      auth: { persistSession: false },
    });
  }

  return unauthenticatedClient;
};
