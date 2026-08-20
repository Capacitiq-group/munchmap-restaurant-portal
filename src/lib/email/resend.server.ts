import { Resend } from "resend";

/**
 * Transactional email delivery through Resend.
 *
 * Resend is the only email provider used by MunchMap. PocketBase's own mailer
 * is not used for portal email. The API key is read inside the function, never
 * at module scope, because the Nitro container receives its environment at
 * runtime.
 *
 * Delivery never fails silently: every caller receives an explicit
 * `EmailResult` and shows the person a plain English message.
 */

export type EmailResult =
  | { ok: true; id: string | undefined }
  | { ok: false; reason: "not_configured" | "rejected" | "unreachable" };

export type OutgoingEmail = {
  to: string;
  subject: string;
  html: string;
  text: string;
};

function config(): { apiKey: string; from: string } | undefined {
  const apiKey = process.env["RESEND_API_KEY"];
  const fromEmail = process.env["RESEND_FROM_EMAIL"];
  const fromName = process.env["RESEND_FROM_NAME"] ?? "MunchMap";
  if (!apiKey || !fromEmail) return undefined;
  return { apiKey, from: `${fromName} <${fromEmail}>` };
}

export function isEmailConfigured(): boolean {
  return config() !== undefined;
}

export async function sendEmail(email: OutgoingEmail): Promise<EmailResult> {
  const settings = config();
  if (!settings) {
    console.error("[email] RESEND_API_KEY or RESEND_FROM_EMAIL is not set; email not sent.");
    return { ok: false, reason: "not_configured" };
  }

  try {
    const resend = new Resend(settings.apiKey);
    const response = await resend.emails.send({
      from: settings.from,
      to: [email.to],
      subject: email.subject,
      html: email.html,
      text: email.text,
    });

    if (response.error) {
      // Provider detail is logged for operators only. It is never returned to
      // the browser, so no key, header or internal id can leak.
      console.error("[email] Resend rejected the message:", response.error.name);
      return { ok: false, reason: "rejected" };
    }
    return { ok: true, id: response.data?.id };
  } catch (error) {
    console.error("[email] Could not reach Resend:", error instanceof Error ? error.message : error);
    return { ok: false, reason: "unreachable" };
  }
}
