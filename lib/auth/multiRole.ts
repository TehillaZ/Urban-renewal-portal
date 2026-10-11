import "server-only";
import { isDemoLogin } from "@/lib/auth/demoLogin";

/**
 * Emails allowed to pick their role at login (MULTI_ROLE_EMAILS, comma-separated) — for demoing all three roles.
 * The no-code demo emails (lib/auth/demoLogin.ts) pick a role too, while they are active.
 */
export function canPickRole(email: string) {
  const listed = (process.env.MULTI_ROLE_EMAILS ?? "")
    .split(",")
    .map((entry) => entry.trim().toLowerCase())
    .includes(email.toLowerCase());
  return listed || isDemoLogin(email);
}
