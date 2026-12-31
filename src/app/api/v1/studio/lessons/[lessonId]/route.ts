import { endpoint } from "@/server/endpoint";
import { getStudioLesson, saveStudioLesson } from "@/server/studio/studio";

export const GET = endpoint("getStudioLesson", ({ db, userId, params }) => getStudioLesson(db, userId, params.lessonId));
export const PUT = endpoint("saveStudioLesson", ({ db, userId, params, body }) => saveStudioLesson(db, userId, params.lessonId, body));
