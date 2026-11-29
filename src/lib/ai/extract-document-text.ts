import {
  CLASSROOM_MATERIALS_BUCKET,
  extractClassroomStoragePath,
} from "@/lib/storage/classroom-bucket";
import { extractTextFromBuffer } from "./extract-text-buffer";

export { extractTextFromBuffer };

/**
 * Downloads a classroom material file from private Supabase Storage and extracts plain text.
 */
export async function extractTextFromMaterialUrl(
  supabase: any,
  fileUrl: string,
  mimeType?: string | null,
  fileName?: string | null
): Promise<string> {
  if (!fileUrl) return "";
  try {
    const storagePath = extractClassroomStoragePath(fileUrl) || fileUrl;
    if (storagePath.startsWith("http://") || storagePath.startsWith("https://")) {
      return "";
    }

    const { data, error } = await supabase.storage
      .from(CLASSROOM_MATERIALS_BUCKET)
      .download(storagePath);

    if (error || !data) return "";

    const arrayBuf = await data.arrayBuffer();
    const buf = Buffer.from(arrayBuf);
    if (buf.byteLength > 8 * 1024 * 1024) return "";

    return extractTextFromBuffer(buf, mimeType, fileName || storagePath);
  } catch {
    return "";
  }
}
