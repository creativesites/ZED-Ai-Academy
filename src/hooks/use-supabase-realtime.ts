"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@clerk/nextjs";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import { createClient } from "@/lib/supabase/client";

/**
 * Returns a browser Supabase client authenticated with the user's Clerk JWT
 * so Realtime `postgres_changes` and RLS-protected channels receive live events.
 */
export function useSupabaseRealtimeClient(): {
  client: SupabaseClient<Database>;
  ready: boolean;
} {
  const { isSignedIn, getToken } = useAuth();
  const [client, setClient] = useState<SupabaseClient<Database>>(() => createClient());
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function init() {
      if (!isSignedIn) {
        if (!cancelled) {
          setClient(createClient());
          setReady(true);
        }
        return;
      }

      try {
        let token = await getToken({ template: "supabase" }).catch(() => null);
        if (!token) {
          token = await getToken().catch(() => null);
        }
        if (!cancelled) {
          setClient(createClient(token ?? undefined));
          setReady(true);
        }
      } catch {
        if (!cancelled) {
          setClient(createClient());
          setReady(true);
        }
      }
    }

    init();
    return () => {
      cancelled = true;
    };
  }, [isSignedIn, getToken]);

  return { client, ready };
}
