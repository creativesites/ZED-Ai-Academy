import { endpoint } from "@/server/endpoint";
import { confirmFile } from "@/server/work/files";

export const POST = endpoint("confirmFile", ({ db, userId, params }) => confirmFile(db, userId, params.fileId));
