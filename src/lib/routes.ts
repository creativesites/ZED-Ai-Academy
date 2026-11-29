/**
 * Canonical route builders for academy, classroom, admin, and course paths.
 */

function normalizeSubPath(path: string): string {
  if (!path || path === "/") return "";
  return path.startsWith("/") ? path : `/${path}`;
}

export function academyPath(slug: string, path = "", basePath?: string): string {
  const clean = normalizeSubPath(path);
  if (typeof basePath === "string") {
    return `${basePath}${clean}` || "/";
  }
  return `/academy/${slug}${clean}`;
}

export function classroomPath(slug: string, path = "", basePath?: string): string {
  return academyPath(slug, `/classroom${normalizeSubPath(path)}`, basePath);
}

export function adminPath(slug: string, path = "", basePath?: string): string {
  return academyPath(slug, `/admin${normalizeSubPath(path)}`, basePath);
}

export function classesAdminPath(slug: string, path = "", basePath?: string): string {
  return adminPath(slug, `/classes${normalizeSubPath(path)}`, basePath);
}

export function coursePath(slug: string, courseSlug: string, basePath?: string): string {
  return academyPath(slug, `/courses/${courseSlug}`, basePath);
}

export function learnPath(courseSlug: string, lessonId?: string): string {
  const base = `/courses/${courseSlug}/learn`;
  return lessonId ? `${base}?lesson=${encodeURIComponent(lessonId)}` : base;
}
