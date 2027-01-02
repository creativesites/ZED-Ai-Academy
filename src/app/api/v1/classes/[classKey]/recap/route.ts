import { endpoint } from "@/server/endpoint";
import { getRecap } from "@/server/classes/live";

export const GET = endpoint("getRecap", ({ db, userId, params }) => getRecap(db, userId, params.classKey));
