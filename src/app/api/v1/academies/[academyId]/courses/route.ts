import { endpoint } from "@/server/endpoint";
import { getAcademyCourses } from "@/server/academy/academy";

export const GET = endpoint("getAcademyCourses", ({ db, userId, params }) => getAcademyCourses(db, userId, params.academyId));
