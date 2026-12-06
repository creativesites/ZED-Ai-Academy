import "server-only";
import { auth } from "@clerk/nextjs/server";
import { createServiceClient } from "@/lib/supabase/server";

export interface PublicReviewItem {
  id: string;
  user_id: string;
  author_name: string;
  author_role: string | null;
  rating: number;
  comment: string;
  created_at: string;
}

export interface LoadedReviewsSummary {
  reviews: PublicReviewItem[];
  totalCount: number;
  averageRating: number | null;
  currentUserId: string | null;
  currentUserReview: PublicReviewItem | null;
}

export async function getPublicReviews(options?: {
  companyId?: string | null;
  limit?: number;
}): Promise<LoadedReviewsSummary> {
  const { userId } = await auth();
  const supabase = createServiceClient();
  const limit = options?.limit ?? 12;

  let query = supabase
    .from("platform_reviews")
    .select("id, user_id, author_name, author_role, rating, comment, created_at")
    .eq("status", "published")
    .order("created_at", { ascending: false })
    .limit(limit);

  query = options?.companyId
    ? query.eq("company_id", options.companyId)
    : query.is("company_id", null);

  const { data, error } = await query;

  if (error || !data) {
    return {
      reviews: [],
      totalCount: 0,
      averageRating: null,
      currentUserId: userId ?? null,
      currentUserReview: null,
    };
  }

  const reviews = data as PublicReviewItem[];
  const totalCount = reviews.length;
  const averageRating =
    totalCount > 0
      ? Number((reviews.reduce((sum, r) => sum + r.rating, 0) / totalCount).toFixed(1))
      : null;

  const currentUserReview = userId
    ? reviews.find((r) => r.user_id === userId) ?? null
    : null;

  return {
    reviews,
    totalCount,
    averageRating,
    currentUserId: userId ?? null,
    currentUserReview,
  };
}
