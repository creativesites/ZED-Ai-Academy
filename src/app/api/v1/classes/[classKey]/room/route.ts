import { endpoint } from "@/server/endpoint";
import { getRoom } from "@/server/classes/live";

export const GET = endpoint("getRoom", ({ db, userId, params }) => getRoom(db, userId, params.classKey));
