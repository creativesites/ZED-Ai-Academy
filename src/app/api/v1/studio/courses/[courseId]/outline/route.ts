import { endpoint } from "@/server/endpoint";
import { saveOutline } from "@/server/studio/studio";

export const PUT = endpoint("saveOutline", ({ db, userId, params, body }) => saveOutline(db, userId, params.courseId, body));
