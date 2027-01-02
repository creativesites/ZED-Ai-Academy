import { endpoint } from "@/server/endpoint";
import { getHomework } from "@/server/work/homework";

export const GET = endpoint("getHomework", ({ db, userId }) => getHomework(db, userId));
