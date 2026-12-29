import { endpoint } from "@/server/endpoint";
import { checkRoom } from "@/server/rooms/rooms";

export const GET = endpoint("checkRoom", ({ db, userId, params }) => checkRoom(db, userId, params.roomId));
