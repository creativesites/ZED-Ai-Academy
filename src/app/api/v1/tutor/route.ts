import { endpoint } from "@/server/endpoint";
import { getTutorHome } from "@/server/tutor/tutor";

export const GET = endpoint("getTutor", ({ db, userId }) => getTutorHome(db, userId));
