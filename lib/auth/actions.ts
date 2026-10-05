"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { roleHome } from "@/lib/auth/roles";
import { linkAccount } from "@/lib/auth/session";
import { dataSource } from "@/lib/data/source";
import { emailConfigured, sendEmail } from "@/lib/email/send";
import { loginCodeEmail } from "@/lib/email/templates";
import { supabaseAdmin, supabaseUser } from "@/lib/supabase/server";

type ActionResult<T = object> = ({ ok: true } & T) | { ok: false; error: string };

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function isRegisteredEmail(email: string) {
  const admin = supabaseAdmin();
  const [staff, resident] = await Promise.all([
    admin.from("staff").select("email").eq("email", email).maybeSingle(),
    admin.from("residents").select("id").eq("email", email).maybeSingle(),
  ]);
  return Boolean(staff.data || resident.data);
}

// Login-email limits. The daily cap keeps us under Resend's free plan (100/day, 3,000/month) with room to spare.
const RESEND_COOLDOWN_SECONDS = 60;
const MAX_CODES_PER_EMAIL_PER_HOUR = 5;
const MAX_LOGIN_EMAILS_PER_DAY = 80;

/** Returns an error message when this email (or the whole app) has asked for too many codes; otherwise records the send. */
async function claimLoginEmailSend(email: string): Promise<string | null> {
  const admin = supabaseAdmin();
  const now = Date.now();
  const [recent, today] = await Promise.all([
    admin
      .from("login_code_requests")
      .select("created_at")
      .eq("email", email)
      .gte("created_at", new Date(now - 60 * 60 * 1000).toISOString())
      .order("created_at", { ascending: false }),
    admin
      .from("login_code_requests")
      .select("id", { count: "exact", head: true })
      .gte("created_at", new Date(now - 24 * 60 * 60 * 1000).toISOString()),
  ]);
  // Fail closed: if the limits can't be checked, don't send.
  if (recent.error || today.error) return "שליחת הקוד נכשלה. נסו שוב.";

  const last = recent.data[0];
  const secondsSinceLast = last ? (now - Date.parse(last.created_at)) / 1000 : Infinity;
  if (secondsSinceLast < RESEND_COOLDOWN_SECONDS) {
    return `כבר שלחנו קוד. אפשר לבקש קוד חדש בעוד ${Math.ceil(RESEND_COOLDOWN_SECONDS - secondsSinceLast)} שניות.`;
  }
  if (recent.data.length >= MAX_CODES_PER_EMAIL_PER_HOUR) return "ביקשתם יותר מדי קודים. נסו שוב בעוד שעה.";
  if ((today.count ?? 0) >= MAX_LOGIN_EMAILS_PER_DAY) return "לא ניתן לשלוח קודים כרגע. נסו שוב מחר.";

  // Record before sending, so two quick clicks can't both pass; rows older than a day are no longer needed.
  await admin.from("login_code_requests").insert({ email });
  await admin.from("login_code_requests").delete().lt("created_at", new Date(now - 24 * 60 * 60 * 1000).toISOString());
  return null;
}

// devCode is only ever set in local development, when the email could not be sent.
type LoginCodeResult = ActionResult<{ devCode?: string }>;

/** Step 1: email a one-time login code (and link) — only to emails a developer/admin registered, within the limits above. */
export async function requestLoginCode(rawEmail: string): Promise<LoginCodeResult> {
  const email = rawEmail.trim().toLowerCase();
  if (!EMAIL_PATTERN.test(email)) return { ok: false, error: "כתובת מייל לא תקינה" };
  if (!(await isRegisteredEmail(email))) {
    return { ok: false, error: "המייל לא רשום במערכת. פנו לחברה היזמית כדי שיוסיפו אתכם." };
  }
  const limitError = await claimLoginEmailSend(email);
  if (limitError) return { ok: false, error: limitError };

  const origin = (await headers()).get("origin") ?? "";
  if (emailConfigured()) return sendOwnLoginEmail(email, origin);

  // No Resend key: Supabase emails the login itself (its free-plan template has only the link, no code).
  const supabase = await supabaseUser();
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { shouldCreateUser: true, emailRedirectTo: `${origin}/auth/confirm` },
  });
  if (error) {
    return { ok: false, error: error.status === 429 ? "נשלחו יותר מדי קודים. נסו שוב בעוד כמה דקות." : "שליחת הקוד נכשלה. נסו שוב." };
  }
  return { ok: true };
}

/**
 * Supabase creates the one-time code without sending anything (admin generateLink, creates the user on first login);
 * we email it through Resend with our own Hebrew template. The code and the link are the same single-use token.
 */
async function sendOwnLoginEmail(email: string, origin: string): Promise<LoginCodeResult> {
  const { data, error } = await supabaseAdmin().auth.admin.generateLink({ type: "magiclink", email });
  if (error || !data.properties) return { ok: false, error: "שליחת הקוד נכשלה. נסו שוב." };

  const { email_otp: code, hashed_token: tokenHash } = data.properties;
  const link = `${origin}/auth/confirm?token_hash=${tokenHash}&type=email`;
  try {
    await sendEmail({ to: email, ...loginCodeEmail({ code, link }) });
  } catch (sendError) {
    console.error(sendError);
    // Local dev only: Resend's test sender reaches only the account owner, so hand the code to the login screen.
    if (process.env.NODE_ENV === "development") {
      console.log(`\n[dev] Login code for ${email}: ${code}\n[dev] or open: ${link}\n`);
      return { ok: true, devCode: code };
    }
    return { ok: false, error: "שליחת המייל נכשלה. נסו שוב." };
  }
  return { ok: true };
}

/** Step 2: check the code, start the session (cookies) and send the user to their role's home screen. */
export async function verifyLoginCode(rawEmail: string, code: string): Promise<ActionResult<{ home: string }>> {
  const email = rawEmail.trim().toLowerCase();
  const supabase = await supabaseUser();
  const { data, error } = await supabase.auth.verifyOtp({ email, token: code.trim(), type: "email" });
  if (error || !data.user) return { ok: false, error: "קוד שגוי או שפג תוקפו" };

  const role = await linkAccount(data.user.id, email);
  if (!role) {
    await supabase.auth.signOut();
    return { ok: false, error: "המייל לא רשום במערכת" };
  }
  return { ok: true, home: roleHome[role] };
}

export async function signOut() {
  if (dataSource === "supabase") {
    await (await supabaseUser()).auth.signOut();
  }
  redirect("/login");
}
