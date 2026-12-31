import { endpoint } from "@/server/endpoint";
import { dismissReport } from "@/server/rooms/rooms";

export const POST = endpoint("dismissReport", ({ db, userId, params }) => dismissReport(db, userId, params.messageId));
