"use client";

import { createMediaUpload } from "@/actions/upload";
import { unwrapAction } from "@/lib/actions/unwrap";
import { createClient } from "@/lib/supabase/client";

const IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"];

/**
 * Uploads an image for an academy's website or brand kit into that academy's own storage folder
 * (site-<companyId>/...). The server checks the user is staff of this academy.
 */
export async function uploadSiteImage(file: File, tenantSlug: string, folder = "site"): Promise<string> {
  if (!IMAGE_TYPES.includes(file.type)) throw new Error("Use a PNG, JPG, WebP or GIF image.");
  if (file.size > 5 * 1024 * 1024) throw new Error("Images must be 5 MB or smaller.");
  const ticket = await unwrapAction(
    createMediaUpload({
      courseId: "site-assets",
      tenantSlug,
      folder,
      fileName: file.name,
      size: file.size,
      contentType: file.type,
    }),
  );
  const { error } = await createClient()
    .storage.from(ticket.bucket)
    .uploadToSignedUrl(ticket.path, ticket.token, file, { contentType: file.type });
  if (error) throw new Error(`Upload failed: ${error.message}`);
  return ticket.publicUrl;
}
