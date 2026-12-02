"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Globe, Loader2, Star, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { deleteTestimonial, moderateTestimonial, setTestimonialPromoted } from "@/actions/testimonials";
import { unwrapAction } from "@/lib/actions/unwrap";
import { AUTHOR_ROLE_LABEL } from "@/lib/tenants/testimonials";
import type { Testimonial } from "@/types/database";

export type ModerationRow = Pick<
  Testimonial,
  "id" | "scope" | "author_name" | "author_title" | "author_role" | "rating" | "quote" | "status" | "promoted_to_platform" | "created_at"
> & { academyName?: string | null };

const STATUS_STYLE: Record<string, string> = {
  pending: "bg-amber-100 text-amber-700",
  approved: "bg-green-100 text-green-700",
  rejected: "bg-slate-100 text-slate-500",
};

export function TestimonialModeration({
  rows,
  canPromote = false,
  emptyText = "No testimonials yet.",
}: {
  rows: ModerationRow[];
  canPromote?: boolean;
  emptyText?: string;
}) {
  if (rows.length === 0) {
    return <p className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">{emptyText}</p>;
  }
  return (
    <ul className="space-y-4">
      {rows.map((r) => (
        <Row key={r.id} row={r} canPromote={canPromote} />
      ))}
    </ul>
  );
}

function Row({ row, canPromote }: { row: ModerationRow; canPromote: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();

  const run = (fn: () => Promise<unknown>, ok: string) =>
    start(async () => {
      try {
        await fn();
        toast.success(ok);
        router.refresh();
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Something went wrong.");
      }
    });

  const btn = "inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-bold transition-colors disabled:opacity-50";

  return (
    <li className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className={`rounded-full px-2 py-0.5 font-bold uppercase tracking-wide ${STATUS_STYLE[row.status]}`}>{row.status}</span>
        <span className="rounded-full bg-slate-100 px-2 py-0.5 font-semibold text-slate-600">
          {row.scope === "platform" ? "About CS Learn" : `About ${row.academyName ?? "academy"}`}
        </span>
        {row.promoted_to_platform && (
          <span className="rounded-full bg-brand-soft px-2 py-0.5 font-bold text-brand-text">On main site</span>
        )}
        <span className="ml-auto flex gap-0.5" aria-label={`${row.rating} stars`}>
          {Array.from({ length: 5 }, (_, i) => (
            <Star key={i} className={`h-3.5 w-3.5 ${i < row.rating ? "fill-amber-400 text-amber-400" : "text-slate-300"}`} />
          ))}
        </span>
      </div>
      <blockquote className="mt-3 text-sm leading-relaxed text-slate-700">“{row.quote}”</blockquote>
      <p className="mt-2 text-xs text-slate-500">
        {row.author_name} · {[row.author_title, AUTHOR_ROLE_LABEL[row.author_role]].filter(Boolean).join(" · ")} ·{" "}
        {new Date(row.created_at).toLocaleDateString()}
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        {row.status !== "approved" && (
          <button disabled={pending} className={`${btn} border-green-200 text-green-700 hover:bg-green-50`}
            onClick={() => run(() => unwrapAction(moderateTestimonial(row.id, "approved")), "Approved.")}>
            {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />} Approve
          </button>
        )}
        {row.status !== "rejected" && (
          <button disabled={pending} className={`${btn} border-slate-200 text-slate-600 hover:bg-slate-50`}
            onClick={() => run(() => unwrapAction(moderateTestimonial(row.id, "rejected")), "Hidden.")}>
            <X className="h-3.5 w-3.5" /> {row.status === "approved" ? "Unpublish" : "Reject"}
          </button>
        )}
        {canPromote && row.scope === "academy" && row.status === "approved" && (
          <button disabled={pending} className={`${btn} border-brand/30 text-brand-text hover:bg-brand-soft`}
            onClick={() =>
              run(
                () => unwrapAction(setTestimonialPromoted(row.id, !row.promoted_to_platform)),
                row.promoted_to_platform ? "Removed from main site." : "Featured on main site."
              )
            }>
            <Globe className="h-3.5 w-3.5" /> {row.promoted_to_platform ? "Remove from main site" : "Feature on main site"}
          </button>
        )}
        <button disabled={pending} className={`${btn} ml-auto border-red-200 text-red-600 hover:bg-red-50`}
          onClick={() => {
            if (confirm("Delete this testimonial permanently?")) run(() => unwrapAction(deleteTestimonial(row.id)), "Deleted.");
          }}>
          <Trash2 className="h-3.5 w-3.5" /> Delete
        </button>
      </div>
    </li>
  );
}
