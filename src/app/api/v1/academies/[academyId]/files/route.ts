import { endpoint } from "@/server/endpoint";
import { addFile, getAcademyFiles } from "@/server/work/files";

export const GET = endpoint("getAcademyFiles", ({ db, userId, params }) => getAcademyFiles(db, userId, params.academyId));
export const POST = endpoint("addFile", ({ db, userId, params, body }) => addFile(db, userId, params.academyId, body));
