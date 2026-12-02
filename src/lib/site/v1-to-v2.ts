/**
 * Converts a V1 academy homepage (companies.home_template + home_content) into V2 page data.
 *
 * Rules:
 *  - Text the owner actually wrote is kept.
 *  - V1's built-in sample content (made-up testimonials, "University of Zambia", default services,
 *    default FAQs, typed or hardcoded stats) is NOT carried over: it was never true for the academy.
 *  - Live blocks (stats, courses, instructor) replace typed numbers and profile copies.
 */
import { createBlock, type AnyBlock, type PageData } from "./blocks.ts";
import type { CornerStyle, FontStyle } from "./brand.ts";

type V1Content = Record<string, unknown>;

const s = (v: unknown, max = 2000) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const arr = (v: unknown) => (Array.isArray(v) ? v.filter((x) => x && typeof x === "object") as Record<string, unknown>[] : []);
const httpsOnly = (v: unknown) => {
  const u = s(v, 600);
  return /^https:\/\/[^\s<>"']+$/.test(u) ? u : "";
};
const norm = (v: string) => v.toLowerCase().replace(/\s+/g, " ").trim();

// Sample strings shipped by the V1 settings form. Matching is case and whitespace insensitive.
const V1_DEFAULT_TEXT = new Set(
  [
    "Empowering learners, professionals, and innovators with modern practical skills and certified excellence.",
    "Lead Instructor",
    "Experienced educator and industry practitioner committed to student success.",
    "University of Zambia",
    "School of Engineering & Technology",
    "Available for Live Sessions",
  ].map(norm),
);
const V1_DEFAULT_ABOUT_SUFFIX = norm(
  "is dedicated to delivering world-class curriculum, hands-on mentorship, and transformative learning experiences.",
);
const V1_DEFAULT_SERVICE_TITLES = new Set(
  ["Live Online Classes", "Self-Paced Masterclasses", "1-on-1 Mentorship", "Live Digital Mastery", "On-Demand Curriculum"].map(norm),
);
const V1_DEFAULT_TESTIMONIAL_NAMES = new Set(["Maureen Chanda", "Blessing Tembo"].map(norm));
const V1_DEFAULT_FAQ_PREFIXES = [
  "how do i enroll in",
  "will i receive a verified certificate",
  "can i access lessons on my smartphone",
];

function isDefault(text: string): boolean {
  return V1_DEFAULT_TEXT.has(norm(text));
}

export type V1Conversion = {
  page: PageData;
  brand: { font: FontStyle; corners: CornerStyle; mode: "light" | "dark" };
};

export function brandFromV1Template(template: string | null | undefined): V1Conversion["brand"] {
  switch (template) {
    case "dark_mode":
    case "tech":
      return { font: "bold", corners: "soft", mode: "dark" };
    case "classic":
    case "elegant":
      return { font: "classic", corners: "sharp", mode: "light" };
    case "creative":
      return { font: "friendly", corners: "round", mode: "light" };
    case "corporate":
      return { font: "modern", corners: "sharp", mode: "light" };
    default:
      return { font: "modern", corners: "soft", mode: "light" };
  }
}

export function convertV1Home(
  academyName: string,
  template: string | null | undefined,
  rawContent: unknown,
): V1Conversion {
  const c: V1Content = rawContent && typeof rawContent === "object" && !Array.isArray(rawContent) ? (rawContent as V1Content) : {};
  const blocks: AnyBlock[] = [];

  // Hero
  const heroTitle = s(c.hero_title, 90) || `Welcome to ${academyName}`;
  const heroSubRaw = s(c.hero_subtitle, 240);
  const heroImage = httpsOnly(c.hero_image);
  blocks.push(
    createBlock("hero", {
      variant: heroImage ? "split" : "centered",
      title: heroTitle,
      subtitle: heroSubRaw && !isDefault(heroSubRaw) ? heroSubRaw : "Courses, live classes and support from your teacher, all in one place.",
      image: heroImage,
      primaryLabel: "Browse courses",
      primaryAction: "courses",
      secondaryLabel: s(c.cta_button, 28) || "Join the academy",
      secondaryAction: "join",
    }),
  );

  // Real numbers replace V1's typed or hardcoded stats.
  blocks.push(createBlock("stats", { variant: "row" }));
  blocks.push(createBlock("courses", { title: "Courses", limit: 6 }));

  // About
  const aboutText = s(c.about_text, 1200);
  const aboutIsDefault = !aboutText || norm(aboutText).endsWith(V1_DEFAULT_ABOUT_SUFFIX);
  if (!aboutIsDefault) {
    blocks.push(
      createBlock("imageText", {
        title: s(c.about_title, 80) || `About ${academyName}`,
        text: aboutText,
        image: httpsOnly(c.about_image),
        variant: "imageRight",
        tone: "tinted",
      }),
    );
  }

  // Instructor: keep what the owner typed; empty fields fall back to the owner's profile at render.
  const tutorName = s(c.tutor_name, 60);
  const tutorBio = s(c.tutor_bio, 700);
  const tutorRole = [s(c.tutor_university, 80), s(c.tutor_college, 80)].filter((x) => x && !isDefault(x)).join(", ");
  blocks.push(
    createBlock("instructor", {
      title: "Meet your teacher",
      name: tutorName && !isDefault(tutorName) ? tutorName : "",
      bio: tutorBio && !isDefault(tutorBio) ? tutorBio : "",
      role: tutorRole.slice(0, 80),
      photo: httpsOnly(c.tutor_avatar),
    }),
  );

  // Services and ecosystem cards -> features, only when the owner changed them.
  const featureItems = [...arr(c.services), ...arr(c.ecosystem_cards)]
    .filter((x) => s(x.title) && !V1_DEFAULT_SERVICE_TITLES.has(norm(s(x.title))))
    .slice(0, 9)
    .map((x) => ({
      icon: "check" as const,
      title: s(x.title, 50),
      text:
        s(x.subtitle, 180) ||
        (Array.isArray(x.features) ? x.features.filter((f): f is string => typeof f === "string").slice(0, 3).join(", ") : "").slice(0, 180),
    }));
  if (featureItems.length > 0) {
    blocks.push(createBlock("features", { title: "What you get", items: featureItems }));
  }

  const testimonials = arr(c.testimonials)
    .filter((t) => s(t.content) && s(t.name) && !V1_DEFAULT_TESTIMONIAL_NAMES.has(norm(s(t.name))))
    .slice(0, 9)
    .map((t) => ({ quote: s(t.content, 400), name: s(t.name, 60), detail: s(t.role, 60), photo: httpsOnly(t.avatar) }));
  if (testimonials.length > 0) {
    blocks.push(createBlock("testimonials", { items: testimonials, tone: "tinted" }));
  }

  const faqs = arr(c.faqs)
    .filter((f) => s(f.question) && s(f.answer) && !V1_DEFAULT_FAQ_PREFIXES.some((p) => norm(s(f.question)).startsWith(p)))
    .slice(0, 15)
    .map((f) => ({ question: s(f.question, 160), answer: s(f.answer, 800) }));
  if (faqs.length > 0) {
    blocks.push(createBlock("faq", { items: faqs }));
  }

  blocks.push(
    createBlock("cta", {
      title: s(c.cta_title, 90) || "Start learning today",
      buttonLabel: s(c.cta_button, 28) || "Join the academy",
      buttonAction: "join",
    }),
  );

  return {
    page: { root: { props: { title: "Home" } }, content: blocks },
    brand: brandFromV1Template(template),
  };
}
