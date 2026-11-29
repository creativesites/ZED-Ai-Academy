import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requireMember } from "@/lib/tenants/context";
import { academyPath, classroomPath } from "@/lib/routes";
import { BrandProvider } from "@/components/shared/brand-provider";
import { LiveSessionBookingUI } from "@/components/learner/booking-ui";

export const metadata = { title: "Book 1:1 Session" };

export default async function AcademyBookLiveSessionPage({
  params,
  searchParams,
}: {
  params: Promise<{ domain: string; id: string }>;
  searchParams: Promise<{ courseId?: string; lessonId?: string; bookingId?: string }>;
}) {
  const { domain, id } = await params;
  const query = await searchParams;
  const ctx = await requireMember(domain);

  return (
    <BrandProvider color={ctx.company.primary_color}>
      <main className="min-h-screen bg-canvas mx-auto max-w-3xl px-4 sm:px-6 py-8 sm:py-12 space-y-6">
        <div className="flex items-center justify-between gap-4">
          <Link
            href={classroomPath(ctx.company.slug, "/schedule", ctx.basePath)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted hover:text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to {ctx.company.name} schedule</span>
          </Link>
          <Link
            href={academyPath(ctx.company.slug, "", ctx.basePath)}
            className="text-xs font-semibold text-brand-text hover:underline"
          >
            {ctx.company.name}
          </Link>
        </div>

        <div className="rounded-2xl border border-line bg-surface shadow-sm overflow-hidden">
          <LiveSessionBookingUI
            serviceId={id}
            courseId={query.courseId}
            lessonId={query.lessonId}
            existingBookingId={query.bookingId}
          />
        </div>
      </main>
    </BrandProvider>
  );
}
