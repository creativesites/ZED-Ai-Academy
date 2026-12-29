import type { FileKind, T } from "../contract";

type Kind = T<typeof FileKind>;
/** Every file the storage bucket takes, by ending. */
const TYPES: Record<string, [type: string, kind: Kind]> = {
  pdf: ["application/pdf", "document"],
  doc: ["application/msword", "document"],
  docx: ["application/vnd.openxmlformats-officedocument.wordprocessingml.document", "document"],
  txt: ["text/plain", "document"],
  md: ["text/markdown", "document"],
  ppt: ["application/vnd.ms-powerpoint", "slides"],
  pptx: ["application/vnd.openxmlformats-officedocument.presentationml.presentation", "slides"],
  xls: ["application/vnd.ms-excel", "sheet"],
  xlsx: ["application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "sheet"],
  csv: ["text/csv", "sheet"],
  jpg: ["image/jpeg", "picture"], jpeg: ["image/jpeg", "picture"], png: ["image/png", "picture"], webp: ["image/webp", "picture"], gif: ["image/gif", "picture"],
  mp4: ["video/mp4", "video"], webm: ["video/webm", "video"], mov: ["video/quicktime", "video"],
  mp3: ["audio/mpeg", "audio"], wav: ["audio/wav", "audio"],
  zip: ["application/zip", "other"],
};
const of = (name: string) => TYPES[name.split(/[?#]/)[0].split(".").pop()!.toLowerCase()];
/** Null for a kind that can't be stored. */
export const typeOf = (name: string): string | null => of(name)?.[0] ?? null;
export const kindOf = (name: string): Kind => of(name)?.[1] ?? "other";

/** What the website calls it. */
export const materialType = (kind: Kind) => (kind === "slides" || kind === "link" || kind === "video" ? kind : kind === "sheet" ? "worksheet" : "document");
