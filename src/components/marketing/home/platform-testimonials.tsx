import { TestimonialsSection } from "@/components/marketing/testimonials-section";
import { loadPlatformTestimonials } from "@/lib/tenants/testimonials-server";

/** Approved testimonials only; hidden entirely until there are some. */
export default async function PlatformTestimonials() {
  const testimonials = await loadPlatformTestimonials();
  return (
    <TestimonialsSection
      testimonials={testimonials}
      title="What academy owners, teachers and learners say"
      shareHref={testimonials.length ? "/share-your-experience" : undefined}
    />
  );
}
