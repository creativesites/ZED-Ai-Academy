import { endpoint } from "@/server/endpoint";
import { addPractice } from "@/server/studio/studio";

export const POST = endpoint("addPractice", ({ db, userId, params, body }) => addPractice(db, userId, params.courseId, body));
