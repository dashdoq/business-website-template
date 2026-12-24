import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { Resend } from "resend";
import { env, isProduction } from "@/lib/env";
import { localizeLinks } from "./site-url";

export type EmailContent = {
  /** Language of the reader. Links to our own pages open in it too. */
  locale: string;
  subject: string;
  heading: string;
  /** Plain text paragraphs. They are escaped, so user content is safe here. */
  paragraphs: string[];
  button?: { label: string; url: string };
  footer?: string;
};

const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const withBreaks = (s: string) => escapeHtml(s).replace(/\n/g, "<br>");

export function renderEmail(content: EmailContent): { html: string; text: string } {
  const { heading, locale } = content;
  const paragraphs = content.paragraphs.map((p) => localizeLinks(p, locale));
  const button = content.button && { ...content.button, url: localizeLinks(content.button.url, locale) };
  const footer = content.footer && localizeLinks(content.footer, locale);
  const html = `<!doctype html>
<html lang="${escapeHtml(locale)}"><body style="margin:0;background:#F7F1E6;color:#2C2825;font-family:'Helvetica Neue',Arial,sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:40px 20px">
<table role="presentation" width="100%" style="max-width:540px" cellpadding="0" cellspacing="0">
<tr><td style="font-family:Georgia,serif;font-size:28px;font-weight:bold;color:#A8492A;padding-bottom:24px">woolup</td></tr>
<tr><td style="border-top:2px dashed #CDB998;padding-top:32px">
<h1 style="font-family:Georgia,serif;font-size:26px;line-height:1.25;font-weight:normal;margin:0 0 20px">${escapeHtml(heading)}</h1>
${paragraphs.map((p) => `<p style="font-size:16px;line-height:1.6;margin:0 0 16px">${withBreaks(p)}</p>`).join("\n")}
${
  button
    ? `<p style="margin:28px 0"><a href="${escapeHtml(button.url)}" style="background:#A8492A;color:#fff;text-decoration:none;padding:14px 26px;border-radius:4px;display:inline-block;font-size:16px;font-weight:bold">${escapeHtml(button.label)}</a></p>
<p style="font-size:13px;line-height:1.5;color:#6B635B">${escapeHtml(button.url)}</p>`
    : ""
}
</td></tr>
<tr><td style="border-top:1px solid #E3D8C4;padding-top:20px;font-size:13px;line-height:1.5;color:#6B635B">${withBreaks(footer ?? "")}</td></tr>
</table></td></tr></table></body></html>`;
  const text = [heading, ...paragraphs, button && `${button.label}: ${button.url}`, footer]
    .filter(Boolean)
    .join("\n\n");
  return { html, text };
}

let resend: Resend | undefined;

/**
 * Sends one email. Never throws: a mail outage must not roll back an order or a
 * registration. Failures are logged without the recipient's address.
 */
export async function sendEmail(to: string, content: EmailContent): Promise<boolean> {
  const { html, text } = renderEmail(content);
  const { RESEND_API_KEY, EMAIL_FROM } = env();
  try {
    if (RESEND_API_KEY) {
      resend ??= new Resend(RESEND_API_KEY);
      const { error } = await resend.emails.send({
        from: EMAIL_FROM,
        to,
        subject: content.subject,
        html,
        text,
      });
      if (error) throw new Error(error.message);
      return true;
    }
    if (isProduction()) console.warn("[email] RESEND_API_KEY is not set; writing to .data/outbox instead of sending");
    const dir = path.join(process.cwd(), ".data", "outbox");
    await mkdir(dir, { recursive: true });
    const slug = content.subject.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 50);
    await writeFile(path.join(dir, `${Date.now()}-${slug}.html`), `<!-- to: ${escapeHtml(to)} -->\n${html}`);
    return true;
  } catch (error) {
    console.error(`[email] Could not send "${content.subject}":`, error instanceof Error ? error.message : error);
    return false;
  }
}
