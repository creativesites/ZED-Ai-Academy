import { endpoint } from "@/server/endpoint";
import { setPlan } from "@/server/classes/live";

export const PUT = endpoint("setPlan", ({ db, userId, params, body }) => setPlan(db, userId, params.classKey, body));
