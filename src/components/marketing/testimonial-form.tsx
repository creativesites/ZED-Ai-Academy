"use client";

import { useState, useTransition } from "react";
import { Loader2, Star } from "lucide-react";
import { toast } from "sonner";
import { submitTestimonial } from "@/actions/testimonials";
import { unwrapAction } from "@/lib/actions/unwrap";
import { QUOTE_MAX, QUOTE_MIN } from "@/lib/tenants/testimonials";
import { Button } from "@/components/ui/button";

export interface TestimonialTarget {
  key: string;
  label: string;
  scope: "platform" | "academy";
  academySlug: string | null;
  existing: { rating: number; quote: string; author_title: string | null; status: string } | null;
}

const STATUS_NOTE: Record<string, string> = {
  pending: "Waiting for approval.",
  approved: "Live. Editing it sends it back for approval.",
  rejected: "Not approved. You can edit and resubmit.",
};

export function TestimonialForm({ targets, initialKey }: { targets: TestimonialTarget[]; initialKey: string }) {
  const [key, setKey] = useState(initialKey);
  const target = targets.find((t) => t.key === key) ?? targets[0];
  return <TargetForm key={target.key} target={target} targets={targets} onTarget={setKey} />;
}

function TargetForm({
  target,
  targets,
  onTarget,
}: {
  target: TestimonialTarget;
  targets: TestimonialTarget[];
  onTarget: (k: string) => void;
}) {
  const [rating, setRating] = useState(target.existing?.rating ?? 0);
  const [quote, setQuote] = useState(target.existing?.quote ?? "");
  const [title, setTitle] = useState(target.existing?.author_title ?? "");
  const [status, setStatus] = useState(target.existing?.status ?? null);
  const [pending, start] = useTransition();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    start(async () => {
      try {
        await unwrapAction(
          submitTestimonial({
            scope: target.scope,
            academySlug: target.academySlug,
            rating,
            quote,
            authorTitle: title,
          })
        );
        setStatus("pending");
        toast.success("Thank you! Your testimonial will appear once it's approved.");
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Could not save your testimonial.");
      }
    });
  }

  const inputCls =
    "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand/10";

  return (
    <form onSubmit={submit} className="space-y-6 rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm">
      <label className="block space-y-2">
        <span className="text-xs font-bold uppercase tracking-wider text-slate-500">What are you reviewing?</span>
        <select value={target.key} onChange={(e) => onTarget(e.target.value)} className={inputCls}>
          {targets.map((t) => (
            <option key={t.key} value={t.key}>
              {t.label}
            </option>
          ))}
        </select>
        {status && <span className="block text-xs text-slate-500">{STATUS_NOTE[status]}</span>}
      </label>

      <fieldset className="space-y-2">
        <legend className="text-xs font-bold uppercase tracking-wider text-slate-500">Your rating</legend>
        <div className="flex gap-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => setRating(n)}
              aria-label={`${n} star${n > 1 ? "s" : ""}`}
              aria-pressed={rating === n}
              className="rounded p-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              <Star className={`h-7 w-7 ${n <= rating ? "fill-amber-400 text-amber-400" : "text-slate-300"}`} />
            </button>
          ))}
        </div>
      </fieldset>

      <label className="block space-y-2">
        <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Your experience</span>
        <textarea
          value={quote}
          onChange={(e) => setQuote(e.target.value)}
          rows={5}
          maxLength={QUOTE_MAX}
          placeholder="What did you learn or achieve? What changed for you?"
          className={inputCls}
        />
        <span className="block text-right text-xs text-slate-400">
          {quote.trim().length}/{QUOTE_MAX} (min {QUOTE_MIN})
        </span>
      </label>

      <label className="block space-y-2">
        <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Job title or organisation (optional)</span>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={120}
          placeholder="e.g. HR Officer, Lusaka"
          className={inputCls}
        />
      </label>

      <Button type="submit" disabled={pending || rating === 0} className="h-11 w-full rounded-xl bg-brand font-bold text-white hover:bg-brand-hover">
        {pending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
        {target.existing ? "Update testimonial" : "Submit testimonial"}
      </Button>
    </form>
  );
}
