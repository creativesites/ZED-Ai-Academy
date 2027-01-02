import "server-only";
import type { ClassFile, ClassFileDraft, T } from "../contract";
import { must, type Db } from "../db";
import { ApiError, notFound } from "../errors";
import { iso } from "../shapes";
import { placesOf, requireGroup, requireStaff, studentsOf, tellPeople } from "../academy/members";
import { extractClassroomStoragePath } from "@/lib/storage/classroom-bucket";
import { kindOf, materialType } from "./kinds";
import { dropFiles, fileRefs, takeUpload } from "./storage";

/** The website's classroom_materials and classroom_folders. */
type Row = {
  id: string; company_id: string; cohort_id: string | null; title: string; description: string | null; material_type: string; file_url: string | null;
  file_size_bytes: number | null; is_pinned: boolean | null; is_published: boolean | null; requires_acknowledgement: boolean | null; created_at: string;
  classroom_groups: { name: string } | null; classroom_folders: { name: string } | null; companies: { slug: string };
};
const COLUMNS = "id, company_id, cohort_id, title, description, material_type, file_url, file_size_bytes, is_pinned, is_published, requires_acknowledgement, created_at, classroom_groups(name), classroom_folders(name), companies!inner(slug)";

async function shape(db: Db, userId: string, rows: Row[]): Promise<T<typeof ClassFile>[]> {
  const asks = rows.filter((r) => r.requires_acknowledgement).map((r) => r.id);
  const [ref, said] = await Promise.all([
    fileRefs(db, rows.map((r) => ({ url: r.file_url, name: null, size: r.file_size_bytes }))),
    asks.length ? must(db.from("class_document_acknowledgements").select("document_id").eq("student_id", userId).in("document_id", asks)) : [],
  ]);
  const confirmed = new Set((said ?? []).map((s) => s.document_id as string));
  return rows.map((r) => {
    const file = ref({ url: r.file_url, name: null, size: r.file_size_bytes });
    const link = !file && r.file_url && !extractClassroomStoragePath(r.file_url) && /^https?:\/\//i.test(r.file_url) ? r.file_url : null;
    return {
      id: r.id, academyId: r.company_id, title: r.title, note: r.description, folder: r.classroom_folders?.name ?? null,
      group: r.classroom_groups?.name ?? null, groupId: r.cohort_id, kind: file ? kindOf(file.name) : link ? "link" : "other",
      pinned: !!r.is_pinned, shared: !!r.is_published, at: iso(r.created_at), file, link,
      mustConfirm: !!r.requires_acknowledgement, confirmed: confirmed.has(r.id),
    };
  });
}
const newest = (db: Db, ids: string[]) => db.from("classroom_materials").select(COLUMNS).in("company_id", ids)
  .order("is_pinned", { ascending: false }).order("created_at", { ascending: false }).limit(500);

export async function getFiles(db: Db, userId: string) {
  const { ids, open } = await placesOf(db, userId);
  if (!ids.length) return { files: [] };
  const rows = (await must(newest(db, ids).eq("is_published", true))) as unknown as Row[];
  return { files: await shape(db, userId, rows.filter((r) => open(r.cohort_id))) };
}

async function find(db: Db, fileId: string) {
  const r = (await must(db.from("classroom_materials").select(COLUMNS).eq("id", fileId).maybeSingle())) as unknown as Row | null;
  if (!r) throw notFound("That file");
  return r;
}

export async function confirmFile(db: Db, userId: string, fileId: string) {
  const [r, places] = await Promise.all([find(db, fileId), placesOf(db, userId)]);
  if (!r.is_published || !places.ids.includes(r.company_id) || !places.open(r.cohort_id)) throw notFound("That file");
  await must(db.from("class_document_acknowledgements").upsert(
    { document_id: fileId, student_id: userId, company_id: r.company_id }, { onConflict: "document_id,student_id", ignoreDuplicates: true }));
  return { ok: true };
}

export async function getAcademyFiles(db: Db, userId: string, academyId: string) {
  await requireStaff(academyId, userId);
  return { files: await shape(db, userId, (await must(newest(db, [academyId]))) as unknown as Row[]) };
}

async function folderId(db: Db, academyId: string, name: string | null) {
  if (!name) return null;
  const rows = await must(db.from("classroom_folders").select("id, name").eq("company_id", academyId));
  const same = (rows ?? []).find((f) => f.name.trim().toLowerCase() === name.toLowerCase());
  return (same ?? (await must(db.from("classroom_folders").insert({ company_id: academyId, name }).select("id").single())))!.id as string;
}
async function draft(db: Db, userId: string, academyId: string, d: T<typeof ClassFileDraft>) {
  if (d.upload && d.link) throw new ApiError(400, "bad_request", "Choose a file or a link, not both.");
  await requireGroup(db, academyId, d.groupId);
  const size = d.upload ? await takeUpload(db, userId, academyId, "file", d.upload) : 0;
  return {
    title: d.title, description: d.note || null, folder_id: await folderId(db, academyId, d.folder), cohort_id: d.groupId,
    is_pinned: d.pinned, is_published: d.shared,
    ...(d.upload ? { file_url: d.upload.path, file_size_bytes: size, material_type: materialType(kindOf(d.upload.name)) } : {}),
    ...(d.link ? { file_url: d.link, file_size_bytes: 0, material_type: "link" } : {}),
  };
}
async function announce(db: Db, userId: string, r: Row) {
  const people = (await studentsOf(db, r.company_id, r.cohort_id)).map((p) => p.id).filter((id) => id !== userId), slug = r.companies.slug;
  await tellPeople(db, people, { type: "material", title: `New file: ${r.title}`, body: r.classroom_folders ? `In ${r.classroom_folders.name}.` : "In your files.",
    data: { material_id: r.id, company_id: r.company_id, company_slug: slug, url: `/academy/${slug}/classroom` } });
}

export async function addFile(db: Db, userId: string, academyId: string, d: T<typeof ClassFileDraft>) {
  await requireStaff(academyId, userId);
  if (!d.upload && !d.link) throw new ApiError(400, "empty", "Choose a file or add a link first.");
  const row = await draft(db, userId, academyId, d);
  const made = await must(db.from("classroom_materials").insert({ ...row, company_id: academyId, author_id: userId }).select("id").single());
  const r = await find(db, made!.id);
  if (d.shared) await announce(db, userId, r);
  return (await shape(db, userId, [r]))[0];
}

export async function changeFile(db: Db, userId: string, fileId: string, d: T<typeof ClassFileDraft>) {
  const before = await find(db, fileId);
  await requireStaff(before.company_id, userId);
  const row = await draft(db, userId, before.company_id, d);
  await must(db.from("classroom_materials").update({ ...row, updated_at: new Date().toISOString() }).eq("id", fileId));
  const r = await find(db, fileId);
  // The website keeps older versions of a file it replaced itself, so those stay.
  if (r.file_url !== before.file_url) {
    const kept = await must(db.from("class_document_versions").select("id").eq("document_id", fileId).limit(1));
    if (!kept?.length) await dropFiles(db, [before.file_url]);
  }
  if (d.shared && !before.is_published) await announce(db, userId, r);
  return (await shape(db, userId, [r]))[0];
}

export async function removeFile(db: Db, userId: string, fileId: string) {
  const r = await find(db, fileId);
  await requireStaff(r.company_id, userId);
  const versions = await must(db.from("class_document_versions").select("file_url").eq("document_id", fileId));
  await must(db.from("classroom_materials").delete().eq("id", fileId));
  await dropFiles(db, [r.file_url, ...(versions ?? []).map((v) => v.file_url as string)]);
  return { ok: true };
}
