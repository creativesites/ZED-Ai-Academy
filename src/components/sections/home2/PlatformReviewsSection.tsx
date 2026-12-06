import { getPublicReviews } from "@/lib/reviews/server";
import { ReviewsSection } from "@/components/reviews/ReviewsSection";

export default async function PlatformReviewsSection() {
  const summary = await getPublicReviews({ companyId: null, limit: 9 });

  return (
    <ReviewsSection
      heading="What Learners & Academy Founders Say"
      subheading="Authentic reviews from verified users across CS Learn."
      tenantSlug={null}
      targetName="CS Learn"
      reviews={summary.reviews}
      averageRating={summary.averageRating}
      totalCount={summary.totalCount}
      currentUserId={summary.currentUserId}
      currentUserReview={summary.currentUserReview}
    />
  );
}
