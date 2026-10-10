import "server-only";
import { emailConfigured, sendEmailBatch } from "@/lib/email/send";
import { supabaseAdmin } from "@/lib/supabase/server";

// Project emails (PLAN.md §15 step 12): who actually gets an email, the daily quota, and the "email" event that
// records every send. Called from server actions after they have checked the user may do the action; runs with
// the admin client because the event log and staff list are not writable/readable by developers or residents.

export type EmailKind = "invite" | "project_update" | "signature_request" | "signature_confirmation" | "signature_alert" | "announcement";

export type OutgoingEmail = { to: string; subject: string; html: string };

export type SendSummary = { sent: string[]; skipped: string[]; failed: string[]; /** The logged event text, e.g. for a toast. */ description: string };

const KIND_LABELS: Record<EmailKind, string> = {
  invite: "מייל הזמנה",
  project_update: "מייל עדכון פרויקט",
  signature_request: "מייל בקשת חתימה",
  signature_confirmation: "מייל אישור חתימה",
  signature_alert: "התראה ליזם על חתימה",
  announcement: "מייל עדכון מהפרויקט",
};

// Resend's free plan: 100 emails a day. Login codes (lib/auth/actions.ts) share it and come first, so project
// emails stop at this many per day, login codes included.
const DAILY_CAP = 90;

/**
 * EMAIL_ONLY_TO (comma-separated): while Resend has no verified domain it only delivers to the account owner, so
 * only these addresses are sent to; the rest are logged as "not sent". Unset = everyone (a domain is verified).
 */
function allowedRecipient(email: string) {
  const only = (process.env.EMAIL_ONLY_TO ?? "").split(",").map((entry) => entry.trim().toLowerCase()).filter(Boolean);
  return !only.length || only.includes(email.toLowerCase());
}

async function sentInLastDay() {
  const admin = supabaseAdmin();
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const [codes, emails] = await Promise.all([
    admin.from("login_code_requests").select("id", { count: "exact", head: true }).gte("created_at", since),
    admin.from("events").select("metadata").eq("type", "email").gte("created_at", since),
  ]);
  const projectEmails = (emails.data ?? []).reduce((sum, row) => sum + ((row.metadata as { sent?: string[] }).sent?.length ?? 0), 0);
  return (codes.count ?? 0) + projectEmails;
}

/**
 * Sends one kind of email for a project and logs one "email" event with who got it, who didn't and why.
 * Never throws: a failed send must not undo the action that triggered it.
 */
export async function sendProjectEmails(projectId: string, kind: EmailKind, emails: OutgoingEmail[]): Promise<SendSummary> {
  const summary: SendSummary = { sent: [], skipped: [], failed: [], description: "" };
  const reasons: string[] = [];
  const unique = [...new Map(emails.map((email) => [email.to.toLowerCase(), { ...email, to: email.to.toLowerCase() }])).values()];
  if (!unique.length) return summary;

  try {
    let toSend = unique.filter((email) => allowedRecipient(email.to));
    summary.skipped.push(...unique.filter((email) => !allowedRecipient(email.to)).map((email) => email.to));
    if (summary.skipped.length) reasons.push("אין דומיין מאומת");

    if (!emailConfigured()) {
      summary.skipped.push(...toSend.map((email) => email.to));
      toSend = [];
      reasons.push("שליחת מיילים לא מוגדרת");
    }

    const room = toSend.length ? Math.max(0, DAILY_CAP - (await sentInLastDay())) : 0;
    if (toSend.length > room) {
      summary.skipped.push(...toSend.slice(room).map((email) => email.to));
      toSend = toSend.slice(0, room);
      reasons.push("מכסת המיילים היומית");
    }

    if (toSend.length) {
      try {
        await sendEmailBatch(toSend);
        summary.sent.push(...toSend.map((email) => email.to));
      } catch (error) {
        summary.failed.push(...toSend.map((email) => email.to));
        reasons.push(error instanceof Error ? error.message : "שגיאת שליחה");
      }
    }
  } catch (error) {
    console.error("Project email failed", error);
  }

  const parts = [`נשלח ל-${summary.sent.length}`];
  if (summary.skipped.length) parts.push(`לא נשלח ל-${summary.skipped.length}`);
  if (summary.failed.length) parts.push(`נכשל ל-${summary.failed.length}`);
  summary.description = `${KIND_LABELS[kind]}: ${parts.join(", ")}${reasons.length ? ` (${[...new Set(reasons)].join("; ")})` : ""}`;
  const { sent, skipped, failed } = summary;
  const { error } = await supabaseAdmin()
    .from("events")
    .insert({ project_id: projectId, type: "email", description: summary.description, metadata: { email: kind, sent, skipped, failed } });
  if (error) console.error("Logging the email event failed", error.message);
  return summary;
}

/** Company name, notification switches and developer emails for a project's emails. */
export async function projectEmailContext(projectId: string) {
  const admin = supabaseAdmin();
  const { data: project } = await admin
    .from("projects")
    .select("name, company_id, companies(name, notification_settings)")
    .eq("id", projectId)
    .single();
  const company = project?.companies as unknown as { name: string; notification_settings: Record<string, boolean> } | null;
  return {
    projectName: project?.name ?? "",
    companyId: project?.company_id ?? null,
    companyName: company?.name ?? "",
    /** A switch from the company settings (step 8); missing = on. */
    enabled: (key: "resident_invite" | "stage_update" | "signature_alert") => company?.notification_settings?.[key] !== false,
  };
}

/** The company's developer emails (staff), for the new-signature alert. */
export async function companyDeveloperEmails(companyId: string) {
  const { data } = await supabaseAdmin().from("staff").select("email").eq("company_id", companyId).eq("role", "developer");
  return (data ?? []).map((row) => row.email);
}
