import { endpoint } from "@/server/endpoint";
import { getMe } from "@/server/account/me";

export const GET = endpoint("getMe", ({ db, userId }) => getMe(db, userId));
