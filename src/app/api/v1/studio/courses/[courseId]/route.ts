import { endpoint } from "@/server/endpoint";
import { getStudioCourse, saveStudioCourse } from "@/server/studio/studio";

export const GET = endpoint("getStudioCourse", ({ db, userId, params }) => getStudioCourse(db, userId, params.courseId));
export const PUT = endpoint("saveStudioCourse", ({ db, userId, params, body }) => saveStudioCourse(db, userId, params.courseId, body));
