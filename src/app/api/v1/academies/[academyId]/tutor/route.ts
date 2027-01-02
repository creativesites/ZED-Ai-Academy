import { endpoint } from "@/server/endpoint";
import { getTutorOverview, setTutorSettings } from "@/server/tutor/tutor";

export const GET = endpoint("getTutorOverview", ({ db, userId, params }) => getTutorOverview(db, userId, params.academyId));
export const PUT = endpoint("setTutorSettings", ({ db, userId, params, body }) => setTutorSettings(db, userId, params.academyId, body));
