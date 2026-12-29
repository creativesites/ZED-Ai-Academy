import { endpoint } from "@/server/endpoint";
import { getRegisters } from "@/server/classes/registers";

export const GET = endpoint("getRegisters", ({ db, userId, params, query }) => getRegisters(db, userId, params.academyId, query.before));
