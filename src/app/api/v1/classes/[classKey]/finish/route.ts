import { endpoint } from "@/server/endpoint";
import { finish } from "@/server/classes/live";

export const POST = endpoint("finishClass", ({ db, userId, params, body }) => finish(db, userId, params.classKey, body));
