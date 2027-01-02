import { endpoint } from "@/server/endpoint";
import { reportMessage } from "@/server/rooms/rooms";

export const POST = endpoint("reportMessage", ({ db, userId, params, body }) => reportMessage(db, userId, params.messageId, body));
