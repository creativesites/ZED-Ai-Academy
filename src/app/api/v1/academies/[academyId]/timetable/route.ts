import { endpoint } from "@/server/endpoint";
import { addEntry, getEntries } from "@/server/classes/entries";

export const GET = endpoint("getEntries", ({ db, userId, params }) => getEntries(db, userId, params.academyId));
export const POST = endpoint("addEntry", ({ db, userId, params, body }) => addEntry(db, userId, params.academyId, body));
