import { endpoint } from "@/server/endpoint";
import { startTutor } from "@/server/tutor/tutor";

export const maxDuration = 60;
export const POST = endpoint("startTutor", ({ userId, body }) => startTutor(userId, body));
