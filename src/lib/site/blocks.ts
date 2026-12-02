/**
 * Site Studio V2 block registry. Pure module (node-testable).
 *
 * Page data is stored in Puck-compatible JSON so it can move to Puck later without a migration:
 *   { root: { props: { title } }, content: [{ type: "hero", props: { id, ...fields } }] }
 *
 * Every block has a lenient zod schema: parsing never throws, unknown keys are dropped, bad values
 * fall back to defaults and strings are clipped. That makes `parsePageData` safe for rendering
 * anything found in the database and for sanitizing what the editor saves.
 */
import { z } from "zod";

// ---------- field helpers -------------------------------------------------------------------

const txt = (max: number, fallback = "") =>
  z
    .string()
    .catch(fallback)
    .transform((s) => s.replace(/\u0000/g, "").slice(0, max));

/** https URL or empty. Anything else becomes empty. */
const url = z
  .string()
  .catch("")
  .transform((s) => {
    const v = s.trim().slice(0, 600);
    return /^https:\/\/[^\s<>"']+$/.test(v) ? v : "";
  });

/** Internal path, https URL, mailto or tel. Anything else becomes empty. */
const link = z
  .string()
  .catch("")
  .transform((s) => {
    const v = s.trim().slice(0, 600);
    if (/^\/(?!\/)[^\s<>"'\\]*$/.test(v)) return v;
    if (/^https:\/\/[^\s<>"']+$/.test(v)) return v;
    if (/^mailto:[^\s<>"']+$/.test(v) || /^tel:\+?[0-9 ()-]+$/.test(v)) return v;
    return "";
  });

const tone = z.enum(["plain", "tinted", "dark"]).catch("plain");
const action = z.enum(["join", "courses", "contact", "signin", "link"]).catch("join");
const list = <T extends z.ZodTypeAny>(item: T, max: number) =>
  z
    .array(z.unknown())
    .catch([])
    .transform((arr) =>
      arr
        .slice(0, max)
        .map((x) => item.safeParse(x && typeof x === "object" ? x : {}))
        .filter((r) => r.success)
        .map((r) => r.data as z.infer<T>),
    );

export function youtubeIdFrom(input: string): string {
  const v = input.trim();
  if (/^[A-Za-z0-9_-]{11}$/.test(v)) return v;
  const m = v.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/);
  return m ? m[1]! : "";
}

// ---------- block schemas -------------------------------------------------------------------

const base = {
  id: z.string().regex(/^[A-Za-z0-9_-]{1,40}$/).catch(""),
  hidden: z.boolean().catch(false),
};

const schemas = {
  hero: z.object({
    ...base,
    variant: z.enum(["split", "centered", "band", "photo"]).catch("split"),
    title: txt(90),
    subtitle: txt(240),
    primaryLabel: txt(28, "Browse courses"),
    primaryAction: action,
    primaryLink: link,
    secondaryLabel: txt(28),
    secondaryAction: action,
    secondaryLink: link,
    image: url,
    showProof: z.boolean().catch(true),
  }),
  courses: z.object({
    ...base,
    variant: z.enum(["grid", "featured", "list"]).catch("grid"),
    tone,
    title: txt(70, "Courses"),
    subtitle: txt(200),
    mode: z.enum(["latest", "picked"]).catch("latest"),
    courseIds: z.array(z.string().max(64)).catch([]).transform((a) => a.slice(0, 12)),
    limit: z.number().int().min(1).max(12).catch(6),
  }),
  stats: z.object({
    ...base,
    variant: z.enum(["row", "cards"]).catch("row"),
    tone,
    title: txt(70),
    show: z
      .array(z.enum(["students", "courses", "lessons", "certificates", "classes"]))
      .catch(["students", "courses", "lessons"])
      .transform((a) => Array.from(new Set(a)).slice(0, 4)),
  }),
  instructor: z.object({
    ...base,
    variant: z.enum(["single", "team"]).catch("single"),
    tone,
    title: txt(70, "Meet your teacher"),
    name: txt(60),
    role: txt(80),
    bio: txt(700),
    photo: url,
    highlights: list(z.object({ text: txt(60) }), 4),
  }),
  live: z.object({
    ...base,
    variant: z.enum(["list", "cards"]).catch("list"),
    tone,
    title: txt(70, "Upcoming live classes"),
    subtitle: txt(200),
    limit: z.number().int().min(1).max(8).catch(4),
  }),
  pricing: z.object({
    ...base,
    variant: z.enum(["cards", "compact"]).catch("cards"),
    tone,
    title: txt(70, "Simple pricing"),
    subtitle: txt(200),
    source: z.enum(["courses", "plans"]).catch("courses"),
    plans: list(
      z.object({
        name: txt(40),
        price: txt(20),
        period: txt(20),
        features: txt(400),
        highlight: z.boolean().catch(false),
        buttonLabel: txt(24, "Get started"),
      }),
      4,
    ),
  }),
  features: z.object({
    ...base,
    variant: z.enum(["cards", "checklist", "split"]).catch("cards"),
    tone,
    title: txt(70, "What you get"),
    subtitle: txt(200),
    items: list(
      z.object({
        icon: z.enum(["video", "book", "award", "users", "clock", "chat", "chart", "phone", "star", "check"]).catch("check"),
        title: txt(50),
        text: txt(180),
      }),
      9,
    ),
  }),
  imageText: z.object({
    ...base,
    variant: z.enum(["imageLeft", "imageRight"]).catch("imageRight"),
    tone,
    title: txt(80),
    text: txt(1200),
    image: url,
    buttonLabel: txt(28),
    buttonAction: action,
    buttonLink: link,
  }),
  testimonials: z.object({
    ...base,
    variant: z.enum(["cards", "spotlight"]).catch("cards"),
    tone,
    title: txt(70, "What students say"),
    items: list(
      z.object({ quote: txt(400), name: txt(60), detail: txt(60), photo: url }),
      9,
    ),
  }),
  faq: z.object({
    ...base,
    variant: z.enum(["accordion", "columns"]).catch("accordion"),
    tone,
    title: txt(70, "Frequently asked questions"),
    items: list(z.object({ question: txt(160), answer: txt(800) }), 15),
  }),
  cta: z.object({
    ...base,
    variant: z.enum(["band", "card"]).catch("band"),
    title: txt(90, "Ready to start learning?"),
    subtitle: txt(200),
    buttonLabel: txt(28, "Join the academy"),
    buttonAction: action,
    buttonLink: link,
  }),
  contact: z.object({
    ...base,
    variant: z.enum(["cards", "split"]).catch("cards"),
    tone,
    title: txt(70, "Get in touch"),
    subtitle: txt(200),
  }),
  video: z.object({
    ...base,
    variant: z.enum(["wide", "beside"]).catch("wide"),
    tone,
    title: txt(80),
    text: txt(600),
    youtube: z.string().catch("").transform((s) => youtubeIdFrom(s.slice(0, 200))),
  }),
  gallery: z.object({
    ...base,
    variant: z.enum(["grid", "strip"]).catch("grid"),
    tone,
    title: txt(70),
    images: list(z.object({ url, alt: txt(120) }), 12),
  }),
  logos: z.object({
    ...base,
    tone,
    title: txt(70, "Trusted by"),
    items: list(z.object({ url, alt: txt(80) }), 12),
  }),
  text: z.object({
    ...base,
    variant: z.enum(["narrow", "wide"]).catch("narrow"),
    tone,
    title: txt(80),
    body: txt(4000),
  }),
} as const;

export type BlockType = keyof typeof schemas;
export type BlockProps<T extends BlockType = BlockType> = z.infer<(typeof schemas)[T]>;
export type BlockData<T extends BlockType = BlockType> = { type: T; props: BlockProps<T> };
export type AnyBlock = { [K in BlockType]: BlockData<K> }[BlockType];
export type PageData = { root: { props: { title: string } }; content: AnyBlock[] };

export const BLOCK_TYPES = Object.keys(schemas) as BlockType[];
export const MAX_BLOCKS = 40;
export const MAX_PAGE_BYTES = 200_000;

// ---------- editor metadata ------------------------------------------------------------------

export type FieldDef =
  | { key: string; label: string; kind: "text"; max: number; placeholder?: string; ai?: boolean }
  | { key: string; label: string; kind: "textarea"; max: number; placeholder?: string; ai?: boolean; rows?: number }
  | { key: string; label: string; kind: "image"; hint?: string; aspect?: "wide" | "square" | "portrait" }
  | { key: string; label: string; kind: "toggle"; hint?: string }
  | { key: string; label: string; kind: "choice"; options: { value: string; label: string }[]; hint?: string }
  | { key: string; label: string; kind: "multi"; options: { value: string; label: string }[]; hint?: string }
  | { key: string; label: string; kind: "number"; min: number; max: number; hint?: string }
  | { key: string; label: string; kind: "video" }
  | { key: string; label: string; kind: "courses" }
  | { key: string; label: string; kind: "button"; actionKey: string; linkKey: string }
  | { key: string; label: string; kind: "list"; itemLabel: string; max: number; fields: FieldDef[]; titleKey: string };

export type BlockMeta = {
  label: string;
  description: string;
  icon: string;
  group: "Essentials" | "Your academy" | "Content" | "Media";
  /** Reads academy data (courses, classes, staff, counts) and updates by itself. */
  live: boolean;
  /** Hidden on the public site when it has nothing to show. */
  hidesWhenEmpty: boolean;
  variants: { value: string; label: string }[];
  fields: FieldDef[];
  summary: (props: Record<string, unknown>) => string;
};

const TONE_FIELD: FieldDef = {
  key: "tone",
  label: "Background",
  kind: "choice",
  options: [
    { value: "plain", label: "Plain" },
    { value: "tinted", label: "Tinted" },
    { value: "dark", label: "Dark" },
  ],
};
const str = (v: unknown) => (typeof v === "string" ? v : "");
const count = (v: unknown, noun: string) => {
  const n = Array.isArray(v) ? v.length : 0;
  return n === 0 ? `No ${noun}s yet` : `${n} ${noun}${n === 1 ? "" : "s"}`;
};

export const BLOCKS: Record<BlockType, BlockMeta> = {
  hero: {
    label: "Hero",
    description: "Big welcome with your headline and main button",
    icon: "hero",
    group: "Essentials",
    live: false,
    hidesWhenEmpty: false,
    variants: [
      { value: "split", label: "Split image" },
      { value: "centered", label: "Centred" },
      { value: "band", label: "Colour band" },
      { value: "photo", label: "Full photo" },
    ],
    fields: [
      { key: "title", label: "Headline", kind: "text", max: 90, ai: true, placeholder: "Pass Grade 12 maths with confidence" },
      { key: "subtitle", label: "Supporting line", kind: "textarea", max: 240, ai: true, rows: 3 },
      { key: "image", label: "Image", kind: "image", aspect: "wide", hint: "A real photo of you or your class works best." },
      { key: "primary", label: "Main button", kind: "button", actionKey: "primaryAction", linkKey: "primaryLink" },
      { key: "secondary", label: "Second button (optional)", kind: "button", actionKey: "secondaryAction", linkKey: "secondaryLink" },
      { key: "showProof", label: "Show student count under the buttons", kind: "toggle", hint: "Uses your real numbers and hides below 10 students." },
    ],
    summary: (p) => str(p.title) || "Add a headline",
  },
  courses: {
    label: "Course grid",
    description: "Your published courses, always up to date",
    icon: "courses",
    group: "Your academy",
    live: true,
    hidesWhenEmpty: true,
    variants: [
      { value: "grid", label: "Grid" },
      { value: "featured", label: "Featured first" },
      { value: "list", label: "List" },
    ],
    fields: [
      { key: "title", label: "Title", kind: "text", max: 70 },
      { key: "subtitle", label: "Intro", kind: "textarea", max: 200, rows: 2 },
      {
        key: "mode",
        label: "Which courses",
        kind: "choice",
        options: [
          { value: "latest", label: "Newest published" },
          { value: "picked", label: "Pick by hand" },
        ],
      },
      { key: "courseIds", label: "Courses", kind: "courses" },
      { key: "limit", label: "How many", kind: "number", min: 1, max: 12 },
      TONE_FIELD,
    ],
    summary: (p) => str(p.title) || "Courses",
  },
  stats: {
    label: "Stats",
    description: "Real counts of students, courses and lessons",
    icon: "stats",
    group: "Your academy",
    live: true,
    hidesWhenEmpty: true,
    variants: [
      { value: "row", label: "Row" },
      { value: "cards", label: "Cards" },
    ],
    fields: [
      { key: "title", label: "Title (optional)", kind: "text", max: 70 },
      {
        key: "show",
        label: "Numbers to show",
        kind: "multi",
        hint: "Counted from your academy. Numbers below 10 are hidden.",
        options: [
          { value: "students", label: "Students" },
          { value: "courses", label: "Courses" },
          { value: "lessons", label: "Lessons completed" },
          { value: "certificates", label: "Certificates" },
          { value: "classes", label: "Live classes held" },
        ],
      },
      TONE_FIELD,
    ],
    summary: (p) => (Array.isArray(p.show) ? `${p.show.length} live numbers` : "Live numbers"),
  },
  instructor: {
    label: "Instructor",
    description: "Introduce yourself or your teaching team",
    icon: "instructor",
    group: "Your academy",
    live: true,
    hidesWhenEmpty: false,
    variants: [
      { value: "single", label: "One teacher" },
      { value: "team", label: "Whole team" },
    ],
    fields: [
      { key: "title", label: "Title", kind: "text", max: 70 },
      { key: "name", label: "Name", kind: "text", max: 60, placeholder: "Leave empty to use your profile" },
      { key: "role", label: "Role or qualification", kind: "text", max: 80 },
      { key: "bio", label: "Short bio", kind: "textarea", max: 700, ai: true, rows: 5 },
      { key: "photo", label: "Photo", kind: "image", aspect: "portrait", hint: "Leave empty to use your profile photo." },
      { key: "highlights", label: "Highlights", kind: "list", itemLabel: "highlight", max: 4, titleKey: "text", fields: [{ key: "text", label: "Highlight", kind: "text", max: 60 }] },
      TONE_FIELD,
    ],
    summary: (p) => str(p.name) || "From your profile",
  },
  live: {
    label: "Live classes",
    description: "Your next scheduled sessions",
    icon: "live",
    group: "Your academy",
    live: true,
    hidesWhenEmpty: true,
    variants: [
      { value: "list", label: "List" },
      { value: "cards", label: "Cards" },
    ],
    fields: [
      { key: "title", label: "Title", kind: "text", max: 70 },
      { key: "subtitle", label: "Intro", kind: "textarea", max: 200, rows: 2 },
      { key: "limit", label: "How many", kind: "number", min: 1, max: 8 },
      TONE_FIELD,
    ],
    summary: (p) => str(p.title) || "Upcoming classes",
  },
  pricing: {
    label: "Pricing",
    description: "Course prices or your own plans",
    icon: "pricing",
    group: "Your academy",
    live: true,
    hidesWhenEmpty: true,
    variants: [
      { value: "cards", label: "Cards" },
      { value: "compact", label: "Compact" },
    ],
    fields: [
      { key: "title", label: "Title", kind: "text", max: 70 },
      { key: "subtitle", label: "Intro", kind: "textarea", max: 200, rows: 2 },
      {
        key: "source",
        label: "Show",
        kind: "choice",
        options: [
          { value: "courses", label: "Course prices" },
          { value: "plans", label: "My own plans" },
        ],
      },
      {
        key: "plans",
        label: "Plans",
        kind: "list",
        itemLabel: "plan",
        max: 4,
        titleKey: "name",
        fields: [
          { key: "name", label: "Plan name", kind: "text", max: 40 },
          { key: "price", label: "Price", kind: "text", max: 20, placeholder: "K350" },
          { key: "period", label: "Per", kind: "text", max: 20, placeholder: "month" },
          { key: "features", label: "What's included (one per line)", kind: "textarea", max: 400, rows: 4 },
          { key: "buttonLabel", label: "Button text", kind: "text", max: 24 },
          { key: "highlight", label: "Highlight this plan", kind: "toggle" },
        ],
      },
      TONE_FIELD,
    ],
    summary: (p) => (p.source === "plans" ? count(p.plans, "plan") : "Course prices"),
  },
  features: {
    label: "Features",
    description: "What students get when they join",
    icon: "features",
    group: "Content",
    live: false,
    hidesWhenEmpty: true,
    variants: [
      { value: "cards", label: "Cards" },
      { value: "checklist", label: "Checklist" },
      { value: "split", label: "Title beside" },
    ],
    fields: [
      { key: "title", label: "Title", kind: "text", max: 70, ai: true },
      { key: "subtitle", label: "Intro", kind: "textarea", max: 200, rows: 2 },
      {
        key: "items",
        label: "Features",
        kind: "list",
        itemLabel: "feature",
        max: 9,
        titleKey: "title",
        fields: [
          {
            key: "icon",
            label: "Icon",
            kind: "choice",
            options: [
              { value: "check", label: "Tick" },
              { value: "video", label: "Video" },
              { value: "book", label: "Book" },
              { value: "award", label: "Award" },
              { value: "users", label: "People" },
              { value: "clock", label: "Time" },
              { value: "chat", label: "Chat" },
              { value: "chart", label: "Progress" },
              { value: "phone", label: "Phone" },
              { value: "star", label: "Star" },
            ],
          },
          { key: "title", label: "Title", kind: "text", max: 50 },
          { key: "text", label: "Description", kind: "textarea", max: 180, rows: 2 },
        ],
      },
      TONE_FIELD,
    ],
    summary: (p) => count(p.items, "feature"),
  },
  imageText: {
    label: "Image and text",
    description: "Your story beside a photo",
    icon: "imageText",
    group: "Content",
    live: false,
    hidesWhenEmpty: true,
    variants: [
      { value: "imageRight", label: "Image right" },
      { value: "imageLeft", label: "Image left" },
    ],
    fields: [
      { key: "title", label: "Title", kind: "text", max: 80, ai: true },
      { key: "text", label: "Text", kind: "textarea", max: 1200, ai: true, rows: 6 },
      { key: "image", label: "Image", kind: "image", aspect: "square" },
      { key: "button", label: "Button (optional)", kind: "button", actionKey: "buttonAction", linkKey: "buttonLink" },
      TONE_FIELD,
    ],
    summary: (p) => str(p.title) || "Add a title",
  },
  testimonials: {
    label: "Testimonials",
    description: "Quotes from real students",
    icon: "testimonials",
    group: "Content",
    live: false,
    hidesWhenEmpty: true,
    variants: [
      { value: "cards", label: "Cards" },
      { value: "spotlight", label: "One at a time" },
    ],
    fields: [
      { key: "title", label: "Title", kind: "text", max: 70 },
      {
        key: "items",
        label: "Quotes",
        kind: "list",
        itemLabel: "quote",
        max: 9,
        titleKey: "name",
        fields: [
          { key: "quote", label: "What they said", kind: "textarea", max: 400, rows: 4 },
          { key: "name", label: "Name", kind: "text", max: 60 },
          { key: "detail", label: "Detail", kind: "text", max: 60, placeholder: "Grade 12, 2026" },
          { key: "photo", label: "Photo (optional)", kind: "image", aspect: "square" },
        ],
      },
      TONE_FIELD,
    ],
    summary: (p) => count(p.items, "quote"),
  },
  faq: {
    label: "FAQ",
    description: "Answers to common questions",
    icon: "faq",
    group: "Content",
    live: false,
    hidesWhenEmpty: true,
    variants: [
      { value: "accordion", label: "Accordion" },
      { value: "columns", label: "Two columns" },
    ],
    fields: [
      { key: "title", label: "Title", kind: "text", max: 70 },
      {
        key: "items",
        label: "Questions",
        kind: "list",
        itemLabel: "question",
        max: 15,
        titleKey: "question",
        fields: [
          { key: "question", label: "Question", kind: "text", max: 160 },
          { key: "answer", label: "Answer", kind: "textarea", max: 800, rows: 4 },
        ],
      },
      TONE_FIELD,
    ],
    summary: (p) => count(p.items, "question"),
  },
  cta: {
    label: "Call to action",
    description: "A closing invitation to join",
    icon: "cta",
    group: "Essentials",
    live: false,
    hidesWhenEmpty: false,
    variants: [
      { value: "band", label: "Full band" },
      { value: "card", label: "Card" },
    ],
    fields: [
      { key: "title", label: "Title", kind: "text", max: 90, ai: true },
      { key: "subtitle", label: "Supporting line", kind: "textarea", max: 200, rows: 2 },
      { key: "button", label: "Button", kind: "button", actionKey: "buttonAction", linkKey: "buttonLink" },
    ],
    summary: (p) => str(p.title) || "Closing invitation",
  },
  contact: {
    label: "Contact",
    description: "WhatsApp, email and location from your profile",
    icon: "contact",
    group: "Essentials",
    live: true,
    hidesWhenEmpty: true,
    variants: [
      { value: "cards", label: "Cards" },
      { value: "split", label: "Split" },
    ],
    fields: [
      { key: "title", label: "Title", kind: "text", max: 70 },
      { key: "subtitle", label: "Intro", kind: "textarea", max: 200, rows: 2 },
      TONE_FIELD,
    ],
    summary: () => "From your academy profile",
  },
  video: {
    label: "Video",
    description: "A YouTube introduction",
    icon: "video",
    group: "Media",
    live: false,
    hidesWhenEmpty: true,
    variants: [
      { value: "wide", label: "Wide" },
      { value: "beside", label: "Beside text" },
    ],
    fields: [
      { key: "youtube", label: "YouTube link", kind: "video" },
      { key: "title", label: "Title", kind: "text", max: 80 },
      { key: "text", label: "Text", kind: "textarea", max: 600, rows: 4 },
      TONE_FIELD,
    ],
    summary: (p) => (str(p.youtube) ? str(p.title) || "YouTube video" : "Add a YouTube link"),
  },
  gallery: {
    label: "Gallery",
    description: "Photos of your classes and students",
    icon: "gallery",
    group: "Media",
    live: false,
    hidesWhenEmpty: true,
    variants: [
      { value: "grid", label: "Grid" },
      { value: "strip", label: "Scrolling strip" },
    ],
    fields: [
      { key: "title", label: "Title", kind: "text", max: 70 },
      {
        key: "images",
        label: "Photos",
        kind: "list",
        itemLabel: "photo",
        max: 12,
        titleKey: "alt",
        fields: [
          { key: "url", label: "Photo", kind: "image", aspect: "square" },
          { key: "alt", label: "Describe the photo", kind: "text", max: 120 },
        ],
      },
      TONE_FIELD,
    ],
    summary: (p) => count(p.images, "photo"),
  },
  logos: {
    label: "Partners",
    description: "Logos of schools or companies you work with",
    icon: "logos",
    group: "Media",
    live: false,
    hidesWhenEmpty: true,
    variants: [],
    fields: [
      { key: "title", label: "Title", kind: "text", max: 70 },
      {
        key: "items",
        label: "Logos",
        kind: "list",
        itemLabel: "logo",
        max: 12,
        titleKey: "alt",
        fields: [
          { key: "url", label: "Logo", kind: "image", aspect: "wide" },
          { key: "alt", label: "Organisation name", kind: "text", max: 80 },
        ],
      },
      TONE_FIELD,
    ],
    summary: (p) => count(p.items, "logo"),
  },
  text: {
    label: "Text",
    description: "A paragraph, notice or policy",
    icon: "text",
    group: "Content",
    live: false,
    hidesWhenEmpty: true,
    variants: [
      { value: "narrow", label: "Narrow" },
      { value: "wide", label: "Wide" },
    ],
    fields: [
      { key: "title", label: "Title", kind: "text", max: 80 },
      { key: "body", label: "Text", kind: "textarea", max: 4000, ai: true, rows: 8 },
      TONE_FIELD,
    ],
    summary: (p) => str(p.title) || str(p.body).slice(0, 50) || "Add text",
  },
};

// ---------- parsing -------------------------------------------------------------------------

let idCounter = 0;
export function newBlockId(): string {
  idCounter = (idCounter + 1) % 1_000_000;
  return `b${Date.now().toString(36)}${idCounter.toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

export function parseBlock(raw: unknown): AnyBlock | null {
  if (!raw || typeof raw !== "object") return null;
  const { type, props } = raw as { type?: unknown; props?: unknown };
  if (typeof type !== "string" || !(type in schemas)) return null;
  const schema = schemas[type as BlockType];
  const parsed = schema.safeParse(props && typeof props === "object" ? props : {});
  if (!parsed.success) return null;
  return { type, props: parsed.data } as AnyBlock;
}

/** Never throws. Drops unknown blocks, caps the count, guarantees unique ids. */
export function parsePageData(raw: unknown): PageData {
  const obj = raw && typeof raw === "object" ? (raw as { root?: unknown; content?: unknown }) : {};
  const rootProps =
    obj.root && typeof obj.root === "object" && (obj.root as { props?: unknown }).props
      ? ((obj.root as { props: Record<string, unknown> }).props)
      : {};
  const title = typeof rootProps.title === "string" ? rootProps.title.slice(0, 80) : "";
  const content: AnyBlock[] = [];
  const seen = new Set<string>();
  for (const item of Array.isArray(obj.content) ? obj.content : []) {
    if (content.length >= MAX_BLOCKS) break;
    const block = parseBlock(item);
    if (!block) continue;
    if (!block.props.id || seen.has(block.props.id)) block.props.id = newBlockId();
    seen.add(block.props.id);
    content.push(block);
  }
  return { root: { props: { title } }, content };
}

export function createBlock<T extends BlockType>(type: T, overrides: Partial<BlockProps<T>> = {}): BlockData<T> {
  const parsed = schemas[type].parse({ ...overrides, id: newBlockId() }) as BlockProps<T>;
  return { type, props: parsed };
}

export function emptyPage(title = ""): PageData {
  return { root: { props: { title } }, content: [] };
}
