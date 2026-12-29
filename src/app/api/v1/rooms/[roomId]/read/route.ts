import { endpoint } from "@/server/endpoint";
import { readRoom } from "@/server/rooms/rooms";

export const POST = endpoint("readRoom", ({ db, userId, params, body }) => readRoom(db, userId, params.roomId, body.messageId));
