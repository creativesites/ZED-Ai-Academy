import { endpoint } from "@/server/endpoint";
import { getPerson } from "@/server/academy/academy";

export const GET = endpoint("getPerson", ({ db, userId, params }) => getPerson(db, userId, params.academyId, params.personId));
