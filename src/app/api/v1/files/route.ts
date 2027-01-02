import { endpoint } from "@/server/endpoint";
import { getFiles } from "@/server/work/files";

export const GET = endpoint("getFiles", ({ db, userId }) => getFiles(db, userId));
