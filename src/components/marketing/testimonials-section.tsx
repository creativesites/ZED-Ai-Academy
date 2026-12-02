import Link from "next/link";
import { Quote, Star } from "lucide-react";
import { AUTHOR_ROLE_LABEL } from "@/lib/tenants/testimonials";
import type { PublicTestimonial } from "@/lib/tenants/testimonials-server";

function Stars({ rating }: { rating: number }) {
  return (
    <div className="flex gap-0.5" aria-label={`${rating} out of 5 stars`}>
      {Array.from({ length: 5 }, (_, i) => (
        <Star key={i} className={`h-4 w-4 ${i < rating ? "fill-amber-400 text-amber-400" : "text-slate-300"}`} />
      ))}
    </div>
  );
}

/** Real, approved testimonials. Renders nothing when there are none. */
export function TestimonialsSection({
  testimonials,
  title = "What people say about CS Learn",
  eyebrow = "Testimonials",
  shareHref,
  dark = false,
}: {
  testimonials: PublicTestimonial[];
  title?: string;
  eyebrow?: string;
  shareHref?: string;
  dark?: boolean;
}) {
  if (testimonials.length === 0) {
    if (!shareHref) return null;
    // No reviews yet: invite members to write the first one.
    return (
      <section className={dark ? "bg-[#0a0a0c] py-12 text-white" : "bg-slate-50/80 py-12"}>
        <p className="mx-auto max-w-xl px-4 text-center text-sm text-slate-500">
          No reviews yet.{" "}
          <Link href={shareHref} className="font-bold text-brand-text hover:underline">
            Be the first to share your experience
          </Link>
        </p>
      </section>
    );
  }
  return (
    <section className={dark ? "bg-[#0a0a0c] py-20 text-white" : "bg-slate-50/80 py-20 sm:py-24"}>
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="mx-auto mb-12 max-w-2xl text-center">
          <p className="text-xs font-black uppercase tracking-widest text-brand-text">{eyebrow}</p>
          <h2 className={`mt-3 text-3xl font-black tracking-tight sm:text-4xl ${dark ? "text-white" : "text-ink"}`}>{title}</h2>
        </div>
        <ul className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {testimonials.map((t) => (
            <li
              key={t.id}
              className={`flex flex-col rounded-3xl border p-6 shadow-sm ${
                dark ? "border-white/10 bg-white/5" : "border-slate-200/80 bg-white"
              }`}
            >
              <div className="flex items-center justify-between">
                <Stars rating={t.rating} />
                <Quote className="h-6 w-6 text-brand/30" aria-hidden />
              </div>
              <blockquote className={`mt-4 flex-1 text-sm leading-relaxed ${dark ? "text-white/80" : "text-slate-700"}`}>
                “{t.quote}”
              </blockquote>
              <div className="mt-6 flex items-center gap-3">
                {t.author_avatar_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={t.author_avatar_url} alt="" className="h-10 w-10 rounded-full object-cover" />
                ) : (
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-soft text-sm font-bold text-brand-text">
                    {t.author_name.charAt(0)}
                  </span>
                )}
                <div className="min-w-0">
                  <p className={`truncate text-sm font-bold ${dark ? "text-white" : "text-ink"}`}>{t.author_name}</p>
                  <p className="truncate text-xs text-slate-500">
                    {[t.author_title, AUTHOR_ROLE_LABEL[t.author_role], t.academyName].filter(Boolean).join(" · ")}
                  </p>
                </div>
              </div>
            </li>
          ))}
        </ul>
        {shareHref && (
          <p className="mt-10 text-center text-sm text-slate-500">
            Learned or taught here?{" "}
            <Link href={shareHref} className="font-bold text-brand-text hover:underline">
              Share your experience
            </Link>
          </p>
        )}
      </div>
    </section>
  );
}
