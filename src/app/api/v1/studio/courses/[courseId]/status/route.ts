import { endpoint } from "@/server/endpoint";
import { setPublished } from "@/server/studio/studio";

export const PUT = endpoint("setPublished", ({ db, userId, params, body }) => setPublished(db, userId, params.courseId, body.published));
