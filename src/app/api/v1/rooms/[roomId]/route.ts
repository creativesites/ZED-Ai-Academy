import { endpoint } from "@/server/endpoint";
import { changeRoom } from "@/server/rooms/rooms";

export const PUT = endpoint("changeRoom", ({ db, userId, params, body }) => changeRoom(db, userId, params.roomId, body));
