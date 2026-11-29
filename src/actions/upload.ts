"use server";

import { toActionResult } from "@/lib/actions/result";
import { auth } from "@clerk/nextjs/server";
import { randomBytes } from "node:crypto";
import { createServiceClient } from "@/lib/supabase/server";
import { assertCanManageCourse } from "@/lib/courses/course-auth-server";
import { requireTenantStaff } from "@/lib/authz/context-server";

const BUCKET = "courses_media";
// Inline FormData actions remain capped at 4 MB; direct signed uploads allow up to 5 MB images / 25 MB files.
const MAX_INLINE_BYTES = 4 * 1024 * 1024;
const MAX_DIRECT_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_DIRECT_FILE_BYTES = 25 * 1024 * 1024;

/**
 * Extension → content type we serve the file as. Anything not listed is rejected.
 * SVG and HTML are deliberately excluded: the bucket is public and they can carry script.
 */
const ALLOWED: Record<string, { type: string; image: boolean }> = {
  jpg: { type: "image/jpeg", image: true },
  jpeg: { type: "image/jpeg", image: true },
  png: { type: "image/png", image: true },
  webp: { type: "image/webp", image: true },
  gif: { type: "image/gif", image: true },
  avif: { type: "image/avif", image: true },
  pdf: { type: "application/pdf", image: false },
  zip: { type: "application/zip", image: false },
  csv: { type: "text/csv", image: false },
  txt: { type: "text/plain", image: false },
  md: { type: "text/markdown", image: false },
  docx: { type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", image: false },
  xlsx: { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", image: false },
  pptx: { type: "application/vnd.openxmlformats-officedocument.presentationml.presentation", image: false },
};

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SAFE_SEGMENT = /^[A-Za-z0-9_-]{1,64}$/;
const SITE_ASSETS = "site-assets";
const SITE_PREFIX = "site-";

type SupabaseService = ReturnType<typeof createServiceClient>;

async function assertAnyAcademyStaff(supabase: SupabaseService, userId: string) {
  const [{ data: profile }, { data: staffRows }, { data: owned }] = await Promise.all([
    supabase.from("profiles").select("role").eq("id", userId).maybeSingle(),
    supabase
      .from("company_members")
      .select("role")
      .eq("profile_id", userId)
      .eq("status", "active")
      .neq("role", "learner")
      .limit(1),
    supabase.from("companies").select("id").eq("admin_id", userId).limit(1),
  ]);
  const isStaff =
    (profile?.role && profile.role !== "learner") || (staffRows?.length ?? 0) > 0 || (owned?.length ?? 0) > 0;
  if (!isStaff) throw new Error("Only academy staff can upload files here.");
}

/**
 * Work out (and authorise) the top-level storage folder for an upload.
 */
async function authorizeScope(
  supabase: SupabaseService,
  userId: string,
  scope: string,
  tenantSlug: string | null,
) {
  if (scope === SITE_ASSETS && tenantSlug) {
    const { data: company } = await supabase.from("companies").select("id").eq("slug", tenantSlug).maybeSingle();
    if (!company) throw new Error("Academy not found");
    await requireTenantStaff(company.id, userId);
    return `${SITE_PREFIX}${company.id}`;
  }
  if (UUID_RE.test(scope)) {
    const course = await assertCanManageCourse(supabase, scope, userId);
    return course.id;
  }
  if (!SAFE_SEGMENT.test(scope)) throw new Error("Invalid upload location.");
  await assertAnyAcademyStaff(supabase, userId);
  return scope;
}

/**
 * Step 1 of a direct upload: returns a one-time signed upload token so the browser sends the file
 * straight to Supabase Storage without passing through Vercel's 4.5 MB body limit.
 */
async function createMediaUploadImpl(input: {
  courseId: string;
  folder: string;
  fileName: string;
  size: number;
  contentType: string;
  tenantSlug?: string;
}): Promise<{ path: string; token: string; publicUrl: string; bucket: string }> {
  const { userId } = await auth();
  if (!userId) throw new Error("Please sign in again to upload files.");
  if (!input.courseId) throw new Error("Missing upload location.");

  const ext = input.fileName.split(".").pop()?.toLowerCase() ?? "";
  const kind = ALLOWED[ext];
  if (!kind) {
    throw new Error("This file type isn't supported. Use an image, PDF, Office document, CSV, TXT, MD or ZIP.");
  }

  const limit = kind.image ? MAX_DIRECT_IMAGE_BYTES : MAX_DIRECT_FILE_BYTES;
  if (!(input.size > 0)) throw new Error("That file is empty.");
  if (input.size > limit) throw new Error(`File exceeds ${kind.image ? "5 MB" : "25 MB"} limit`);

  const safeFolder = SAFE_SEGMENT.test(input.folder || "misc") ? (input.folder || "misc") : "misc";
  const supabase = createServiceClient();
  const root = await authorizeScope(supabase, userId, input.courseId, input.tenantSlug ?? null);
  const uniqueName = `${Date.now()}-${randomBytes(6).toString("hex")}.${ext}`;
  const path = `${root}/${safeFolder}/${uniqueName}`;

  const { data, error } = await supabase.storage.from(BUCKET).createSignedUploadUrl(path);
  if (error || !data) throw new Error(error?.message ?? "Could not start the upload.");
  const { data: pub } = supabase.storage.from(BUCKET).getPublicUrl(path);
  return { path, token: data.token, publicUrl: pub.publicUrl, bucket: BUCKET };
}

async function uploadMediaImpl(formData: FormData): Promise<{ url: string; name: string; size: number }> {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");

  const file = formData.get("file") as File | null;
  const courseId = formData.get("courseId") as string | null;
  const folder = (formData.get("folder") as string | null) ?? "misc";
  const tenantSlug = (formData.get("tenantSlug") as string | null) || null;

  if (!file || !courseId) throw new Error("Missing file or courseId");
  if (!SAFE_SEGMENT.test(folder)) throw new Error("Invalid folder");

  const supabase = createServiceClient();
  const root = await authorizeScope(supabase, userId, courseId, tenantSlug);

  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  const kind = ALLOWED[ext];
  if (!kind) {
    throw new Error("This file type isn't supported. Use an image, PDF, Office document, CSV, TXT, MD or ZIP.");
  }
  if (file.size > MAX_INLINE_BYTES) {
    throw new Error("File exceeds the 4 MB upload limit. Compress it or link to it instead.");
  }

  const uniqueName = `${Date.now()}-${randomBytes(6).toString("hex")}.${ext}`;
  const path = `${root}/${folder}/${uniqueName}`;

  const buffer = await file.arrayBuffer();
  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(path, buffer, { contentType: kind.type, upsert: false });

  if (error) {
    console.error("[upload] storage upload failed", error);
    throw new Error("Upload failed. Please try again.");
  }

  const { data } = supabase.storage.from(BUCKET).getPublicUrl(path);
  return { url: data.publicUrl, name: file.name, size: file.size };
}

async function deleteMediaImpl(path: string): Promise<void> {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");

  const segments = (path ?? "").split("/");
  if (segments.length !== 3 || segments.some((s) => !s || s === "." || s === "..")) {
    throw new Error("Invalid path");
  }
  const supabase = createServiceClient();
  if (segments[0].startsWith(SITE_PREFIX)) {
    await requireTenantStaff(segments[0].slice(SITE_PREFIX.length), userId);
  } else if (UUID_RE.test(segments[0])) {
    await assertCanManageCourse(supabase, segments[0], userId);
  } else {
    await assertAnyAcademyStaff(supabase, userId);
  }

  const { error } = await supabase.storage.from(BUCKET).remove([path]);
  if (error) {
    console.error("[upload] storage delete failed", error);
    throw new Error("Delete failed. Please try again.");
  }
}

export async function uploadMedia(...args: Parameters<typeof uploadMediaImpl>) {
  return toActionResult("uploadMedia", () => uploadMediaImpl(...args));
}

export async function deleteMedia(...args: Parameters<typeof deleteMediaImpl>) {
  return toActionResult("deleteMedia", () => deleteMediaImpl(...args));
}

export async function createMediaUpload(...args: Parameters<typeof createMediaUploadImpl>) {
  return toActionResult("createMediaUpload", () => createMediaUploadImpl(...args));
}
