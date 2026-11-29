import { BRAND } from "@/lib/brand";
import { createServiceClient } from "@/lib/supabase/server";
import { buildBookingIcsContent } from "./ics-builder";

export { buildBookingIcsContent };

export type LiveEmailPayload = {
  toEmail: string;
  toName?: string | null;
  subject: string;
  html: string;
  icsAttachment?: {
    filename: string;
    content: string;
  } | null;
};

/**
 * Dispatches transactional email via Resend REST API when RESEND_API_KEY is configured,
 * otherwise logs cleanly and relies on in-app notifications until domain verification is complete.
 */
export async function sendTransactionalLiveEmail(
  payload: LiveEmailPayload
): Promise<{ sent: boolean; provider: "resend" | "none" }> {
  const resendApiKey = process.env.RESEND_API_KEY?.trim();
  if (!resendApiKey || !payload.toEmail) {
    return { sent: false, provider: "none" };
  }

  const fromAddress =
    process.env.RESEND_FROM_EMAIL?.trim() ||
    `${BRAND.name} <notifications@${BRAND.domain}>`;

  try {
    const body: Record<string, unknown> = {
      from: fromAddress,
      to: [payload.toEmail],
      subject: payload.subject,
      html: payload.html,
    };

    if (payload.icsAttachment) {
      body.attachments = [
        {
          filename: payload.icsAttachment.filename,
          content: Buffer.from(payload.icsAttachment.content, "utf8").toString("base64"),
        },
      ];
    }

    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      console.warn("Resend dispatch non-200:", res.status, errText);
      return { sent: false, provider: "resend" };
    }

    return { sent: true, provider: "resend" };
  } catch (err) {
    console.warn("Resend dispatch error:", err);
    return { sent: false, provider: "resend" };
  }
}

/**
 * Convenience helper to look up a profile's email + name and send a live session email.
 */
export async function sendLiveEmailToUserId(params: {
  userId: string;
  subject: string;
  title: string;
  bodyText: string;
  ctaLabel: string;
  ctaUrl: string;
  icsAttachment?: { filename: string; content: string } | null;
}) {
  const service = createServiceClient();
  const { data: profile } = await service
    .from("profiles")
    .select("email, full_name")
    .eq("id", params.userId)
    .maybeSingle();

  if (!profile?.email) return { sent: false, provider: "none" as const };

  const html = `
    <div style="font-family:Inter,Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;background:#ffffff;border:1px solid #e2e8f0;border-radius:16px;">
      <p style="font-size:12px;font-weight:700;color:#EA580C;text-transform:uppercase;letter-spacing:0.08em;margin:0 0 8px;">${BRAND.name} Live Classroom</p>
      <h2 style="font-size:20px;color:#09152B;margin:0 0 12px;">${params.title}</h2>
      <p style="font-size:14px;color:#334155;line-height:1.6;margin:0 0 20px;">${params.bodyText}</p>
      <a href="${params.ctaUrl}" style="display:inline-block;padding:12px 20px;background:#EA580C;color:#ffffff;font-weight:700;font-size:14px;text-decoration:none;border-radius:10px;">${params.ctaLabel}</a>
      <p style="font-size:12px;color:#94a3b8;margin-top:24px;">Sent by ${BRAND.fullName}</p>
    </div>
  `;

  return sendTransactionalLiveEmail({
    toEmail: profile.email,
    toName: profile.full_name,
    subject: params.subject,
    html,
    icsAttachment: params.icsAttachment,
  });
}
