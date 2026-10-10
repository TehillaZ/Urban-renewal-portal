import "server-only";

/** Emails allowed to pick their role at login (MULTI_ROLE_EMAILS, comma-separated) — for demoing all three roles. */
export function canPickRole(email: string) {
  return (process.env.MULTI_ROLE_EMAILS ?? "")
    .split(",")
    .map((entry) => entry.trim().toLowerCase())
    .includes(email.toLowerCase());
}
