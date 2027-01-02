import { endpoint } from "@/server/endpoint";
import { setOff } from "@/server/classes/entries";

export const POST = endpoint("setClassOff", ({ db, userId, params, body }) => setOff(db, userId, params.classKey, body.off));
