import { endpoint } from "@/server/endpoint";
import { askToDeleteAccount } from "@/server/account/me";

export const POST = endpoint("askToDeleteAccount", ({ db, userId }) => askToDeleteAccount(db, userId));
