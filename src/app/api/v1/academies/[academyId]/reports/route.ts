import { endpoint } from "@/server/endpoint";
import { getReports } from "@/server/rooms/rooms";

export const GET = endpoint("getReports", ({ db, userId, params }) => getReports(db, userId, params.academyId));
