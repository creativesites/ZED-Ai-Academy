import { endpoint } from "@/server/endpoint";
import { getTimetable } from "@/server/classes/timetable";

export const GET = endpoint("getTimetable", ({ db, userId }) => getTimetable(db, userId));
