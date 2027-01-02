import { endpoint } from "@/server/endpoint";
import { startFreeCourse } from "@/server/learning/courses";

export const POST = endpoint("startFreeCourse", ({ db, userId, params }) => startFreeCourse(db, userId, params.courseId));
