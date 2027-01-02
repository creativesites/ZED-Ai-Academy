import { endpoint } from "@/server/endpoint";
import { sendHomework } from "@/server/work/homework";

export const POST = endpoint("sendHomework", ({ db, userId, params, body }) => sendHomework(db, userId, params.homeworkId, body));
