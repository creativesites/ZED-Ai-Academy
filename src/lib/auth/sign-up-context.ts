/**
 * Who may sign up from where (docs/LAUNCH_PLAN.md §4).
 *
 * CS Learn is multi-tenant: learners and teachers always sign up *into an academy*.
 * The only academy-less sign-up is an academy owner ("Launch your academy").
 * Anything else is sent to the `/academies` picker.
 */

export type SignUpRole = "student" | "teacher" | "company_admin";

export interface SignUpParams {
  role?: string | null;
  tenant?: string | null;
  redirect_url?: string | null;
  enroll_course?: string | null;
}

export type SignUpDecision =
  | { kind: "owner" }
  /** Learner/teacher sign-up into `tenant` (still needs an "is it active?" check). */
  | { kind: "academy"; tenant: string; role: Exclude<SignUpRole, "company_admin"> | null; redirectPath: string | null }
  /** Course sign-up whose academy must be looked up from the course slug. */
  | { kind: "course"; courseSlug: string; role: Exclude<SignUpRole, "company_admin"> | null }
  | { kind: "pick-academy" };

const SLUG_RE = /^[a-z0-9](?:[a-z0-9-]{0,62})$/;

export function normalizeRole(role: string | null | undefined): SignUpRole | null {
  return role === "student" || role === "teacher" || role === "company_admin" ? role : null;
}

/** Same-site relative path only (no protocol-relative or backslash tricks). */
export function safeRelativePath(raw: string | null | undefined): string | null {
  if (!raw) return null;
  // eslint-disable-next-line no-control-regex
  if (/[\\\u0000-\u001f\u007f]/.test(raw)) return null;
  if (!raw.startsWith("/") || raw.startsWith("//")) return null;
  return raw;
}

/** `/academy/{slug}/...` → slug */
export function academySlugFromPath(path: string | null): string | null {
  if (!path) return null;
  const m = path.match(/^\/academy\/([^/?#]+)/);
  const slug = m?.[1]?.toLowerCase() ?? null;
  return slug && SLUG_RE.test(slug) ? slug : null;
}

export function decideSignUp(params: SignUpParams): SignUpDecision {
  const role = normalizeRole(params.role);
  if (role === "company_admin") return { kind: "owner" };

  const learnerRole = role as Exclude<SignUpRole, "company_admin"> | null;
  const redirectPath = safeRelativePath(params.redirect_url);
  const tenantParam = params.tenant?.toLowerCase() ?? null;
  const tenant =
    (tenantParam && SLUG_RE.test(tenantParam) ? tenantParam : null) ?? academySlugFromPath(redirectPath);

  if (tenant) return { kind: "academy", tenant, role: learnerRole, redirectPath };

  const courseSlug = params.enroll_course?.trim();
  if (courseSlug && /^[A-Za-z0-9-_]{1,200}$/.test(courseSlug)) {
    return { kind: "course", courseSlug, role: learnerRole };
  }

  return { kind: "pick-academy" };
}
