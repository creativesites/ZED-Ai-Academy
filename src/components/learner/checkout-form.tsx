"use client";

import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";
import { useCheckoutPrice } from "./checkout-panel";

const METHODS = { mtn: "MTN MoMo", airtel: "Airtel Money", zamtel: "Zamtel Money", bank: "Bank", cash: "Cash" } as const;
type Account = { method: keyof typeof METHODS; name: string; number: string };

const field = "mt-1 h-11 w-full rounded-xl border border-white/20 bg-white/10 px-3 text-sm text-white placeholder:text-white/40";

/** The student sends the money themselves, then says how. The academy confirms it. */
export function CheckoutForm({ action, accounts }: { action: (data: FormData) => Promise<void>; accounts: Account[] }) {
  const { finalPrice, couponCode } = useCheckoutPrice();
  const free = finalPrice <= 0;
  const methods = [...new Set(accounts.length ? accounts.map((a) => a.method) : (Object.keys(METHODS) as Account["method"][]))];

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="couponCode" value={couponCode ?? ""} />
      {!free && (
        <>
          <div className="rounded-2xl bg-white/5 p-4 text-sm leading-relaxed text-white/80">
            {accounts.length ? (
              <>
                <p className="font-bold text-white">1. Send ZMW {finalPrice.toLocaleString()} to</p>
                <ul className="mt-2 space-y-2">
                  {accounts.map((a) => (
                    <li key={`${a.method}${a.number}`}>
                      {METHODS[a.method]}: <span className="font-bold text-white">{a.number}</span>, {a.name}
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <p>The academy hasn&apos;t added its payment details yet. Leave your number and they&apos;ll contact you.</p>
            )}
          </div>
          <p className="text-sm font-bold text-white">{accounts.length ? "2. Tell us how you sent it" : "How would you like to pay?"}</p>
          <label className="block text-xs text-white/70">
            Sent with
            <select name="method" className={`${field} [&>option]:text-ink`}>
              {methods.map((m) => <option key={m} value={m}>{METHODS[m]}</option>)}
            </select>
          </label>
          <label className="block text-xs text-white/70">
            Your phone number
            <input name="phone" type="tel" inputMode="tel" autoComplete="tel" required maxLength={20} placeholder="097 000 0000" className={field} />
          </label>
          {accounts.length > 0 && (
            <label className="block text-xs text-white/70">
              Transaction ID, from the message you got
              <input name="reference" maxLength={60} autoComplete="off" className={field} />
            </label>
          )}
        </>
      )}
      <Submit label={free ? "Enrol for free" : accounts.length ? "I've sent it" : "Ask to join"} />
    </form>
  );
}

function Submit({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending} className="w-full rounded-full bg-brand py-7 text-base font-bold text-white hover:bg-brand-hover">
      {pending ? "Sending…" : label}
    </Button>
  );
}
