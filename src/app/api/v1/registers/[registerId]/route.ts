import { endpoint } from "@/server/endpoint";
import { getRegister, saveRegister } from "@/server/classes/registers";

export const GET = endpoint("getRegister", ({ db, userId, params }) => getRegister(db, userId, params.registerId));
export const PUT = endpoint("saveRegister", ({ db, userId, params, body }) => saveRegister(db, userId, params.registerId, body));
