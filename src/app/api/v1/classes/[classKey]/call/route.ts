import { endpoint } from "@/server/endpoint";
import { call } from "@/server/classes/live";

export const POST = endpoint("callClass", ({ db, userId, params, body }) => call(db, userId, params.classKey, body.table ?? null));
