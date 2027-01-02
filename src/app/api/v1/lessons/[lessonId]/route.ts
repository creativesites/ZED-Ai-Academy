import { endpoint } from "@/server/endpoint";
import { getLesson } from "@/server/learning/courses";

export const GET = endpoint("getLesson", ({ db, userId, params }) => getLesson(db, userId, params.lessonId));
