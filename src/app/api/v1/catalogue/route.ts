import { endpoint } from "@/server/endpoint";
import { browseCourses } from "@/server/learning/courses";

export const GET = endpoint("browseCourses", ({ db, userId, query }) => browseCourses(db, userId, query.q));
