import { endpoint } from "@/server/endpoint";
import { act } from "@/server/classes/live";

export const POST = endpoint("actInClass", ({ db, userId, params, body }) => act(db, userId, params.classKey, body));
