import { endpoint } from "@/server/endpoint";
import { getMyCourses } from "@/server/learning/courses";

export const GET = endpoint("getMyCourses", ({ db, userId }) => getMyCourses(db, userId));
