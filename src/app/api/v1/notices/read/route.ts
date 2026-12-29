import { endpoint } from "@/server/endpoint";
import { readNotices } from "@/server/account/me";

export const POST = endpoint("readNotices", ({ db, userId }) => readNotices(db, userId));
