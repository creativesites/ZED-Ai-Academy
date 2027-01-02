import { endpoint } from "@/server/endpoint";
import { getCourse } from "@/server/learning/courses";

export const GET = endpoint("getCourse", ({ db, userId, params }) => getCourse(db, userId, params.courseId));
