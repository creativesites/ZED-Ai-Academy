import { endpoint } from "@/server/endpoint";
import { changeHomework, openHomework, removeHomework } from "@/server/work/homework";

export const GET = endpoint("openHomework", ({ db, userId, params }) => openHomework(db, userId, params.homeworkId));
export const PUT = endpoint("changeHomework", ({ db, userId, params, body }) => changeHomework(db, userId, params.homeworkId, body));
export const DELETE = endpoint("removeHomework", ({ db, userId, params }) => removeHomework(db, userId, params.homeworkId));
