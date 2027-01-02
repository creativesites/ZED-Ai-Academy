import { endpoint } from "@/server/endpoint";
import { blockPerson, unblockPerson } from "@/server/rooms/rooms";

export const POST = endpoint("blockPerson", ({ db, userId, params }) => blockPerson(db, userId, params.personId));
export const DELETE = endpoint("unblockPerson", ({ db, userId, params }) => unblockPerson(db, userId, params.personId));
