import type { Email } from "./mailer";

/**
 * Plain, readable emails: a short message, one button, the link written out
 * in full (for clients that block buttons) and a line on why you got it.
 */

const BRAND = "Century by Open Air";

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function layout(opts: {
  to: string;
  subject: string;
  greeting: string;
  lines: string[];
  button: string;
  url: string;
  footer: string;
}): Email {
  const text = [
    opts.greeting,
    "",
    ...opts.lines,
    "",
    `${opts.button}: ${opts.url}`,
    "",
    opts.footer,
    "",
    BRAND,
  ].join("\n");

  const p = (t: string) =>
    `<p style="margin:0 0 16px;font-size:16px;line-height:1.5;color:#1c1917">${escapeHtml(t)}</p>`;
  const url = escapeHtml(opts.url);
  const html = `<!doctype html>
<html lang="en"><body style="margin:0;background:#fafaf9;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border-radius:20px;padding:32px">
<tr><td>
<p style="margin:0 0 24px;font-size:14px;font-weight:700;letter-spacing:0.02em;color:#ea580c">${BRAND}</p>
${p(opts.greeting)}
${opts.lines.map(p).join("\n")}
<p style="margin:24px 0"><a href="${url}" style="display:inline-block;background:#ea580c;color:#ffffff;text-decoration:none;font-weight:600;font-size:16px;padding:12px 24px;border-radius:999px">${escapeHtml(opts.button)}</a></p>
<p style="margin:0 0 16px;font-size:13px;line-height:1.5;color:#57534e">If the button doesn't work, copy this link into your browser:<br><a href="${url}" style="color:#c2410c;word-break:break-all">${url}</a></p>
<p style="margin:0;font-size:13px;line-height:1.5;color:#57534e">${escapeHtml(opts.footer)}</p>
</td></tr></table>
</td></tr></table>
</body></html>`;

  return { to: opts.to, subject: opts.subject, text, html };
}

export function passwordResetEmail(to: string, name: string, url: string): Email {
  return layout({
    to,
    subject: "Reset your Century password",
    greeting: `Hi ${name},`,
    lines: [
      "Someone asked to reset the password for your Century account.",
      "The link works once, for 30 minutes.",
    ],
    button: "Choose a new password",
    url,
    footer: "If this wasn't you, you can ignore this email. Your password won't change.",
  });
}

export function verifyEmailEmail(to: string, name: string, url: string): Email {
  return layout({
    to,
    subject: "Confirm your email for Century",
    greeting: `Hi ${name},`,
    lines: [
      "Welcome to Century. Please confirm this is your email address.",
      "It lets you reset your password if you ever forget it. The link works for 24 hours.",
    ],
    button: "Confirm my email",
    url,
    footer: "If you didn't create a Century account, you can ignore this email.",
  });
}
