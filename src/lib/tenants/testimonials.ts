/** Pure helpers for testimonials (validation + who the author is). Server- and test-safe. */

export type TestimonialAuthorRole = "owner" | "teacher" | "student" | "company";

export interface TestimonialInput {
  rating: number;
  quote: string;
  authorTitle?: string | null;
}

export const QUOTE_MIN = 20;
export const QUOTE_MAX = 600;

export function validateTestimonialInput(input: TestimonialInput):
  | { ok: true; value: { rating: number; quote: string; authorTitle: string | null } }
  | { ok: false; error: string } {
  const rating = Math.round(Number(input.rating));
  if (!Number.isFinite(rating) || rating < 1 || rating > 5) {
    return { ok: false, error: "Choose a rating from 1 to 5 stars." };
  }
  const quote = (input.quote ?? "").replace(/\s+/g, " ").trim();
  if (quote.length < QUOTE_MIN) return { ok: false, error: `Please write at least ${QUOTE_MIN} characters.` };
  if (quote.length > QUOTE_MAX) return { ok: false, error: `Please keep it under ${QUOTE_MAX} characters.` };
  const title = (input.authorTitle ?? "").replace(/\s+/g, " ").trim().slice(0, 120);
  return { ok: true, value: { rating, quote, authorTitle: title || null } };
}

/** Platform role (profiles.role) → how the author is labelled on the main site. */
export function platformAuthorRole(profileRole: string | null | undefined, isTeamManager = false): TestimonialAuthorRole {
  if (profileRole === "company_admin" || profileRole === "super_admin") return "owner";
  if (profileRole === "teacher" || profileRole === "instructor") return "teacher";
  if (isTeamManager) return "company";
  return "student";
}

/** Academy membership role → label on that academy's page. */
export function academyAuthorRole(memberRole: string | null | undefined, isOwner: boolean): TestimonialAuthorRole {
  if (isOwner || memberRole === "company_admin") return "owner";
  if (memberRole === "teacher" || memberRole === "instructor") return "teacher";
  return "student";
}

export const AUTHOR_ROLE_LABEL: Record<TestimonialAuthorRole, string> = {
  owner: "Academy owner",
  teacher: "Teacher",
  student: "Learner",
  company: "Team manager",
};
