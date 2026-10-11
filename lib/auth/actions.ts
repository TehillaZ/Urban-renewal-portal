"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { isDemoLogin } from "@/lib/auth/demoLogin";
import { consumeLoginLink } from "@/lib/auth/loginLinks";
import { canPickRole } from "@/lib/auth/multiRole";
import { roleHome, type Role } from "@/lib/auth/roles";
import { linkAccount } from "@/lib/auth/session";
import { dataSource } from "@/lib/data/source";
import { emailConfigured, sendEmail } from "@/lib/email/send";
import { loginCodeEmail } from "@/lib/email/templates";
import { supabaseAdmin, supabaseUser } from "@/lib/supabase/server";

type ActionResult<T = object> = ({ ok: true } & T) | { ok: false; error: string };

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Registers a multi-role email for the picked role, so linkAccount (which reads staff first, then residents) gives it
 * that role. As a resident it uses its existing resident row, or takes the first unsigned resident with no email.
 */
async function assignPickedRole(email: string, role: Role): Promise<boolean> {
  const admin = supabaseAdmin();
  if (role === "resident") {
    const { error: staffError } = await admin.from("staff").delete().eq("email", email);
    if (staffError) return false;
    const { data: existing } = await admin.from("residents").select("id, archived_at").eq("email", email).maybeSingle();
    if (existing && !existing.archived_at) return true;
    // Its resident was archived: free the email (unique) and take another resident.
    if (existing) await admin.from("residents").update({ email: null }).eq("id", existing.id);
    // Prefer a resident whose future apartment is set up, so the demo shows the 3D apartment, not "in preparation".
    const free = () => admin.from("residents").select("id").is("email", null).is("archived_at", null).eq("signed", false);
    const { data: withApartment } = await admin
      .from("residents")
      .select("id, apartments_future!inner(id)")
      .is("email", null)
      .is("archived_at", null)
      .eq("signed", false)
      .order("created_at")
      .limit(1)
      .maybeSingle();
    const { data: anyResident } = withApartment ? { data: null } : await free().order("created_at").limit(1).maybeSingle();
    const resident = withApartment ?? anyResident;
    if (!resident) return false;
    const { error } = await admin.from("residents").update({ email }).eq("id", resident.id);
    return !error;
  }

  let companyId: string | null = null;
  if (role === "developer") {
    const { data: company } = await admin.from("companies").select("id").order("created_at").limit(1).maybeSingle();
    if (!company) return false;
    companyId = company.id;
  }
  const { error } = await admin.from("staff").upsert({ email, role, company_id: companyId });
  return !error;
}

/** "yes", "no", or "disabled" for a developer whose company the admin disabled (staff is checked first, like linkAccount). */
async function registrationStatus(email: string): Promise<"yes" | "no" | "disabled"> {
  if (canPickRole(email)) return "yes";
  const admin = supabaseAdmin();
  const [staff, resident] = await Promise.all([
    admin.from("staff").select("role, companies(active)").eq("email", email).maybeSingle(),
    admin.from("residents").select("id").eq("email", email).is("archived_at", null).maybeSingle(),
  ]);
  if (staff.data) {
    const company = staff.data.companies as unknown as { active: boolean } | null;
    return staff.data.role === "developer" && !company?.active ? "disabled" : "yes";
  }
  return resident.data ? "yes" : "no";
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
// canPickRole tells the login screen to show the role picker (MULTI_ROLE_EMAILS).
// demo: a no-code demo email (lib/auth/demoLogin.ts) — nothing is sent; the screen asks only for the role.
type LoginCodeResult = ActionResult<{ devCode?: string; canPickRole?: boolean; demo?: boolean }>;

/** Step 1: email a one-time login code (and link) — only to emails a developer/admin registered, within the limits above. */
export async function requestLoginCode(rawEmail: string): Promise<LoginCodeResult> {
  const email = rawEmail.trim().toLowerCase();
  if (!EMAIL_PATTERN.test(email)) return { ok: false, error: "כתובת מייל לא תקינה" };
  const registration = await registrationStatus(email);
  if (registration === "no") return { ok: false, error: "המייל לא רשום במערכת. פנו לחברה היזמית כדי שיוסיפו אתכם." };
  if (registration === "disabled") return { ok: false, error: "החשבון של החברה שלכם מושבת. פנו למנהל המערכת." };
  if (isDemoLogin(email)) return { ok: true, canPickRole: true, demo: true };
  const limitError = await claimLoginEmailSend(email);
  if (limitError) return { ok: false, error: limitError };

  const origin = (await headers()).get("origin") ?? "";
  const result = emailConfigured() ? await sendOwnLoginEmail(email, origin) : await sendSupabaseLoginEmail(email, origin);
  return result.ok && canPickRole(email) ? { ...result, canPickRole: true } : result;
}

/** No Resend key: Supabase emails the login itself (its free-plan template has only the link, no code). */
async function sendSupabaseLoginEmail(email: string, origin: string): Promise<LoginCodeResult> {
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

/**
 * Step 2: check the code, start the session (cookies) and send the user to their role's home screen.
 * A MULTI_ROLE_EMAILS email also passes the role it picked; it is applied only after the code checks out.
 */
export async function verifyLoginCode(rawEmail: string, code: string, pickedRole?: Role): Promise<ActionResult<{ home: string }>> {
  const email = rawEmail.trim().toLowerCase();
  const supabase = await supabaseUser();
  const { data, error } = await supabase.auth.verifyOtp({ email, token: code.trim(), type: "email" });
  if (error || !data.user) return { ok: false, error: "קוד שגוי או שפג תוקפו" };

  if (pickedRole && Object.hasOwn(roleHome, pickedRole) &&canPickRole(email) && !(await assignPickedRole(email, pickedRole))) {
    await supabase.auth.signOut();
    return { ok: false, error: "לא ניתן להיכנס בתפקיד הזה כרגע" };
  }

  const role = await linkAccount(data.user.id, email);
  if (!role) {
    await supabase.auth.signOut();
    return { ok: false, error: "המייל לא רשום במערכת" };
  }
  return { ok: true, home: roleHome[role] };
}

/**
 * "Click to enter" on a personal login link (app/auth/invite): uses the link once, starts the session for its email
 * (a Supabase login token made on the server — nothing is emailed) and links the account like a code login does.
 */
export async function enterWithLoginLink(token: string): Promise<ActionResult<{ home: string }>> {
  if (dataSource !== "supabase") return { ok: false, error: "כניסה בקישור זמינה רק במצב Supabase" };
  const email = await consumeLoginLink(token);
  if (!email) return { ok: false, error: "הקישור כבר שומש או שפג תוקפו. בקשו מהחברה קישור חדש." };
  if ((await registrationStatus(email)) !== "yes") return { ok: false, error: "החשבון הזה לא פעיל. פנו לחברה היזמית." };

  const { data: link, error: linkError } = await supabaseAdmin().auth.admin.generateLink({ type: "magiclink", email });
  if (linkError || !link) return { ok: false, error: "הכניסה נכשלה. נסו שוב." };
  const supabase = await supabaseUser();
  const { data, error } = await supabase.auth.verifyOtp({ token_hash: link.properties.hashed_token, type: "email" });
  if (error || !data.user) return { ok: false, error: "הכניסה נכשלה. נסו שוב." };

  const role = await linkAccount(data.user.id, email);
  if (!role) {
    await supabase.auth.signOut();
    return { ok: false, error: "החשבון הזה לא פעיל. פנו לחברה היזמית." };
  }
  return { ok: true, home: roleHome[role] };
}

/** Demo email (while DEMO_LOGIN_UNTIL hasn't passed): enters as the picked role without a code. */
export async function demoLogin(rawEmail: string, pickedRole: Role): Promise<ActionResult<{ home: string }>> {
  const email = rawEmail.trim().toLowerCase();
  if (dataSource !== "supabase" || !isDemoLogin(email) || !Object.hasOwn(roleHome, pickedRole)) {
    return { ok: false, error: "כניסת ההדגמה לא פעילה" };
  }
  if (!(await assignPickedRole(email, pickedRole))) return { ok: false, error: "לא ניתן להיכנס בתפקיד הזה כרגע" };

  const { data: link, error: linkError } = await supabaseAdmin().auth.admin.generateLink({ type: "magiclink", email });
  if (linkError || !link) return { ok: false, error: "הכניסה נכשלה. נסו שוב." };
  const supabase = await supabaseUser();
  const { data, error } = await supabase.auth.verifyOtp({ token_hash: link.properties.hashed_token, type: "email" });
  if (error || !data.user) return { ok: false, error: "הכניסה נכשלה. נסו שוב." };

  const role = await linkAccount(data.user.id, email);
  if (!role) {
    await supabase.auth.signOut();
    return { ok: false, error: "לא ניתן להיכנס בתפקיד הזה כרגע" };
  }
  return { ok: true, home: roleHome[role] };
}

export async function signOut() {
  if (dataSource === "supabase") {
    await (await supabaseUser()).auth.signOut();
  }
  redirect("/login");
}
