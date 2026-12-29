import { endpoint } from "@/server/endpoint";
import { getPeople } from "@/server/academy/academy";

export const GET = endpoint("getPeople", ({ db, userId, params, query }) => getPeople(db, userId, params.academyId, query.q, query.skip));
