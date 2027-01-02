import { endpoint } from "@/server/endpoint";
import { voiceTutor } from "@/server/tutor/tutor";

export const maxDuration = 30;
export const POST = endpoint("voiceTutor", ({ userId, params, body }) => voiceTutor(userId, params.sessionId, body));
