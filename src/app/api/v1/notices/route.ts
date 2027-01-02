import { endpoint } from "@/server/endpoint";
import { getNotices } from "@/server/account/me";

export const GET = endpoint("getNotices", ({ db, userId }) => getNotices(db, userId));
