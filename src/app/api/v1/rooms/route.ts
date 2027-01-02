import { endpoint } from "@/server/endpoint";
import { getRooms } from "@/server/rooms/rooms";

export const GET = endpoint("getRooms", ({ db, userId }) => getRooms(db, userId));
