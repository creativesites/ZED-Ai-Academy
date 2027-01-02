import { endpoint } from "@/server/endpoint";
import { changeFile, removeFile } from "@/server/work/files";

export const PUT = endpoint("changeFile", ({ db, userId, params, body }) => changeFile(db, userId, params.fileId, body));
export const DELETE = endpoint("removeFile", ({ db, userId, params }) => removeFile(db, userId, params.fileId));
