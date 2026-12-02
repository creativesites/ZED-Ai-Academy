/**
 * Which blocks have something to show. Blocks that would render empty are hidden on the public
 * site (and flagged in the editor), so a new academy never shows "0 students" or a blank grid.
 */
import type { AnyBlock } from "./blocks.ts";
import { isStatShown, MIN_PUBLIC_STAT, type SiteContext } from "./live.ts";

export type EmptyReason = string | null;

export function emptyReason(block: AnyBlock, ctx: SiteContext): EmptyReason {
  const p = block.props as Record<string, unknown>;
  const has = (v: unknown) => Array.isArray(v) && v.length > 0;
  switch (block.type) {
    case "courses":
      if (ctx.courses.length === 0) return "Shows once you publish a course.";
      if (block.props.mode === "picked" && !ctx.courses.some((c) => block.props.courseIds.includes(c.id)))
        return "Pick at least one course.";
      return null;
    case "stats": {
      const visible = block.props.show.filter((k) => isStatShown(k, ctx.stats));
      return visible.length === 0 ? `Shows once a number reaches ${MIN_PUBLIC_STAT}.` : null;
    }
    case "live":
      return ctx.schedules.length === 0 ? "Shows when you schedule a live class." : null;
    case "pricing":
      if (block.props.source === "plans") return has(p.plans) ? null : "Add at least one plan.";
      return ctx.courses.length === 0 ? "Shows once you publish a course." : null;
    case "features":
      return has(p.items) ? null : "Add at least one feature.";
    case "imageText":
      return block.props.title || block.props.text ? null : "Add a title or some text.";
    case "testimonials":
      return block.props.items.some((i) => i.quote && i.name) ? null : "Add a quote from a real student.";
    case "faq":
      return block.props.items.some((i) => i.question && i.answer) ? null : "Add at least one question and answer.";
    case "contact": {
      const c = ctx.brand.contact;
      return c.email || c.whatsapp || c.location ? null : "Add WhatsApp, email or location in Academy profile.";
    }
    case "video":
      return block.props.youtube ? null : "Paste a YouTube link.";
    case "gallery":
      return block.props.images.some((i) => i.url) ? null : "Add at least one photo.";
    case "logos":
      return block.props.items.some((i) => i.url) ? null : "Add at least one logo.";
    case "text":
      return block.props.title || block.props.body ? null : "Add some text.";
    case "instructor":
      if (block.props.variant === "team") return ctx.team.length > 0 || ctx.owner ? null : "Add staff to show your team.";
      return block.props.name || ctx.owner ? null : "Add your name.";
    default:
      return null;
  }
}
