import { endpoint } from "@/server/endpoint";
import { sayToTutor } from "@/server/tutor/tutor";

export const maxDuration = 60;
export const POST = endpoint("sayToTutor", ({ userId, params, body }) => sayToTutor(userId, params.sessionId, body));
