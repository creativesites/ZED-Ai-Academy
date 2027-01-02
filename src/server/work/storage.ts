import "server-only";
import { createHash, randomUUID } from "node:crypto";
import { CLASSROOM_MATERIALS_BUCKET, extractClassroomStoragePath, signClassroomStorageUrls } from "@/lib/storage/classroom-bucket";
import type { FileRef, T, UploadRequest, Uploaded } from "../contract";
import type { Db } from "../db";
import { ApiError, notAllowed } from "../errors";
import { placesOf, requireStaff } from "../academy/members";
import { typeOf } from "./kinds";

/** Long enough to read a page and open what's on it. */
const LINK_SECONDS = 3 * 3600;

type Use = T<typeof UploadRequest>["use"];
/** The website puts files in the same places. Each person has a folder, so nobody can claim someone else's file. */
const folderOf = (use: Use, academyId: string, userId: string) =>
  `${academyId}/${use === "answer" ? "submissions" : use === "homework" ? "assignments" : use === "message" ? "discussions" : "files"}/${userId}/`;

/** Files go straight from the device to storage, never through our own server. */
export async function startUpload(db: Db, userId: string, r: T<typeof UploadRequest>) {
  const member = (r.use === "answer" || r.use === "message") && (await placesOf(db, userId)).ids.includes(r.academyId);
  if (r.use === "answer" && !member) throw notAllowed("You're not in this academy.");
  // An owner may not be on the list of members.
  if (!member) await requireStaff(r.academyId, userId);
  const type = typeOf(r.name);
  if (!type) throw new ApiError(415, "file_type", "This kind of file can't be sent. Try a PDF, a document, a picture, sound or video.");
  const safe = r.name.normalize("NFKD").replace(/[^\w.-]+/g, "_").slice(-80);
  const path = `${folderOf(r.use, r.academyId, userId)}${randomUUID()}_${safe}`;
  const { data, error } = await db.storage.from(CLASSROOM_MATERIALS_BUCKET).createSignedUploadUrl(path);
  if (error || !data) throw new Error(`upload address: ${error?.message}`);
  return { path, url: data.signedUrl, type };
}

/** Checks that a file is this person's, for this use, and really arrived. Returns its size. */
export async function takeUpload(db: Db, userId: string, academyId: string, use: Use, file: T<typeof Uploaded>) {
  const folder = folderOf(use, academyId, userId);
  if (!file.path.startsWith(folder) || !/^[\w.-]+$/.test(file.path.slice(folder.length))) throw notAllowed("That file isn't yours to send.");
  const { data } = await db.storage.from(CLASSROOM_MATERIALS_BUCKET).info(file.path);
  if (!data) throw new ApiError(409, "file_missing", `${file.name} didn't arrive. Try sending it again.`);
  return data.size ?? 0;
}

/** Best effort: a file left behind costs a little, a failed request costs the person their work. */
export async function dropFiles(db: Db, stored: (string | null | undefined)[]) {
  const paths = stored.flatMap((s) => extractClassroomStoragePath(s) ?? []);
  if (!paths.length) return;
  const { error } = await db.storage.from(CLASSROOM_MATERIALS_BUCKET).remove(paths);
  if (error) console.error("[api/v1] could not remove files", error.message);
}

export const keyOf = (stored: string) => createHash("sha256").update(extractClassroomStoragePath(stored) ?? stored).digest("hex").slice(0, 32);

export type Stored = { url: string | null; name: string | null; size: number | string | null };
/** Turns stored files into ones that can be opened. A file that is gone, or was never ours, is left out. */
export async function fileRefs(db: Db, files: Stored[]) {
  const links = await signClassroomStorageUrls(db as Parameters<typeof signClassroomStorageUrls>[0], files.map((f) => f.url), LINK_SECONDS);
  return (f: Stored): T<typeof FileRef> | null => {
    const url = f.url && links.get(f.url);
    return url ? { key: keyOf(f.url!), name: f.name?.trim() || nameFrom(f.url!), size: Number(f.size) || 0, url } : null;
  };
}
/** Storage names start with a time or an id. */
const nameFrom = (stored: string) => (extractClassroomStoragePath(stored) ?? "").split("/").pop()!.replace(/^([0-9a-f-]{36}|\d{10,})[_-]/, "") || "File";
