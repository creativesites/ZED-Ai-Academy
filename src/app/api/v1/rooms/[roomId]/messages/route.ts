import { endpoint } from "@/server/endpoint";
import { openRoom, sendMessage } from "@/server/rooms/rooms";

export const GET = endpoint("openRoom", ({ db, userId, params, query }) => openRoom(db, userId, params.roomId, query.before));
export const POST = endpoint("sendMessage", ({ db, userId, params, body }) => sendMessage(db, userId, params.roomId, body));
