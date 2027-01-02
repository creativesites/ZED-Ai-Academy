import { endpoint } from "@/server/endpoint";
import { attend } from "@/server/classes/live";

export const POST = endpoint("attendClass", ({ db, userId, params, body }) => attend(db, userId, params.classKey, body.here));
