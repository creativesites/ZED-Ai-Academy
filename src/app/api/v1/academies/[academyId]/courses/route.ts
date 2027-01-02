import { endpoint } from "@/server/endpoint";
import { getAcademyCourses } from "@/server/academy/academy";
import { createCourse } from "@/server/studio/studio";

export const GET = endpoint("getAcademyCourses", ({ db, userId, params }) => getAcademyCourses(db, userId, params.academyId));
export const POST = endpoint("createCourse", ({ db, userId, params, body }) => createCourse(db, userId, params.academyId, body));
