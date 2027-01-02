import test from "node:test";
import assert from "node:assert/strict";
import { decideSettlement, type VerifiedTransaction } from "./gateway.ts";

const order = { paymentReference: "tx_123", amount: 250, currency: "ZMW" };
const tx = (over: Partial<VerifiedTransaction>): VerifiedTransaction => ({
  txRef: "tx_123", status: "success", amount: 250, currency: "ZMW", channel: "mobile_money", ...over,
});

test("verified success with matching currency and amount settles as paid", () => {
  assert.equal(decideSettlement(order, tx({})), "paid");
  assert.equal(decideSettlement(order, tx({ amount: 300 })), "paid"); // overpayment still grants
});

test("underpayment, wrong currency or wrong tx_ref is a mismatch, never paid", () => {
  assert.equal(decideSettlement(order, tx({ amount: 249.99 })), "mismatch");
  assert.equal(decideSettlement(order, tx({ currency: "MWK" })), "mismatch");
  assert.equal(decideSettlement(order, tx({ txRef: "tx_other" })), "mismatch");
  assert.equal(decideSettlement(order, tx({ amount: Number.NaN })), "mismatch");
});

test("unknown verification result stays pending; declines fail", () => {
  assert.equal(decideSettlement(order, null), "pending");
  assert.equal(decideSettlement(order, tx({ status: "pending" })), "pending");
  assert.equal(decideSettlement(order, tx({ status: "failed" })), "failed");
  assert.equal(decideSettlement(order, tx({ status: "cancelled" })), "failed");
});
