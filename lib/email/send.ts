import "server-only";
import { Resend } from "resend";

let client: Resend | null = null;

/** True when RESEND_API_KEY is set; without it login falls back to Supabase's own (link-only) email. */
export function emailConfigured() {
  return Boolean(process.env.RESEND_API_KEY);
}

/**
 * Sends one email through Resend. EMAIL_FROM must be on a domain verified in Resend; until one is,
 * the default onboarding@resend.dev can only send to the Resend account owner's own address.
 */
export async function sendEmail({ to, subject, html }: { to: string; subject: string; html: string }) {
  client ??= new Resend(process.env.RESEND_API_KEY);
  const { error } = await client.emails.send({
    from: process.env.EMAIL_FROM || "Renewal <onboarding@resend.dev>",
    to,
    subject,
    html,
  });
  if (error) throw new Error(`Resend: ${error.message}`);
}

/** Sends several emails in one Resend call (up to 100 — Resend's batch limit). */
export async function sendEmailBatch(emails: { to: string; subject: string; html: string }[]) {
  client ??= new Resend(process.env.RESEND_API_KEY);
  const from = process.env.EMAIL_FROM || "Renewal <onboarding@resend.dev>";
  for (let start = 0; start < emails.length; start += 100) {
    const { error } = await client.batch.send(emails.slice(start, start + 100).map((email) => ({ from, ...email })));
    if (error) throw new Error(`Resend: ${error.message}`);
  }
}
