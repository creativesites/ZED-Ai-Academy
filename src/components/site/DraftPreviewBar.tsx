import { Eye } from "lucide-react";

/** Shown to staff viewing ?preview=1: makes it obvious this isn't the live page. */
export function DraftPreviewBar({ slug, page = "", shared = false }: { slug: string; page?: string; shared?: boolean }) {
  if (shared) {
    return (
      <div className="sticky top-0 z-40 flex items-center justify-center gap-3 bg-ink px-4 py-2.5 text-center text-sm text-white">
        <Eye className="size-4 shrink-0 text-brand-electric" aria-hidden />
        <span>Preview of an unpublished page. It may change before it goes live.</span>
      </div>
    );
  }
  return (
    <div className="sticky top-0 z-40 flex items-center justify-center gap-3 bg-ink px-4 py-2.5 text-sm text-white">
      <Eye className="size-4 text-brand-electric" aria-hidden />
      <span>Draft preview. Visitors still see your published page.</span>
      <a
        href={`/academy/${slug}/admin/settings/site${page ? `?page=${page}` : ""}`}
        className="rounded-full bg-white/10 px-3 py-1 font-semibold hover:bg-white/20"
      >
        Back to editor
      </a>
    </div>
  );
}
