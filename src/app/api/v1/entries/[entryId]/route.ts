import { endpoint } from "@/server/endpoint";
import { changeEntry, getEntry, removeEntry } from "@/server/classes/entries";

export const GET = endpoint("getEntry", ({ db, userId, params }) => getEntry(db, userId, params.entryId));
export const PUT = endpoint("changeEntry", ({ db, userId, params, body }) => changeEntry(db, userId, params.entryId, body));
export const DELETE = endpoint("removeEntry", ({ db, userId, params }) => removeEntry(db, userId, params.entryId));
