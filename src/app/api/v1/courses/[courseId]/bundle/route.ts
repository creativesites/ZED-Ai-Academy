import { endpoint } from "@/server/endpoint";
import { downloadCourse } from "@/server/learning/courses";

export const GET = endpoint("downloadCourse", ({ db, userId, params }) => downloadCourse(db, userId, params.courseId));
