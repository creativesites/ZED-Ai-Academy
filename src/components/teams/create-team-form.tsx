"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { createTeam } from "@/actions/teams";
import { unwrapAction } from "@/lib/actions/unwrap";
import { TEAM_SIZE_BANDS } from "@/lib/tenants/teams";
import { Button } from "@/components/ui/button";

export function CreateTeamForm({ academySlug }: { academySlug: string }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [orgName, setOrgName] = useState("");
  const [sizeBand, setSizeBand] = useState("");
  const [pending, start] = useTransition();
  const input =
    "w-full h-11 rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand/10";

  return (
    <form
      className="space-y-5 rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          try {
            const res = await unwrapAction(createTeam(academySlug, { name, orgName, sizeBand }));
            toast.success("Team created. Share the invite link with your staff.");
            router.push(res.href);
          } catch (err) {
            toast.error(err instanceof Error ? err.message : "Could not create the team.");
          }
        });
      }}
    >
      <label className="block space-y-2">
        <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Team name</span>
        <input required value={name} onChange={(e) => setName(e.target.value)} maxLength={120} placeholder="e.g. Finance department" className={input} />
      </label>
      <label className="block space-y-2">
        <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Company or organisation</span>
        <input value={orgName} onChange={(e) => setOrgName(e.target.value)} maxLength={160} placeholder="e.g. Acme Ltd" className={input} />
      </label>
      <label className="block space-y-2">
        <span className="text-xs font-bold uppercase tracking-wider text-slate-500">How many people?</span>
        <select value={sizeBand} onChange={(e) => setSizeBand(e.target.value)} className={input}>
          <option value="">Choose…</option>
          {TEAM_SIZE_BANDS.map((b) => (
            <option key={b} value={b}>
              {b} people
            </option>
          ))}
        </select>
      </label>
      <Button type="submit" disabled={pending || name.trim().length < 2} className="h-11 w-full rounded-xl bg-brand font-bold text-white hover:bg-brand-hover">
        {pending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
        Create team
      </Button>
    </form>
  );
}
