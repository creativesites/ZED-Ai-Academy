import { endpoint } from "@/server/endpoint";
import { getWrap } from "@/server/classes/live";

export const GET = endpoint("getWrap", ({ db, userId, params }) => getWrap(db, userId, params.classKey));
