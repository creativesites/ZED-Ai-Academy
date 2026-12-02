"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { joinTeam } from "@/actions/teams";
import { unwrapAction } from "@/lib/actions/unwrap";
import { Button } from "@/components/ui/button";

export function JoinTeamButton({ academySlug, code, label }: { academySlug: string; code: string; label: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <Button
      disabled={pending}
      className="h-12 w-full rounded-xl bg-brand text-sm font-bold text-white hover:bg-brand-hover"
      onClick={() =>
        start(async () => {
          try {
            const res = await unwrapAction(joinTeam(academySlug, code));
            toast.success("You're in! Your assigned courses are ready.");
            router.push(res.href);
          } catch (err) {
            toast.error(err instanceof Error ? err.message : "Could not join the team.");
          }
        })
      }
    >
      {pending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
      {label}
    </Button>
  );
}
