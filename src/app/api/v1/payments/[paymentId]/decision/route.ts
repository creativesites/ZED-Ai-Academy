import { endpoint } from "@/server/endpoint";
import { decidePayment } from "@/server/payments/manual";

export const POST = endpoint("decidePayment", ({ db, userId, params, body }) => decidePayment(db, userId, params.paymentId, body));
