import { endpoint } from "@/server/endpoint";
import { getCheckout, sendPayment } from "@/server/payments/manual";

export const GET = endpoint("getCheckout", ({ db, userId, params }) => getCheckout(db, userId, params.courseId));
export const POST = endpoint("sendPayment", ({ db, userId, params, body }) => sendPayment(db, userId, params.courseId, body));
