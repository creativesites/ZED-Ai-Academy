import { endpoint } from "@/server/endpoint";
import { startUpload } from "@/server/work/storage";

export const POST = endpoint("startUpload", ({ db, userId, body }) => startUpload(db, userId, body));
