import { endpoint } from "@/server/endpoint";
import { getTutorReport } from "@/server/tutor/tutor";

export const GET = endpoint("getTutorReport", ({ userId, params }) => getTutorReport(userId, params.sessionId));
