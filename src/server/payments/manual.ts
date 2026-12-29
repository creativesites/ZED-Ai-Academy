import "server-only";
import { canInTenant } from "@/lib/authz/context-server";
import type { Checkout, Payment, PaymentAccounts, PaymentDecision, PaymentRequest, T } from "../contract";
import { must, type Db } from "../db";
import { conflict, notAllowed, notFound } from "../errors";
import { ensureProfile } from "../account/me";
import { latestPayment } from "../learning/courses";
import { CURRENCY, payment, PAYMENT_COLUMNS, priceOf } from "../shapes";

/**
 * Payments without a gateway: the student sends the money themselves, tells us how, and the academy confirms it.
 * A gateway added later writes to the same `orders` table under its own `provider` name (lib/payments/gateway.ts).
 */

async function buyable(db: Db, courseId: string, userId: string) {
  const course = await must(db.from("courses").select("id, status, price_type, price_amount, company_id, is_public_marketplace, companies!inner(status)")
    .eq("id", courseId).maybeSingle());
  const enrolment = await must(db.from("enrollments").select("status").eq("user_id", userId).eq("course_id", courseId).maybeSingle());
  const member = course && await must(db.from("company_members").select("id").eq("company_id", course.company_id)
    .eq("profile_id", userId).eq("status", "active").maybeSingle());
  const suspended = (course?.companies as unknown as { status: string } | undefined)?.status === "suspended";
  const listed = course?.status === "published" && !suspended && (course.is_public_marketplace || member);
  // Someone already waiting can still see where to pay after a course is taken off sale.
  if (!course || (!listed && enrolment?.status !== "pending_payment")) throw notFound("That course");
  const price = priceOf(course);
  if (!price || price.amount <= 0) throw conflict("no_price", "This course has no price yet. Ask the academy.");
  return { course, price, enrolment };
}

export async function paymentAccounts(db: Db, companyId: string): Promise<T<typeof PaymentAccounts>> {
  const rows = await must(db.from("payment_accounts").select("method, account_name, account_number").eq("company_id", companyId).order("position"));
  return { accounts: (rows ?? []).map((a) => ({ method: a.method, name: a.account_name, number: a.account_number })) };
}

export async function getCheckout(db: Db, userId: string, courseId: string): Promise<T<typeof Checkout>> {
  const { course, price } = await buyable(db, courseId, userId);
  const [{ accounts }, sent] = await Promise.all([paymentAccounts(db, course.company_id), latestPayment(db, userId, courseId)]);
  return { price, accounts, payment: sent };
}

type Discount = { code: string; amount: number; finalPrice: number };

/** Records that the student has paid. Sending again while waiting corrects the details. It never makes a second payment. */
export async function sendPayment(
  db: Db, userId: string, courseId: string,
  /** The website's short form asks only for a phone number, so the method can be missing. */
  sent: Omit<T<typeof PaymentRequest>, "method"> & { method: T<typeof PaymentRequest>["method"] | null }, discount?: Discount,
): Promise<T<typeof Payment>> {
  const { course, price, enrolment } = await buyable(db, courseId, userId);
  if (enrolment?.status === "active") throw conflict("already_open", "You already have this course.");
  if (enrolment?.status === "revoked") throw notAllowed("Your academy closed this course for you. Ask them before you pay.");
  await ensureProfile(db, userId);

  const details = { payment_method: sent.method, payer_phone: sent.phone || null, payer_reference: sent.reference || null };
  const update = () => db.from("orders").update(details).eq("user_id", userId).eq("course_id", courseId)
    .eq("status", "pending").eq("provider", "manual").select(PAYMENT_COLUMNS).maybeSingle();

  let order = await must(update());
  if (!order) {
    const { data, error } = await db.from("orders").insert({
      user_id: userId, course_id: courseId, company_id: course.company_id, provider: "manual", status: "pending",
      amount: discount?.finalPrice ?? price.amount, currency: CURRENCY, ...details,
      coupon_code: discount?.code ?? null, discount_amount: discount?.amount ?? 0,
    }).select(PAYMENT_COLUMNS).single();
    if (error && error.code !== "23505") throw new Error(error.message);
    // Two taps at once: the other one made it, so this one fills in the details.
    order = data ?? (await must(update()));
  }
  // Also makes them a member of the academy (a database trigger).
  await must(db.from("enrollments").upsert(
    { user_id: userId, course_id: courseId, company_id: course.company_id, source: "individual_purchase", status: "pending_payment", student_phone: sent.phone || null },
    { onConflict: "user_id,course_id", ignoreDuplicates: true },
  ));
  return payment(order as never);
}

const DECISION = { confirm: "confirm", notFound: "not_found", reopen: "reopen" } as const;

export async function decidePayment(db: Db, userId: string, paymentId: string, d: T<typeof PaymentDecision>): Promise<T<typeof Payment>> {
  const order = await must(db.from("orders").select("company_id, provider").eq("id", paymentId).maybeSingle());
  // The same answer whether it doesn't exist or belongs to another academy.
  if (!order?.company_id || order.provider !== "manual" || !(await canInTenant("tenant.money", order.company_id, userId))) throw notFound("That payment");
  const { data, error } = await db.rpc("decide_manual_payment", { p_order: paymentId, p_by: userId, p_decision: DECISION[d.decision], p_note: d.note || null });
  if (error?.message.includes("payment_already_decided")) throw conflict("already_decided", "Someone has already dealt with this payment.");
  if (error) throw new Error(error.message);
  return payment((Array.isArray(data) ? data[0] : data) as never);
}

export async function getPaymentAccounts(db: Db, userId: string, companyId: string) {
  if (!(await canInTenant("tenant.money", companyId, userId))) throw notAllowed();
  return paymentAccounts(db, companyId);
}

export async function setPaymentAccounts(db: Db, userId: string, companyId: string, next: T<typeof PaymentAccounts>) {
  if (!(await canInTenant("tenant.money", companyId, userId))) throw notAllowed();
  await must(db.rpc("set_payment_accounts", { p_company: companyId, p_accounts: next.accounts }));
  return paymentAccounts(db, companyId);
}
