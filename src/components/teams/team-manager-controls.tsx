"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Copy, Loader2, RefreshCw, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  assignTeamCourse,
  removeTeamMember,
  setTeamMemberRole,
  unassignTeamCourse,
  updateTeamInvites,
} from "@/actions/teams";
import { unwrapAction } from "@/lib/actions/unwrap";
import { Button } from "@/components/ui/button";

function useRun() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const run = (fn: () => Promise<unknown>, ok?: string) =>
    start(async () => {
      try {
        await fn();
        if (ok) toast.success(ok);
        router.refresh();
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Something went wrong.");
      }
    });
  return { pending, run };
}

export function InviteLinkCard({ teamId, url, enabled }: { teamId: string; url: string; enabled: boolean }) {
  const { pending, run } = useRun();
  const [copied, setCopied] = useState(false);
  return (
    <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm">
      <h2 className="text-sm font-black uppercase tracking-wider text-ink">Invite link</h2>
      <p className="mt-1 text-xs text-slate-500">Anyone with this link can join the team and gets the assigned courses automatically.</p>
      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <input readOnly value={enabled ? url : "Invites are turned off"} className="h-11 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 font-mono text-xs text-slate-700" onFocus={(e) => e.currentTarget.select()} />
        <Button
          type="button"
          disabled={!enabled}
          className="h-11 rounded-xl bg-brand px-5 font-bold text-white hover:bg-brand-hover"
          onClick={async () => {
            await navigator.clipboard.writeText(url);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
          }}
        >
          {copied ? <Check className="mr-2 h-4 w-4" /> : <Copy className="mr-2 h-4 w-4" />}
          {copied ? "Copied" : "Copy link"}
        </Button>
      </div>
      <div className="mt-3 flex flex-wrap gap-4 text-xs font-bold">
        <button
          type="button"
          disabled={pending}
          className="inline-flex items-center gap-1.5 text-slate-500 hover:text-brand-text"
          onClick={() => {
            if (confirm("Make a new link? The old link will stop working.")) run(() => unwrapAction(updateTeamInvites(teamId, { regenerate: true })), "New link created.");
          }}
        >
          <RefreshCw className="h-3.5 w-3.5" /> New link
        </button>
        <button
          type="button"
          disabled={pending}
          className="text-slate-500 hover:text-brand-text"
          onClick={() => run(() => unwrapAction(updateTeamInvites(teamId, { enabled: !enabled })), enabled ? "Invites turned off." : "Invites turned on.")}
        >
          {enabled ? "Turn invites off" : "Turn invites on"}
        </button>
      </div>
    </div>
  );
}

export function AssignCourseForm({
  teamId,
  options,
}: {
  teamId: string;
  options: { id: string; title: string; free: boolean }[];
}) {
  const { pending, run } = useRun();
  const [courseId, setCourseId] = useState("");
  const [due, setDue] = useState("");
  if (options.length === 0) {
    return <p className="text-xs text-slate-500">All published courses in this academy are already assigned.</p>;
  }
  return (
    <form
      className="flex flex-col gap-2 sm:flex-row"
      onSubmit={(e) => {
        e.preventDefault();
        if (!courseId) return;
        run(async () => {
          await unwrapAction(assignTeamCourse(teamId, courseId, due || null));
          setCourseId("");
          setDue("");
        }, "Course assigned. Team members are now enrolled.");
      }}
    >
      <select
        aria-label="Course"
        value={courseId}
        onChange={(e) => setCourseId(e.target.value)}
        className="h-11 flex-1 rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-ink"
      >
        <option value="">Choose a course…</option>
        {options.map((o) => (
          <option key={o.id} value={o.id} disabled={!o.free}>
            {o.title}
            {o.free ? "" : " (paid: available with team billing)"}
          </option>
        ))}
      </select>
      <input aria-label="Due date (optional)" type="date" value={due} onChange={(e) => setDue(e.target.value)} className="h-11 rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-ink" />
      <Button type="submit" disabled={pending || !courseId} className="h-11 rounded-xl bg-brand px-5 font-bold text-white hover:bg-brand-hover">
        {pending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
        Assign
      </Button>
    </form>
  );
}

export function UnassignCourseButton({ teamId, courseId }: { teamId: string; courseId: string }) {
  const { pending, run } = useRun();
  return (
    <button
      type="button"
      disabled={pending}
      aria-label="Unassign course"
      className="text-slate-400 hover:text-red-600"
      onClick={() => {
        if (confirm("Unassign this course? Members keep their access and progress.")) run(() => unwrapAction(unassignTeamCourse(teamId, courseId)), "Course unassigned.");
      }}
    >
      <Trash2 className="h-4 w-4" />
    </button>
  );
}

export function MemberActions({
  teamId,
  profileId,
  role,
  isSelf,
}: {
  teamId: string;
  profileId: string;
  role: "manager" | "member";
  isSelf: boolean;
}) {
  const { pending, run } = useRun();
  return (
    <div className="flex items-center justify-end gap-3 text-xs font-bold">
      {pending && <Loader2 className="h-3.5 w-3.5 animate-spin text-slate-400" />}
      <button
        type="button"
        disabled={pending}
        className="text-slate-500 hover:text-brand-text"
        onClick={() => run(() => unwrapAction(setTeamMemberRole(teamId, profileId, role === "manager" ? "member" : "manager")), "Role updated.")}
      >
        {role === "manager" ? "Make member" : "Make manager"}
      </button>
      <button
        type="button"
        disabled={pending}
        className="text-red-500 hover:text-red-700"
        onClick={() => {
          if (confirm(isSelf ? "Leave this team?" : "Remove this person from the team? They keep their courses and progress."))
            run(() => unwrapAction(removeTeamMember(teamId, profileId)), isSelf ? "You left the team." : "Member removed.");
        }}
      >
        {isSelf ? "Leave" : "Remove"}
      </button>
    </div>
  );
}
