/**
 * Signed, expiring links for showing an unpublished page to someone without a staff account.
 * Token = base64url(payload) "." base64url(HMAC-SHA256(payload)). Pure (node:crypto only).
 */
import { createHmac, timingSafeEqual } from "node:crypto";

export const SHARE_TTL_MS = 7 * 24 * 60 * 60 * 1000;

type Payload = { c: string; s: string; e: number };

const b64 = (b: Buffer) => b.toString("base64url");

export function signShareToken(secret: string, companyId: string, pageSlug: string, now = Date.now()): string {
  if (!secret) throw new Error("Preview links are not configured.");
  const body = b64(Buffer.from(JSON.stringify({ c: companyId, s: pageSlug, e: now + SHARE_TTL_MS } satisfies Payload)));
  const sig = b64(createHmac("sha256", secret).update(body).digest());
  return `${body}.${sig}`;
}

/** True only for an untampered, unexpired token for exactly this academy and page. */
export function verifyShareToken(
  secret: string,
  token: string | null | undefined,
  companyId: string,
  pageSlug: string,
  now = Date.now(),
): boolean {
  if (!secret || !token || token.length > 512) return false;
  const [body, sig] = token.split(".");
  if (!body || !sig) return false;
  const expected = createHmac("sha256", secret).update(body).digest();
  const given = Buffer.from(sig, "base64url");
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return false;
  try {
    const p = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as Partial<Payload>;
    return p.c === companyId && p.s === pageSlug && typeof p.e === "number" && p.e > now;
  } catch {
    return false;
  }
}

/** Server-side secret: a dedicated one if set, else derived from the service role key. */
export function shareSecret(): string {
  const dedicated = process.env.SITE_PREVIEW_SECRET;
  if (dedicated) return dedicated;
  const base = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return base ? createHmac("sha256", base).update("cs-learn/site-preview/v1").digest("hex") : "";
}
