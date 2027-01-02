import { endpoint } from "@/server/endpoint";
import { removeMessage } from "@/server/rooms/rooms";

export const DELETE = endpoint("removeMessage", ({ db, userId, params }) => removeMessage(db, userId, params.messageId));
