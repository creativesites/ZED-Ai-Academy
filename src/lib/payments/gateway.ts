/**
 * The slot for a payment gateway. There isn't one yet: students send money by mobile money or bank, and the
 * academy confirms it (src/server/payments/manual.ts). Nothing else needs to know which way a course was paid for.
 *
 * To add one: write a file that implements `Gateway`, return it from `activeGateway()`, and add a webhook route that
 * calls `settleOrder(reference)`. Check it can collect Zambian kwacha from MTN and Airtel before choosing it.
 *
 * Never trust a webhook or a redirect on its own. `settleOrder` asks the gateway about the transaction, and
 * `decideSettlement` opens the course only when the status, currency and amount all match the order.
 */

export type VerifiedTransaction = {
  txRef: string;
  /** Lower case, as the gateway reports it. */
  status: string;
  amount: number;
  currency: string;
  channel: string | null;
};

export type StartPayment = {
  txRef: string;
  amount: number;
  currency: string;
  email: string;
  firstName: string;
  lastName: string;
  courseTitle: string;
  returnUrl: string;
};

export interface Gateway {
  /** Saved as `orders.provider`. */
  readonly name: string;
  start(payment: StartPayment): Promise<{ success: true; checkoutUrl: string } | { success: false; error: string }>;
  /** Null when the gateway doesn't know yet. */
  verify(txRef: string): Promise<VerifiedTransaction | null>;
}

export function activeGateway(): Gateway | null {
  return null;
}

/** Course prices are entered in kwacha. */
export const CHECKOUT_CURRENCY = "ZMW";

export type SettlementDecision = "paid" | "pending" | "failed" | "mismatch";

/** The reference and currency must match, and the amount must be at least what the order asks for. */
export function decideSettlement(
  order: { paymentReference: string; amount: number; currency: string },
  tx: VerifiedTransaction | null
): SettlementDecision {
  if (!tx) return "pending";
  if (tx.txRef && tx.txRef !== order.paymentReference) return "mismatch";
  if (tx.status === "success" || tx.status === "successful") {
    if (tx.currency !== order.currency.toUpperCase()) return "mismatch";
    if (!Number.isFinite(tx.amount) || tx.amount + 1e-9 < Number(order.amount)) return "mismatch";
    return "paid";
  }
  if (["failed", "cancelled", "canceled", "declined", "expired"].includes(tx.status)) return "failed";
  return "pending";
}
