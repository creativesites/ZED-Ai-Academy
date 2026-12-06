"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, MessageSquarePlus, Star, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { deletePlatformReview, submitPlatformReview } from "@/actions/platform-reviews";
import type { PublicReviewItem } from "@/lib/reviews/server";
import { DEFAULT_PRIMARY_COLOR } from "@/lib/brand";

interface ReviewsSectionProps {
  heading?: string;
  subheading?: string;
  tenantSlug?: string | null;
  targetName: string;
  reviews: PublicReviewItem[];
  averageRating: number | null;
  totalCount: number;
  currentUserId: string | null;
  currentUserReview: PublicReviewItem | null;
  brandColor?: string;
  surfaceMode?: "light" | "dark" | "warm";
  isEditorPreview?: boolean;
}

export function ReviewsSection({
  heading = "Verified Learner & Educator Reviews",
  subheading,
  tenantSlug = null,
  targetName,
  reviews,
  averageRating,
  totalCount,
  currentUserId,
  currentUserReview,
  brandColor = DEFAULT_PRIMARY_COLOR,
  surfaceMode = "light",
  isEditorPreview = false,
}: ReviewsSectionProps) {
  const router = useRouter();
  const isDark = surfaceMode === "dark";

  const [showForm, setShowForm] = useState(false);
  const [rating, setRating] = useState<number>(currentUserReview?.rating ?? 5);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [authorRole, setAuthorRole] = useState<string>(currentUserReview?.author_role ?? "");
  const [comment, setComment] = useState<string>(currentUserReview?.comment ?? "");
  const [pending, startTransition] = useTransition();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isEditorPreview) {
      toast.info("Review submission is disabled inside editor preview.");
      return;
    }

    startTransition(async () => {
      const res = await submitPlatformReview({
        tenantSlug,
        rating,
        comment,
        authorRole,
      });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success(currentUserReview ? "Your review has been updated." : "Thank you for your review!");
      setShowForm(false);
      router.refresh();
    });
  };

  const handleDelete = (reviewId: string) => {
    if (!confirm("Delete your review?")) return;
    startTransition(async () => {
      const res = await deletePlatformReview(reviewId, tenantSlug);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      setComment("");
      setAuthorRole("");
      setRating(5);
      toast.success("Review removed.");
      router.refresh();
    });
  };

  return (
    <section
      className={cn(
        "py-16 sm:py-24 px-4 sm:px-6 border-t",
        isDark
          ? "bg-white/[0.02] border-white/10 text-white"
          : surfaceMode === "warm"
          ? "bg-[#f8f4ec] border-stone-200/80 text-stone-900"
          : "bg-slate-50/70 border-slate-200/80 text-slate-900"
      )}
    >
      <div className="max-w-7xl mx-auto space-y-10">
        {/* Header + Aggregate Rating */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <p
              className="text-xs font-bold uppercase tracking-[0.2em]"
              style={{ color: isDark ? "#93c5fd" : brandColor }}
            >
              Community Reviews
            </p>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">{heading}</h2>
            <p className={cn("text-sm sm:text-base", isDark ? "text-slate-400" : "text-slate-600")}>
              {subheading || `Real reviews submitted by authenticated members of ${targetName}.`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 shrink-0">
            {averageRating !== null && totalCount > 0 && (
              <div
                className={cn(
                  "px-4 py-2.5 rounded-lg border flex items-center gap-3",
                  isDark ? "bg-white/5 border-white/10" : "bg-white border-slate-200"
                )}
              >
                <span className="text-2xl font-extrabold tracking-tight">{averageRating.toFixed(1)}</span>
                <div>
                  <div className="flex items-center gap-0.5 text-amber-500">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star
                        key={s}
                        className={cn(
                          "h-3.5 w-3.5",
                          s <= Math.round(averageRating) ? "fill-amber-400 text-amber-400" : "text-slate-300"
                        )}
                      />
                    ))}
                  </div>
                  <p className={cn("text-[11px] font-semibold", isDark ? "text-slate-400" : "text-slate-500")}>
                    {totalCount} verified {totalCount === 1 ? "review" : "reviews"}
                  </p>
                </div>
              </div>
            )}

            {currentUserId ? (
              <button
                type="button"
                onClick={() => setShowForm((v) => !v)}
                className="h-11 px-5 rounded-lg text-xs font-bold text-white inline-flex items-center gap-2 transition-opacity hover:opacity-95 cursor-pointer"
                style={{ backgroundColor: brandColor }}
              >
                <MessageSquarePlus className="h-4 w-4" />
                <span>{currentUserReview ? "Edit Your Review" : "Write a Review"}</span>
              </button>
            ) : (
              <Link
                href={`/sign-in?redirect_url=${encodeURIComponent(
                  tenantSlug ? `/academy/${tenantSlug}` : "/"
                )}`}
                className={cn(
                  "h-11 px-5 rounded-lg border text-xs font-bold inline-flex items-center gap-2 transition-colors",
                  isDark
                    ? "border-white/20 text-white hover:bg-white/10"
                    : "border-slate-300 bg-white text-slate-800 hover:bg-slate-50"
                )}
              >
                Sign In to Review
              </Link>
            )}
          </div>
        </div>

        {/* Review Submission Form */}
        {showForm && currentUserId && (
          <form
            onSubmit={handleSubmit}
            className={cn(
              "p-6 rounded-xl border space-y-4 max-w-2xl",
              isDark ? "bg-[#0d1527] border-white/15" : "bg-white border-slate-200 shadow-xs"
            )}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold">
                {currentUserReview ? `Update Your Review of ${targetName}` : `Review ${targetName}`}
              </h3>
              {currentUserReview && (
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => handleDelete(currentUserReview.id)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:underline cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Delete
                </button>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold opacity-80">Rating</label>
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((star) => {
                  const active = star <= (hoverRating || rating);
                  return (
                    <button
                      key={star}
                      type="button"
                      onMouseEnter={() => setHoverRating(star)}
                      onMouseLeave={() => setHoverRating(0)}
                      onClick={() => setRating(star)}
                      className="p-1 cursor-pointer"
                      aria-label={`Rate ${star} stars`}
                    >
                      <Star
                        className={cn(
                          "h-6 w-6 transition-colors",
                          active ? "fill-amber-400 text-amber-400" : "text-slate-300"
                        )}
                      />
                    </button>
                  );
                })}
                <span className="text-xs font-bold ml-2 opacity-75">{rating} / 5</span>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold opacity-80">Your Role or Title (Optional)</label>
              <input
                type="text"
                value={authorRole}
                onChange={(e) => setAuthorRole(e.target.value)}
                placeholder="e.g. Student, Academy Founder, Software Engineer"
                maxLength={80}
                className={cn(
                  "w-full h-11 px-3.5 rounded-lg border text-base sm:text-sm outline-none",
                  isDark
                    ? "bg-white/5 border-white/15 text-white"
                    : "bg-slate-50 border-slate-200 text-slate-900 focus:bg-white focus:border-slate-400"
                )}
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold opacity-80">Your Experience *</label>
              <textarea
                required
                minLength={10}
                maxLength={1500}
                rows={4}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder={`Share honest feedback about learning or teaching on ${targetName}...`}
                className={cn(
                  "w-full p-3.5 rounded-lg border text-base sm:text-sm outline-none resize-none",
                  isDark
                    ? "bg-white/5 border-white/15 text-white"
                    : "bg-slate-50 border-slate-200 text-slate-900 focus:bg-white focus:border-slate-400"
                )}
              />
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 sm:gap-3">
              <button
                type="submit"
                disabled={pending}
                className="min-h-11 px-5 rounded-lg text-xs font-bold text-white inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 w-full sm:w-auto"
                style={{ backgroundColor: brandColor }}
              >
                {pending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                {currentUserReview ? "Save Changes" : "Publish Review"}
              </button>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="min-h-11 px-4 rounded-lg text-xs font-semibold opacity-75 hover:opacity-100 cursor-pointer w-full sm:w-auto"
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        {/* Reviews Grid or Honest Empty State */}
        {reviews.length === 0 ? (
          <div
            className={cn(
              "rounded-xl border p-10 text-center space-y-2",
              isDark ? "bg-white/[0.03] border-white/10" : "bg-white border-slate-200"
            )}
          >
            <p className="text-base font-bold">No reviews yet</p>
            <p className={cn("text-sm max-w-md mx-auto", isDark ? "text-slate-400" : "text-slate-500")}>
              We only display real, verified member reviews. Be the first to share your experience with {targetName}.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {reviews.map((rev) => (
              <article
                key={rev.id}
                className={cn(
                  "p-6 rounded-xl border flex flex-col justify-between space-y-5",
                  isDark ? "bg-[#0d1527] border-white/10" : "bg-white border-slate-200 shadow-2xs"
                )}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-0.5 text-amber-400">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star
                          key={s}
                          className={cn(
                            "h-4 w-4",
                            s <= rev.rating ? "fill-amber-400 text-amber-400" : "text-slate-300"
                          )}
                        />
                      ))}
                    </div>
                    <time className={cn("text-[11px]", isDark ? "text-slate-400" : "text-slate-400")}>
                      {new Date(rev.created_at).toLocaleDateString()}
                    </time>
                  </div>
                  <p className={cn("text-sm leading-relaxed", isDark ? "text-slate-200" : "text-slate-700")}>
                    {rev.comment}
                  </p>
                </div>

                <div
                  className={cn(
                    "pt-4 border-t flex items-center justify-between gap-2",
                    isDark ? "border-white/10" : "border-slate-100"
                  )}
                >
                  <div>
                    <div className="text-sm font-bold">{rev.author_name}</div>
                    {rev.author_role && (
                      <div className={cn("text-xs", isDark ? "text-slate-400" : "text-slate-500")}>
                        {rev.author_role}
                      </div>
                    )}
                  </div>
                  {currentUserId === rev.user_id && (
                    <button
                      type="button"
                      onClick={() => handleDelete(rev.id)}
                      className="text-slate-400 hover:text-rose-600 p-1 cursor-pointer"
                      title="Delete your review"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
