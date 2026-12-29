import { endpoint } from "@/server/endpoint";
import { addRoom } from "@/server/rooms/rooms";

export const POST = endpoint("addRoom", ({ db, userId, params, body }) => addRoom(db, userId, params.academyId, body));
