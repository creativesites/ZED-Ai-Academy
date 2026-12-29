import { endpoint } from "@/server/endpoint";
import { getGroups } from "@/server/academy/members";

export const GET = endpoint("getGroups", ({ db, userId, params }) => getGroups(db, userId, params.academyId));
