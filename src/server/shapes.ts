import type { AcademyRef, Payment, Price, T } from "./contract";

/** Database rows to what the API returns. Pure, so both apps and the website read the same thing. */
export const iso = (value: string) => new Date(value).toISOString();
export const CURRENCY = "ZMW";

type CompanyRow = { id: string; slug: string; name: string; logo_url: string | null; primary_color: string | null };
export const academyRef = (c: CompanyRow): T<typeof AcademyRef> => ({
  id: c.id, slug: c.slug, name: c.name, logoUrl: c.logo_url,
  tint: c.primary_color && /^#[0-9a-f]{6}$/i.test(c.primary_color) ? c.primary_color : null,
});

export function priceOf(c: { price_type: string | null; price_amount: number | string | null }): T<typeof Price> | null {
  return c.price_type === "free" || c.price_type === null ? null : { amount: Number(c.price_amount ?? 0), currency: CURRENCY };
}

export const PAYMENT_COLUMNS =
  "id, user_id, course_id, company_id, amount, currency, status, provider, payment_method, payer_phone, payer_reference, decision_note, created_at";
const METHODS = ["mtn", "airtel", "zamtel", "bank", "cash"] as const;
type OrderRow = {
  id: string; course_id: string; amount: number | string; currency: string; status: string; payment_method: string | null;
  payer_phone: string | null; payer_reference: string | null; decision_note: string | null; created_at: string;
};
export const payment = (o: OrderRow): T<typeof Payment> => ({
  id: o.id, courseId: o.course_id, amount: Number(o.amount), currency: o.currency,
  method: METHODS.find((m) => m === o.payment_method) ?? null,
  phone: o.payer_phone, reference: o.payer_reference, note: o.decision_note, sentAt: iso(o.created_at),
  status: o.status === "paid" ? "confirmed" : o.status === "pending" ? "waiting" : "notFound",
});
