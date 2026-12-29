import { endpoint } from "@/server/endpoint";
import { getMarking } from "@/server/work/homework";

export const GET = endpoint("getMarking", ({ db, userId, params }) => getMarking(db, userId, params.homeworkId));
