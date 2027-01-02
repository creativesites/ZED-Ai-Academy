import { endpoint } from "@/server/endpoint";
import { leadClass } from "@/server/classes/live";

export const POST = endpoint("leadClass", ({ db, userId, params, body }) => leadClass(db, userId, params.classKey, body));
