import { endpoint } from "@/server/endpoint";
import { getPaymentAccounts, setPaymentAccounts } from "@/server/payments/manual";

export const GET = endpoint("getPaymentAccounts", ({ db, userId, params }) => getPaymentAccounts(db, userId, params.academyId));
export const PUT = endpoint("setPaymentAccounts", ({ db, userId, params, body }) => setPaymentAccounts(db, userId, params.academyId, body));
