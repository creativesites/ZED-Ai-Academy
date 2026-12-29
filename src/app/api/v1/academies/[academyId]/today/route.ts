import { endpoint } from "@/server/endpoint";
import { getToday } from "@/server/academy/academy";

export const GET = endpoint("getToday", ({ db, userId, params }) => getToday(db, userId, params.academyId));
