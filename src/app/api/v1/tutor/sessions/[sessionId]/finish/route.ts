import { endpoint } from "@/server/endpoint";
import { finishTutor } from "@/server/tutor/tutor";

export const maxDuration = 60;
export const POST = endpoint("finishTutor", ({ userId, params, body }) => finishTutor(userId, params.sessionId, body));
