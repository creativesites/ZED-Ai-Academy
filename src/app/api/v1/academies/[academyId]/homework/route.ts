import { endpoint } from "@/server/endpoint";
import { getHomeworkToMark, setHomework } from "@/server/work/homework";

export const GET = endpoint("getHomeworkToMark", ({ db, userId, params }) => getHomeworkToMark(db, userId, params.academyId));
export const POST = endpoint("setHomework", ({ db, userId, params, body }) => setHomework(db, userId, params.academyId, body));
