import { endpoint } from "@/server/endpoint";
import { markAnswer } from "@/server/work/homework";

export const POST = endpoint("markAnswer", ({ db, userId, params, body }) => markAnswer(db, userId, params.answerId, body));
