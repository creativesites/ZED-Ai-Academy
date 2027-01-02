import { endpoint } from "@/server/endpoint";
import { finishLesson } from "@/server/learning/progress";

export const POST = endpoint("finishLesson", ({ db, userId, params }) => finishLesson(db, userId, params.lessonId));
