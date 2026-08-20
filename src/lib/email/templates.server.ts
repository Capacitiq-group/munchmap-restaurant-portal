import type { OutgoingEmail } from "./resend.server";

/**
 * Every email MunchMap sends to a restaurant.
 *
 * Copy is plain English: what happened, and what to do next. No passwords,
 * authenticator secrets or session tokens are ever included.
 */

const BRAND = "MunchMap";

function layout(heading: string, bodyHtml: string): string {
  return `<!doctype html>
<html lang="en"><body style="margin:0;padding:24px;background:#FAF7F0;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#12211E">
  <div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #E6E0D4;border-radius:12px;padding:24px">
    <p style="margin:0 0 16px;font-weight:700;color:#0C453C">${BRAND}</p>
    <h1 style="margin:0 0 12px;font-size:20px;line-height:1.3">${heading}</h1>
    ${bodyHtml}
    <p style="margin:24px 0 0;font-size:12px;color:#6B6257">You received this because someone used this address for a ${BRAND} restaurant account.</p>
  </div>
</body></html>`;
}

function button(href: string, label: string): string {
  return `<p style="margin:20px 0"><a href="${href}" style="display:inline-block;background:#0C453C;color:#FAF7F0;text-decoration:none;padding:12px 18px;border-radius:8px;font-weight:600">${label}</a></p>
  <p style="margin:0;font-size:13px;color:#6B6257">If the button does not work, copy this link into your browser:<br>${href}</p>`;
}

export function verificationEmail(input: { to: string; name: string; link: string }): OutgoingEmail {
  return {
    to: input.to,
    subject: "Confirm your email address",
    html: layout(
      "Confirm your email address",
      `<p style="margin:0">Hi ${input.name}, your ${BRAND} restaurant account is ready. Confirm this email address to finish setting it up.</p>
       ${button(input.link, "Verify your email")}
       <p style="margin:16px 0 0;font-size:13px;color:#6B6257">This link works for 24 hours. If you did not create this account, ignore this email.</p>`,
    ),
    text: `Hi ${input.name}, confirm your email address to finish setting up your ${BRAND} restaurant account:\n\n${input.link}\n\nThis link works for 24 hours. If you did not create this account, ignore this email.`,
  };
}

export function passwordResetEmail(input: { to: string; link: string }): OutgoingEmail {
  return {
    to: input.to,
    subject: "Reset your MunchMap password",
    html: layout(
      "Reset your password",
      `<p style="margin:0">Someone asked to reset the password for this ${BRAND} restaurant account.</p>
       ${button(input.link, "Reset your password")}
       <p style="margin:16px 0 0;font-size:13px;color:#6B6257">This link works for 1 hour and can only be used once. If you did not ask for this, you can ignore this email — your password stays the same.</p>`,
    ),
    text: `Reset the password for your ${BRAND} restaurant account:\n\n${input.link}\n\nThis link works for 1 hour and can only be used once. If you did not ask for this, ignore this email.`,
  };
}

export function unfamiliarLoginEmail(input: {
  to: string;
  device: string;
  approximateLocation: string;
  occurredAt: Date;
  securityLink: string;
}): OutgoingEmail {
  const when = input.occurredAt.toUTCString();
  return {
    to: input.to,
    subject: "New sign in to your MunchMap account",
    html: layout(
      "New sign in to your account",
      `<p style="margin:0">Someone signed in to your ${BRAND} restaurant account from a device we have not seen before.</p>
       <ul style="margin:16px 0;padding-left:18px;font-size:14px">
         <li>Time: ${when}</li>
         <li>Device: ${input.device}</li>
         <li>Approximate location: ${input.approximateLocation} (based on network information, not exact)</li>
       </ul>
       <p style="margin:0">If this was you, nothing to do.</p>
       <p style="margin:8px 0 0">If it was not you, change your password now and turn on an authenticator app.</p>
       ${button(input.securityLink, "Secure your account")}`,
    ),
    text: `Someone signed in to your ${BRAND} restaurant account from a new device.\n\nTime: ${when}\nDevice: ${input.device}\nApproximate location: ${input.approximateLocation} (based on network information, not exact)\n\nIf this was not you, change your password now and turn on an authenticator app: ${input.securityLink}`,
  };
}
