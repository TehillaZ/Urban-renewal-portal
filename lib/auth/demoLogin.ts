import "server-only";

/**
 * Demo login without a code: emails in DEMO_LOGIN_EMAILS (comma-separated) pick a role and enter directly — but only
 * until DEMO_LOGIN_UNTIL (an ISO date-time, e.g. 2026-10-12T23:59:00+03:00). Without a valid date it's off, so the
 * feature can't stay open by accident. Anyone who types the email gets in: use it only around a presentation.
 */
export function isDemoLogin(email: string) {
  const emails = (process.env.DEMO_LOGIN_EMAILS ?? "")
    .split(",")
    .map((entry) => entry.trim().toLowerCase())
    .filter(Boolean);
  const until = Date.parse(process.env.DEMO_LOGIN_UNTIL ?? "");
  return emails.includes(email.toLowerCase()) && Number.isFinite(until) && Date.now() < until;
}
