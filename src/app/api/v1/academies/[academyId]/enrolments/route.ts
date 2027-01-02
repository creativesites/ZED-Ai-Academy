import { endpoint } from "@/server/endpoint";
import { giveCourse } from "@/server/academy/academy";

export const POST = endpoint("giveCourse", ({ db, userId, params, body }) => giveCourse(db, userId, params.academyId, body.personId, body.courseId));
