"use server";

import { createHash, randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { cookies, headers } from "next/headers";
import { after } from "next/server";
import { DEFAULT_STYLE, isApartmentStyle, type ApartmentStyle } from "@/lib/apartment/styles";
import { APARTMENT_TYPE_COLUMNS, countRooms, toApartmentType, type ApartmentType } from "@/lib/apartment/types";
import { createLoginLink } from "@/lib/auth/loginLinks";
import { authUsersByEmail, requireAccount } from "@/lib/auth/session";
import { ACTIVE_PROJECT_COOKIE, ADMIN_COMPANY_COOKIE } from "@/lib/data/activeProject";
import { BUILDING_STATUSES, MAX_FLOORS, type BuildingStatus } from "@/lib/data/buildingStatus";
import { toNotificationSettings, type NotificationSettings } from "@/lib/data/companySettings";
import { DOCUMENT_LIMITS, DOCUMENT_TYPES } from "@/lib/data/documentTypes";
import { PROJECT_STAGES, SIGNATURE_TARGETS, STARTING_STAGES } from "@/lib/data/projectStages";
import { getCurrentResident, getProject } from "@/lib/data/queries";
import { dataSource } from "@/lib/data/source";
import { APP_TIME_ZONE } from "@/lib/dates";
import { companyDeveloperEmails, projectEmailContext, sendProjectEmails, type OutgoingEmail } from "@/lib/email/notify";
import { announcementEmail, inviteEmail, newSignatureAlertEmail, projectUpdateEmail, signatureConfirmationEmail, signatureRequestEmail } from "@/lib/email/templates";
import type { AnnouncementAudience, ApartmentFuture, StaffRole } from "@/lib/data/types";
import { mockApartmentTypes, type ApartmentModel, type CompletedProject, type DocumentItem, type ResidentRow } from "@/lib/mock/data";
import { supabaseAdmin, supabaseUser } from "@/lib/supabase/server";

type ActionResult<T = object> = ({ ok: true } & T) | { ok: false; error: string };

const PHONE_PATTERN = /^05\d-?\d{7}$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_SIGNATURE_BYTES = 500_000;

function refreshAll() {
  // Every screen reads the same few tables; refresh them all after a write.
  revalidatePath("/", "layout");
}

// ---------- Emails (lib/email/notify.ts) ----------
// Batch emails go out in after(): once the action has answered, so saving stays fast and a failed send never
// undoes the action. Links are built from the request, so they point at whichever site (local/Vercel) was used.

async function portalUrl(path: string) {
  const requestHeaders = await headers();
  const origin = requestHeaders.get("origin") ?? `${requestHeaders.get("x-forwarded-proto") ?? "https"}://${requestHeaders.get("host")}`;
  return `${origin}${path}`;
}

type EmailResident = { name: string; email: string };

/** Residents of a project with a login email (archived ones left out); optionally only those who haven't signed. */
async function residentsWithEmail(projectId: string, onlyUnsigned: boolean): Promise<EmailResident[]> {
  let query = (await supabaseUser())
    .from("residents")
    .select("name, email, buildings!inner(project_id)")
    .eq("buildings.project_id", projectId)
    .is("archived_at", null)
    .not("email", "is", null);
  if (onlyUnsigned) query = query.eq("signed", false);
  const { data } = await query;
  return (data ?? []).map((row) => ({ name: row.name, email: row.email as string }));
}

/** force = a click on "send again", which goes out even when the company turned new-resident invites off. */
async function sendInvites(projectId: string, residents: EmailResident[], link: string, force: boolean) {
  const context = await projectEmailContext(projectId);
  if (!force && !context.enabled("resident_invite")) return null;
  return sendProjectEmails(
    projectId,
    "invite",
    residents.map((resident) => ({ to: resident.email, ...inviteEmail({ ...context, residentName: resident.name, link }) })),
  );
}

async function sendSignatureRequests(projectId: string, residents: EmailResident[], documentTitle: string, reminder: boolean, link: string) {
  const context = await projectEmailContext(projectId);
  return sendProjectEmails(
    projectId,
    "signature_request",
    residents.map((resident) => ({ to: resident.email, ...signatureRequestEmail({ ...context, residentName: resident.name, documentTitle, reminder, link }) })),
  );
}

/** Resident signs the agreement. The signatures trigger marks them signed, updates the % and logs the event. */
export async function signAgreement(signatureDataUrl: string): Promise<ActionResult<{ signedAt: string }>> {
  if (!signatureDataUrl.startsWith("data:image/png;base64,") || signatureDataUrl.length > MAX_SIGNATURE_BYTES) {
    return { ok: false, error: "חתימה לא תקינה" };
  }
  if (dataSource === "mock") {
    return { ok: true, signedAt: new Date().toISOString() };
  }

  const resident = await getCurrentResident();
  if (resident.signed) {
    return { ok: false, error: "ההסכם כבר נחתם" };
  }

  const supabase = await supabaseUser();
  const { data: agreement } = await supabase
    .from("documents")
    .select("id, content")
    .eq("project_id", resident.projectId)
    .eq("type", "agreement")
    .order("sort_order")
    .limit(1)
    .maybeSingle();
  if (!agreement) return { ok: false, error: "עדיין אין הסכם לחתימה בפרויקט" };

  const requestHeaders = await headers();
  const signedAt = new Date().toISOString();
  const { error } = await supabase.from("signatures").insert({
    resident_id: resident.id,
    document_id: agreement.id,
    signed_at: signedAt,
    signature_data: {
      image: signatureDataUrl,
      sha256: createHash("sha256").update(signatureDataUrl).digest("hex"),
      // Fingerprint of the agreement text as the resident saw it, so a later edit can't be passed off as what was signed.
      agreement_sha256: createHash("sha256").update(JSON.stringify(agreement.content)).digest("hex"),
    },
    ip_address: requestHeaders.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
    user_agent: requestHeaders.get("user-agent"),
  });
  if (error) {
    return { ok: false, error: "שמירת החתימה נכשלה. נסו שוב." };
  }

  // The resident's receipt always goes out; the developers' alert follows the company setting.
  const { email } = await requireAccount();
  const [residentLink, developerLink] = await Promise.all([portalUrl("/sign"), portalUrl("/developer")]);
  after(async () => {
    const context = await projectEmailContext(resident.projectId);
    const signedAtText = new Date(signedAt).toLocaleString("he-IL", { dateStyle: "long", timeStyle: "short", timeZone: APP_TIME_ZONE });
    await sendProjectEmails(resident.projectId, "signature_confirmation", [
      { to: email, ...signatureConfirmationEmail({ ...context, residentName: resident.name, signedAt: signedAtText, link: residentLink }) },
    ]);
    if (!context.enabled("signature_alert") || !context.companyId) return;
    const [developers, { data: project }] = await Promise.all([
      companyDeveloperEmails(context.companyId),
      supabaseAdmin().from("projects").select("signed_count, total_residents").eq("id", resident.projectId).single(),
    ]);
    const alert = newSignatureAlertEmail({
      ...context,
      residentName: resident.name,
      signedCount: project?.signed_count ?? 0,
      totalResidents: project?.total_residents ?? 0,
      link: developerLink,
    });
    await sendProjectEmails(resident.projectId, "signature_alert", developers.map((to): OutgoingEmail => ({ to, ...alert })));
  });

  refreshAll();
  return { ok: true, signedAt };
}

/** Demo helper: undo the logged-in resident's signature so it can be signed again live. Dev toolbar only. */
export async function resetDemoSignature(): Promise<ActionResult> {
  if (dataSource === "mock") return { ok: true };
  if (process.env.NODE_ENV === "production" && process.env.ALLOW_DEMO_RESET !== "true") {
    return { ok: false, error: "Reset is disabled in production" };
  }

  // Residents may never delete signatures (RLS), so this dev-only helper uses the admin client.
  const supabase = supabaseAdmin();
  const resident = await getCurrentResident();
  await supabase.from("signatures").delete().eq("resident_id", resident.id);
  await supabase.from("residents").update({ signed: false, signed_at: null }).eq("id", resident.id);
  // The residents trigger logs the signature_reset event.

  refreshAll();
  return { ok: true };
}

async function rememberActiveProject(projectId: string) {
  (await cookies()).set(ACTIVE_PROJECT_COOKIE, projectId, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 365 });
}

type ProjectInput = { name: string; description: string };

function validProjectInput({ name, description }: ProjectInput) {
  return name.length >= 2 && name.length <= 80 && description.length <= 1000;
}

/**
 * Developer (or admin, for a company they pick) creates a project. The timeline starts at the chosen stage;
 * the insert trigger logs a "project_created" event. The new project becomes the active one.
 */
export async function createProject(
  input: ProjectInput & { stage: string; companyId?: string },
): Promise<ActionResult<{ projectId: string | null }>> {
  const name = input.name.trim();
  const description = input.description.trim();
  const stageIndex = PROJECT_STAGES.indexOf(input.stage as (typeof PROJECT_STAGES)[number]);
  if (!validProjectInput({ name, description }) || !(STARTING_STAGES as readonly string[]).includes(input.stage)) {
    return { ok: false, error: "פרטי הפרויקט אינם תקינים" };
  }
  // Mock mode keeps the project in the browser only.
  if (dataSource === "mock") return { ok: true, projectId: null };

  const account = await requireAccount();
  const supabase = await supabaseUser();
  let companyId = input.companyId;
  if (account.role === "developer") {
    const { data: profile } = await supabase.from("profiles").select("company_id").eq("id", account.userId).single();
    companyId = profile?.company_id ?? undefined;
  }
  if (!companyId) return { ok: false, error: "יש לבחור חברה" };

  // Id made here rather than read back after the insert: RLS only lets the developer read the row once it exists.
  const projectId = randomUUID();
  const { error } = await supabase.from("projects").insert({
    id: projectId,
    company_id: companyId,
    name,
    description,
    status: input.stage === "חתימות" ? "signing" : "active",
    progress_stage: input.stage,
    timeline: PROJECT_STAGES.map((stage, index) => ({
      stage,
      completed: index < stageIndex,
      ...(index === stageIndex ? { current: true } : {}),
    })),
  });
  if (error) return { ok: false, error: "יצירת הפרויקט נכשלה" };

  await rememberActiveProject(projectId);
  refreshAll();
  return { ok: true, projectId };
}

/** Project settings tab: name, description and signing target. */
export async function updateProject(
  projectId: string,
  input: ProjectInput & { signatureTarget: number },
): Promise<ActionResult> {
  const name = input.name.trim();
  const description = input.description.trim();
  if (!validProjectInput({ name, description }) || !(SIGNATURE_TARGETS as readonly number[]).includes(input.signatureTarget)) {
    return { ok: false, error: "פרטי הפרויקט אינם תקינים" };
  }
  if (dataSource === "mock") return { ok: true };

  const supabase = await supabaseUser();
  const { data, error } = await supabase
    .from("projects")
    .update({ name, description, signature_target: input.signatureTarget })
    .eq("id", projectId)
    .select("id");
  // No row back = RLS hid it (not this user's project).
  if (error || !data?.length) return { ok: false, error: "שמירת ההגדרות נכשלה" };

  refreshAll();
  return { ok: true };
}

export type CompanyInput = {
  name: string;
  contactEmail: string;
  /** Storage path of a logo the browser just uploaded (lib/storage/upload.ts); omitted = keep the current logo. */
  logoPath?: string;
};

/** Settings screen: the company's name, contact email and logo. RLS lets a developer edit only their own company. */
export async function updateCompanySettings(companyId: string, input: CompanyInput): Promise<ActionResult> {
  const name = input.name.trim();
  const contactEmail = input.contactEmail.trim().toLowerCase();
  if (name.length < 2 || name.length > 80 || (contactEmail && !EMAIL_PATTERN.test(contactEmail))) {
    return { ok: false, error: "פרטי החברה אינם תקינים" };
  }
  if (input.logoPath && !input.logoPath.startsWith(`${companyId}/company/`)) return { ok: false, error: "הלוגו לא שייך לחברה" };
  if (dataSource === "mock") return { ok: true };

  const supabase = await supabaseUser();
  const images = supabase.storage.from("images");
  const { data: current } = await supabase.from("companies").select("logo_url").eq("id", companyId).maybeSingle();
  const { data, error } = await supabase
    .from("companies")
    .update({
      name,
      contact_email: contactEmail || null,
      ...(input.logoPath ? { logo_url: images.getPublicUrl(input.logoPath).data.publicUrl } : {}),
    })
    .eq("id", companyId)
    .select("id");
  // No row back = RLS hid it (not this user's company).
  if (error || !data?.length) return { ok: false, error: "שמירת פרטי החברה נכשלה" };

  // A replaced logo that was uploaded to Storage is no longer used anywhere.
  const oldPath = current?.logo_url?.split("/storage/v1/object/public/images/")[1];
  if (input.logoPath && oldPath?.startsWith(`${companyId}/company/`)) await images.remove([decodeURIComponent(oldPath)]);

  refreshAll();
  return { ok: true };
}

/** Settings screen: which emails the company sends (used by the emails in step 12). */
export async function updateNotificationSettings(companyId: string, settings: NotificationSettings): Promise<ActionResult> {
  if (dataSource === "mock") return { ok: true };

  const supabase = await supabaseUser();
  const { data, error } = await supabase
    .from("companies")
    .update({ notification_settings: toNotificationSettings(settings) })
    .eq("id", companyId)
    .select("id");
  if (error || !data?.length) return { ok: false, error: "שמירת ההתראות נכשלה" };

  refreshAll();
  return { ok: true };
}

type BuildingInput = { address: string; floors: number; status: BuildingStatus };

function cleanBuildingInput(input: BuildingInput): BuildingInput | null {
  const building = { address: input.address.trim(), floors: input.floors, status: input.status };
  const valid =
    building.address.length >= 2 &&
    building.address.length <= 80 &&
    Number.isInteger(building.floors) &&
    building.floors >= 1 &&
    building.floors <= MAX_FLOORS &&
    BUILDING_STATUSES.some((item) => item.value === building.status);
  return valid ? building : null;
}

const DUPLICATE_ADDRESS = "כבר יש בפרויקט בניין בכתובת הזו";

/** Developer adds a building to a project. */
export async function addBuilding(projectId: string, input: BuildingInput): Promise<ActionResult<{ buildingId: string }>> {
  const building = cleanBuildingInput(input);
  if (!building) return { ok: false, error: "פרטי הבניין אינם תקינים" };
  if (dataSource === "mock") return { ok: true, buildingId: `mock-${Date.now()}` };

  // Id made here, as in createProject, so nothing has to be read back through RLS after the insert.
  const buildingId = randomUUID();
  const supabase = await supabaseUser();
  const { error } = await supabase.from("buildings").insert({ id: buildingId, project_id: projectId, ...building });
  if (error) return { ok: false, error: error.code === "23505" ? DUPLICATE_ADDRESS : "הוספת הבניין נכשלה" };

  refreshAll();
  return { ok: true, buildingId };
}

/** Developer edits a building's address, floors or status. */
export async function updateBuilding(buildingId: string, input: BuildingInput): Promise<ActionResult> {
  const building = cleanBuildingInput(input);
  if (!building) return { ok: false, error: "פרטי הבניין אינם תקינים" };
  if (dataSource === "mock") return { ok: true };

  const supabase = await supabaseUser();
  const { data, error } = await supabase.from("buildings").update(building).eq("id", buildingId).select("id");
  if (error) return { ok: false, error: error.code === "23505" ? DUPLICATE_ADDRESS : "שמירת הבניין נכשלה" };
  if (!data.length) return { ok: false, error: "הבניין לא נמצא" };

  refreshAll();
  return { ok: true };
}

/** Developer deletes an empty building. Buildings with residents are kept (deleting would cascade to the residents). */
export async function deleteBuilding(buildingId: string): Promise<ActionResult> {
  if (dataSource === "mock") return { ok: true };

  const supabase = await supabaseUser();
  const { count, error: countError } = await supabase
    .from("residents")
    .select("id", { count: "exact", head: true })
    .eq("building_id", buildingId);
  if (countError) return { ok: false, error: "מחיקת הבניין נכשלה" };
  if (count) return { ok: false, error: "בבניין יש דיירים — קודם יש להעביר או למחוק אותם" };

  const { data, error } = await supabase.from("buildings").delete().eq("id", buildingId).select("id");
  if (error || !data.length) return { ok: false, error: "מחיקת הבניין נכשלה" };

  refreshAll();
  return { ok: true };
}

/** Developer picks the project the developer screens work on (sidebar picker, opening a project). */
export async function setActiveProject(projectId: string): Promise<ActionResult> {
  if (dataSource === "mock") return { ok: true };

  // Only remember projects this user can see (RLS); anything else would silently fall back to the first project.
  const supabase = await supabaseUser();
  const { data } = await supabase.from("projects").select("id").eq("id", projectId).maybeSingle();
  if (!data) return { ok: false, error: "הפרויקט לא נמצא" };

  await rememberActiveProject(projectId);
  return { ok: true };
}

type ResidentInput = Omit<ResidentRow, "id" | "signed" | "archived">;

function cleanResidentInput(input: ResidentInput): ResidentInput | null {
  const resident = {
    name: input.name.trim(),
    phone: input.phone.trim(),
    email: input.email?.trim().toLowerCase() || undefined,
    building: input.building,
    apt: input.apt.trim(),
  };
  const valid =
    resident.name.length >= 2 &&
    resident.name.length <= 80 &&
    PHONE_PATTERN.test(resident.phone) &&
    /^\d{1,4}$/.test(resident.apt) &&
    (!resident.email || EMAIL_PATTERN.test(resident.email));
  return valid ? resident : null;
}

const DUPLICATE_RESIDENT = "הטלפון, המייל או הדירה כבר קיימים";

/**
 * After a unique-constraint error: says exactly what is taken. The apartment belongs to this project, so its
 * resident is named; a phone or email may belong to another company's resident, so that one is only reported.
 */
async function duplicateResidentMessage(resident: ResidentInput, buildingId: string, excludeId?: string) {
  const admin = supabaseAdmin();
  const [apartment, phone, email] = await Promise.all([
    admin.from("residents").select("id, name").eq("building_id", buildingId).eq("apartment_number", resident.apt),
    admin.from("residents").select("id").eq("phone", resident.phone),
    admin.from("residents").select("id").eq("email", resident.email ?? ""),
  ]);
  const taken = <T extends { id: string }>(rows: T[] | null) => (rows ?? []).filter((row) => row.id !== excludeId);
  const apartmentOwner = taken(apartment.data)[0];
  if (apartmentOwner) return `דירה ${resident.apt} ב${resident.building} כבר שייכת ל${apartmentOwner.name}`;
  if (taken(phone.data).length) return `הטלפון ${resident.phone} כבר רשום לדייר אחר במערכת`;
  if (resident.email && taken(email.data).length) return `המייל ${resident.email} כבר רשום לדייר אחר במערכת`;
  return DUPLICATE_RESIDENT;
}

async function findBuildingId(projectId: string, address: string) {
  const supabase = await supabaseUser();
  const { data } = await supabase.from("buildings").select("id").eq("project_id", projectId).eq("address", address).maybeSingle();
  return data?.id ?? null;
}

/** Developer adds a resident to a project (the insert trigger logs an "invite" event). The email is the resident's login. */
export async function addResident(input: ResidentInput, projectId: string): Promise<ActionResult<{ resident: ResidentRow }>> {
  const clean = cleanResidentInput(input);
  if (!clean) return { ok: false, error: "פרטי הדייר אינם תקינים" };
  // Id made here so the new row is known without reading it back through RLS.
  const resident: ResidentRow = { id: randomUUID(), ...clean, signed: false };
  if (dataSource === "mock") return { ok: true, resident };

  const buildingId = await findBuildingId(projectId, resident.building);
  if (!buildingId) return { ok: false, error: "הבניין לא נמצא" };

  const supabase = await supabaseUser();
  const { error } = await supabase.from("residents").insert({
    id: resident.id,
    building_id: buildingId,
    name: resident.name,
    phone: resident.phone,
    apartment_number: resident.apt,
    email: resident.email ?? null,
  });
  if (error) return { ok: false, error: error.code === "23505" ? await duplicateResidentMessage(resident, buildingId) : "שמירת הדייר נכשלה" };

  if (resident.email) {
    const link = await portalUrl("/login");
    const invitee = { name: resident.name, email: resident.email };
    after(() => sendInvites(projectId, [invitee], link, false));
  }
  refreshAll();
  return { ok: true, resident };
}

/** Developer clicks "send the invitation again". Sent right away, so the toast can say what really happened. */
export async function resendResidentInvite(residentId: string): Promise<ActionResult<{ message: string }>> {
  if (dataSource === "mock") return { ok: true, message: "ההזמנה נשלחה" };
  const { data: resident } = await (await supabaseUser())
    .from("residents")
    .select("name, email, archived_at, buildings(project_id)")
    .eq("id", residentId)
    .maybeSingle();
  if (!resident || resident.archived_at) return { ok: false, error: "הדייר לא נמצא" };
  if (!resident.email) return { ok: false, error: "לדייר אין מייל — הוסיפו מייל בעריכת הדייר" };

  const projectId = (resident.buildings as unknown as { project_id: string }).project_id;
  const summary = await sendInvites(projectId, [{ name: resident.name, email: resident.email }], await portalUrl("/login"), true);
  refreshAll();
  return { ok: true, message: summary?.description ?? "" };
}

/** Developer clicks "remind to sign" for one resident who hasn't signed. Sent right away. */
export async function remindResidentToSign(residentId: string): Promise<ActionResult<{ message: string }>> {
  if (dataSource === "mock") return { ok: true, message: "התזכורת נשלחה" };
  const supabase = await supabaseUser();
  const { data: resident } = await supabase
    .from("residents")
    .select("name, email, signed, archived_at, buildings(project_id)")
    .eq("id", residentId)
    .maybeSingle();
  if (!resident || resident.archived_at) return { ok: false, error: "הדייר לא נמצא" };
  if (resident.signed) return { ok: false, error: "הדייר כבר חתם" };
  if (!resident.email) return { ok: false, error: "לדייר אין מייל — הוסיפו מייל בעריכת הדייר" };

  const projectId = (resident.buildings as unknown as { project_id: string }).project_id;
  const { data: agreement } = await supabase
    .from("documents")
    .select("title")
    .eq("project_id", projectId)
    .eq("type", "agreement")
    .limit(1)
    .maybeSingle();
  const summary = await sendSignatureRequests(
    projectId,
    [{ name: resident.name, email: resident.email }],
    agreement?.title ?? "הסכם הפינוי-בינוי",
    true,
    await portalUrl("/sign"),
  );
  refreshAll();
  return { ok: true, message: summary.description };
}

/** Developer edits a resident: details, login email, apartment, or a move to another building of the same project. */
export async function updateResident(residentId: string, input: ResidentInput, projectId: string): Promise<ActionResult<{ resident: ResidentInput }>> {
  const resident = cleanResidentInput(input);
  if (!resident) return { ok: false, error: "פרטי הדייר אינם תקינים" };
  if (dataSource === "mock") return { ok: true, resident };

  const buildingId = await findBuildingId(projectId, resident.building);
  if (!buildingId) return { ok: false, error: "הבניין לא נמצא" };

  const supabase = await supabaseUser();
  const { data, error } = await supabase
    .from("residents")
    .update({ building_id: buildingId, name: resident.name, phone: resident.phone, apartment_number: resident.apt, email: resident.email ?? null })
    .eq("id", residentId)
    .select("id");
  if (error) return { ok: false, error: error.code === "23505" ? await duplicateResidentMessage(resident, buildingId, residentId) : "שמירת הדייר נכשלה" };
  if (!data.length) return { ok: false, error: "הדייר לא נמצא" };

  refreshAll();
  return { ok: true, resident };
}

/** Developer deletes a resident who never signed. A resident with a signature is archived instead (legal record). */
export async function deleteResident(residentId: string): Promise<ActionResult> {
  if (dataSource === "mock") return { ok: true };

  const supabase = await supabaseUser();
  const [{ data: resident }, { count }] = await Promise.all([
    supabase.from("residents").select("signed").eq("id", residentId).maybeSingle(),
    supabase.from("signatures").select("id", { count: "exact", head: true }).eq("resident_id", residentId),
  ]);
  if (!resident) return { ok: false, error: "הדייר לא נמצא" };
  if (resident.signed || count) return { ok: false, error: "לדייר יש חתימה — אפשר רק להעביר לארכיון" };

  const { data, error } = await supabase.from("residents").delete().eq("id", residentId).select("id");
  if (error || !data.length) return { ok: false, error: "מחיקת הדייר נכשלה" };

  refreshAll();
  return { ok: true };
}

/** Developer archives a resident (hidden, can't log in, not counted) or restores them. The signature stays. */
export async function setResidentArchived(residentId: string, archived: boolean): Promise<ActionResult> {
  if (dataSource === "mock") return { ok: true };

  const supabase = await supabaseUser();
  const { data, error } = await supabase
    .from("residents")
    .update({ archived_at: archived ? new Date().toISOString() : null })
    .eq("id", residentId)
    .select("user_id");
  if (error || !data.length) return { ok: false, error: "העדכון נכשל" };

  // End access right away: without a profile the proxy sends them to /login, and linkAccount won't recreate it.
  // The row was just updated through RLS, so this developer may manage it; profiles are only writable with the secret key.
  const userId = data[0].user_id;
  if (archived && userId) await supabaseAdmin().from("profiles").delete().eq("id", userId).eq("role", "resident");

  refreshAll();
  return { ok: true };
}

/**
 * Developer marks a resident signed (a signature given outside the app, e.g. on paper) or pending again.
 * Signed = a "manual" signatures row, so it is recorded like any signature (the trigger marks the resident and logs it).
 * Pending = the resident row only; earlier signature rows are kept as history and the trigger logs the change.
 */
export async function setResidentSigned(residentId: string, signed: boolean): Promise<ActionResult> {
  if (dataSource === "mock") return { ok: true };

  const supabase = await supabaseUser();
  if (signed) {
    const account = await requireAccount();
    const requestHeaders = await headers();
    const { error } = await supabase.from("signatures").insert({
      resident_id: residentId,
      signature_data: { method: "manual", marked_by: account.email },
      ip_address: requestHeaders.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
      user_agent: requestHeaders.get("user-agent"),
    });
    if (error) return { ok: false, error: "העדכון נכשל" };
  } else {
    const { data, error } = await supabase.from("residents").update({ signed: false, signed_at: null }).eq("id", residentId).select("id");
    if (error || !data.length) return { ok: false, error: "העדכון נכשל" };
  }

  refreshAll();
  return { ok: true };
}

type DocumentInput = Omit<DocumentItem, "id">;

function cleanDocumentInput(input: DocumentInput): DocumentInput | null {
  const document: DocumentInput = {
    title: input.title.trim(),
    type: input.type,
    description: input.description.trim(),
    requiresSignature: Boolean(input.requiresSignature),
    content: input.content
      .map((section) => ({ title: section.title.trim(), body: section.body.trim() }))
      .filter((section) => section.title || section.body),
  };
  const valid =
    document.title.length >= 2 &&
    document.title.length <= DOCUMENT_LIMITS.title &&
    document.description.length <= DOCUMENT_LIMITS.description &&
    DOCUMENT_TYPES.some((item) => item.value === document.type) &&
    document.content.length <= DOCUMENT_LIMITS.sections &&
    document.content.every(
      (section) => section.title.length <= DOCUMENT_LIMITS.sectionTitle && section.body.length <= DOCUMENT_LIMITS.sectionBody,
    );
  return valid ? document : null;
}

/** The resident signs "the agreement", so a project may have only one document of that type. */
async function agreementTaken(projectId: string, exceptDocumentId?: string) {
  const supabase = await supabaseUser();
  let query = supabase.from("documents").select("id", { count: "exact", head: true }).eq("project_id", projectId).eq("type", "agreement");
  if (exceptDocumentId) query = query.neq("id", exceptDocumentId);
  const { count } = await query;
  return Boolean(count);
}

const AGREEMENT_EXISTS = "לפרויקט כבר יש מסמך הסכם — אפשר לערוך אותו";

/** Developer writes a new document for a project (text sections, no file). The insert trigger logs it. */
export async function createDocument(projectId: string, input: DocumentInput): Promise<ActionResult<{ document: DocumentItem }>> {
  const clean = cleanDocumentInput(input);
  if (!clean) return { ok: false, error: "פרטי המסמך אינם תקינים" };
  const document: DocumentItem = { id: randomUUID(), ...clean };
  if (dataSource === "mock") return { ok: true, document };
  if (document.type === "agreement" && (await agreementTaken(projectId))) return { ok: false, error: AGREEMENT_EXISTS };

  const supabase = await supabaseUser();
  // New documents go last in the resident's list.
  const { count } = await supabase.from("documents").select("id", { count: "exact", head: true }).eq("project_id", projectId);
  const { error } = await supabase.from("documents").insert({
    id: document.id,
    project_id: projectId,
    title: document.title,
    type: document.type,
    description: document.description,
    requires_signature: document.requiresSignature,
    content: document.content,
    sort_order: count ?? 0,
  });
  if (error) return { ok: false, error: "שמירת המסמך נכשלה" };

  if (document.requiresSignature) {
    const [residents, link] = await Promise.all([residentsWithEmail(projectId, true), portalUrl("/sign")]);
    if (residents.length) after(() => sendSignatureRequests(projectId, residents, document.title, false, link));
  }
  refreshAll();
  return { ok: true, document };
}

/** Developer edits a document's details or text. */
export async function updateDocument(documentId: string, projectId: string, input: DocumentInput): Promise<ActionResult<{ document: DocumentItem }>> {
  const clean = cleanDocumentInput(input);
  if (!clean) return { ok: false, error: "פרטי המסמך אינם תקינים" };
  const document: DocumentItem = { id: documentId, ...clean };
  if (dataSource === "mock") return { ok: true, document };
  if (document.type === "agreement" && (await agreementTaken(projectId, documentId))) return { ok: false, error: AGREEMENT_EXISTS };

  const supabase = await supabaseUser();
  const { data, error } = await supabase
    .from("documents")
    .update({
      title: document.title,
      type: document.type,
      description: document.description,
      requires_signature: document.requiresSignature,
      content: document.content,
    })
    .eq("id", documentId)
    .select("id");
  if (error || !data.length) return { ok: false, error: "שמירת המסמך נכשלה" };

  refreshAll();
  return { ok: true, document };
}

/** Developer deletes a document — not one that residents already signed (the signatures point to it). */
export async function deleteDocument(documentId: string): Promise<ActionResult> {
  if (dataSource === "mock") return { ok: true };

  const supabase = await supabaseUser();
  const { count, error: countError } = await supabase
    .from("signatures")
    .select("id", { count: "exact", head: true })
    .eq("document_id", documentId);
  if (countError) return { ok: false, error: "מחיקת המסמך נכשלה" };
  if (count) return { ok: false, error: "דיירים כבר חתמו על המסמך — אפשר לערוך אותו, לא למחוק" };

  const { data, error } = await supabase.from("documents").delete().eq("id", documentId).select("id");
  if (error || !data.length) return { ok: false, error: "מחיקת המסמך נכשלה" };

  refreshAll();
  return { ok: true };
}

/** Resident opened a document: logged as "view_document". Residents can't write events, so after the RLS check the server logs it. */
export async function logDocumentView(documentId: string): Promise<void> {
  if (dataSource === "mock") return;

  const resident = await getCurrentResident();
  const { data: document } = await (await supabaseUser())
    .from("documents")
    .select("id, title, project_id")
    .eq("id", documentId)
    .maybeSingle();
  if (!document) return;

  await supabaseAdmin().from("events").insert({
    project_id: document.project_id,
    type: "view_document",
    description: `${resident.name} צפה/תה במסמך "${document.title}"`,
    metadata: { resident_id: resident.id, document_id: document.id },
  });
}

export type ApartmentSetup = {
  types: ApartmentType[];
  /** The resident's current apartment, or null when not set up yet. */
  apartment: (ApartmentFuture & { typeId: string | null }) | null;
};

/** Developer opens the "future apartment" form: the standard types and the resident's current apartment. */
export async function loadApartmentSetup(residentId: string): Promise<ActionResult<ApartmentSetup>> {
  if (dataSource === "mock") return { ok: true, types: mockApartmentTypes, apartment: null };

  const supabase = await supabaseUser();
  const [{ data: types, error }, { data: row }] = await Promise.all([
    supabase.from("apartment_types").select(APARTMENT_TYPE_COLUMNS).order("sort_order"),
    supabase.from("apartments_future").select("*").eq("resident_id", residentId).maybeSingle(),
  ]);
  if (error || !types) return { ok: false, error: "טעינת סוגי הדירות נכשלה" };

  const apartment = row
    ? {
        typeId: row.apartment_type_id,
        sizeBefore: Number(row.size_before),
        sizeAfter: Number(row.size_after),
        roomsBefore: row.rooms_before,
        roomsAfter: row.rooms_after,
        balcony: row.balcony,
        balconySize: Number(row.balcony_size ?? 0),
        parking: row.parking,
        mamad: row.mamad,
        model3dUrl: row.model_3d_url,
        renderFallbackUrl: row.render_fallback_url,
        rooms: row.rooms,
        openings: row.openings,
        style: isApartmentStyle(row.style) ? row.style : DEFAULT_STYLE,
      }
    : null;
  return { ok: true, types: types.map(toApartmentType), apartment };
}

export type ApartmentInput = {
  typeId: string;
  sizeBefore: number;
  sizeAfter: number;
  roomsBefore: number;
  balcony: boolean;
  balconySize: number;
  parking: boolean;
  mamad: boolean;
  /** Interior design style of the 3D apartment. */
  style: ApartmentStyle;
  /** Storage paths of files the browser just uploaded (lib/storage/upload.ts); omitted = keep the current file. */
  renderPath?: string;
  modelPath?: string;
  removeModel?: boolean;
};

const DEFAULT_RENDER = "/mock/apartment-render.svg";

function validApartmentInput(input: ApartmentInput) {
  const between = (value: number, min: number, max: number) => Number.isFinite(value) && value >= min && value <= max;
  return (
    between(input.sizeBefore, 10, 1000) &&
    between(input.sizeAfter, 10, 1000) &&
    Number.isInteger(input.roomsBefore) &&
    between(input.roomsBefore, 1, 15) &&
    between(input.balcony ? input.balconySize : 0, 0, 200) &&
    isApartmentStyle(input.style)
  );
}

/**
 * Developer sets up (or changes) a resident's future apartment from a standard type. The type's layout is copied
 * into the apartment, so the resident's plan and 3D tour never change when the type library does.
 */
export async function saveApartmentFuture(residentId: string, input: ApartmentInput): Promise<ActionResult> {
  if (!validApartmentInput(input)) return { ok: false, error: "פרטי הדירה אינם תקינים" };
  if (dataSource === "mock") return { ok: true };

  const supabase = await supabaseUser();
  const [{ data: type }, { data: resident }, { data: current }] = await Promise.all([
    supabase.from("apartment_types").select("id, rooms, openings").eq("id", input.typeId).maybeSingle(),
    supabase.from("residents").select("id, buildings(project_id, projects(company_id))").eq("id", residentId).maybeSingle(),
    supabase.from("apartments_future").select("model_3d_url, render_fallback_url").eq("resident_id", residentId).maybeSingle(),
  ]);
  if (!type) return { ok: false, error: "סוג הדירה לא נמצא" };
  if (!resident) return { ok: false, error: "הדייר לא נמצא" };

  // Uploaded files must be in this resident's project folder (the storage policies already limited who could upload there).
  const building = resident.buildings as unknown as { project_id: string; projects: { company_id: string } };
  const folder = `${building.projects.company_id}/${building.project_id}/`;
  if ([input.renderPath, input.modelPath].some((path) => path && !path.startsWith(folder))) {
    return { ok: false, error: "הקובץ לא שייך לפרויקט" };
  }
  const publicUrl = (bucket: "images" | "models-3d", path: string) => supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl;

  const rooms = type.rooms as ApartmentType["rooms"];
  const { error } = await supabase.from("apartments_future").upsert(
    {
      resident_id: residentId,
      apartment_type_id: type.id,
      size_before: input.sizeBefore,
      size_after: input.sizeAfter,
      rooms_before: input.roomsBefore,
      rooms_after: countRooms(rooms),
      balcony: input.balcony,
      balcony_size: input.balcony ? input.balconySize : null,
      parking: input.parking,
      mamad: input.mamad,
      rooms,
      openings: type.openings,
      style: input.style,
      render_fallback_url: input.renderPath ? publicUrl("images", input.renderPath) : (current?.render_fallback_url ?? DEFAULT_RENDER),
      model_3d_url: input.removeModel ? null : input.modelPath ? publicUrl("models-3d", input.modelPath) : (current?.model_3d_url ?? null),
    },
    { onConflict: "resident_id" },
  );
  if (error) return { ok: false, error: "שמירת הדירה נכשלה" };

  refreshAll();
  return { ok: true };
}

/** Developer moves the project to its next stage (the projects trigger logs a stage_change event). */
export async function advanceProjectStage(projectId: string): Promise<ActionResult<{ stage: string }>> {
  if (dataSource === "mock") return { ok: true, stage: "" };

  const project = await getProject(projectId);
  const currentIndex = project.timeline.findIndex((step) => step.current);
  const next = project.timeline[currentIndex + 1];
  if (!next) return { ok: false, error: "הפרויקט כבר בשלב האחרון" };

  const timeline = project.timeline.map((step, index) => ({
    stage: step.stage,
    completed: index <= currentIndex,
    current: index === currentIndex + 1,
  }));
  const supabase = await supabaseUser();
  const { error } = await supabase.from("projects").update({ progress_stage: next.stage, timeline }).eq("id", projectId);
  if (error) return { ok: false, error: "עדכון השלב נכשל" };

  const [residents, link] = await Promise.all([residentsWithEmail(projectId, false), portalUrl("/dashboard")]);
  if (residents.length) {
    after(async () => {
      const context = await projectEmailContext(projectId);
      if (!context.enabled("stage_update")) return;
      await sendProjectEmails(
        projectId,
        "project_update",
        residents.map((resident) => ({ to: resident.email, ...projectUpdateEmail({ ...context, residentName: resident.name, stage: next.stage, link }) })),
      );
    });
  }
  refreshAll();
  return { ok: true, stage: next.stage };
}

export type AnnouncementInput = { audience: AnnouncementAudience; subject: string; message: string };

/**
 * Developer sends an update to residents: saved as an "announcement" event (the residents' dashboards show it, live)
 * and emailed to the chosen residents who have an email.
 */
export async function sendAnnouncement(projectId: string, input: AnnouncementInput): Promise<ActionResult<{ message: string }>> {
  const subject = input.subject.trim();
  const message = input.message.trim();
  if (subject.length < 2 || subject.length > 120 || message.length < 2 || message.length > 2000) {
    return { ok: false, error: "יש למלא נושא והודעה" };
  }
  if (dataSource === "mock") return { ok: true, message: "העדכון נשלח" };

  // Who it is for — read as the developer, so RLS also confirms the project is theirs.
  const supabase = await supabaseUser();
  let query = supabase
    .from("residents")
    .select("name, email, building_id, buildings!inner(project_id, address)")
    .eq("buildings.project_id", projectId)
    .is("archived_at", null);
  if (input.audience === "pending") query = query.eq("signed", false);
  else if (input.audience !== "all") query = query.eq("building_id", input.audience);
  const { data: residents, error } = await query;
  if (error || !residents) return { ok: false, error: "שליחת העדכון נכשלה" };
  if (!residents.length) return { ok: false, error: "אין דיירים בקבוצה שנבחרה" };

  const audienceLabel =
    input.audience === "all"
      ? "כל הדיירים"
      : input.audience === "pending"
        ? "ממתינים לחתימה"
        : (residents[0].buildings as unknown as { address: string }).address;
  // Developers can only read events (RLS), so the event is written with the admin client after the check above.
  const { error: insertError } = await supabaseAdmin()
    .from("events")
    .insert({
      project_id: projectId,
      type: "announcement",
      description: subject,
      metadata: { subject, message, audience: input.audience, audience_label: audienceLabel, residents: residents.length },
    });
  if (insertError) return { ok: false, error: "שמירת העדכון נכשלה" };

  const withEmail = residents.filter((resident) => resident.email);
  if (withEmail.length) {
    const link = await portalUrl("/dashboard");
    after(async () => {
      const context = await projectEmailContext(projectId);
      await sendProjectEmails(
        projectId,
        "announcement",
        withEmail.map((resident) => ({
          to: resident.email as string,
          ...announcementEmail({ ...context, residentName: resident.name, subject, message, link }),
        })),
      );
    });
  }
  refreshAll();
  return {
    ok: true,
    message: `העדכון נשמר ויוצג ל-${residents.length} דיירים${withEmail.length ? ` · נשלח במייל ל-${withEmail.length} דיירים עם מייל` : ""}`,
  };
}

// ---------- Admin: staff (developer/admin logins) ----------

type StaffInput = { role: StaffRole; companyId: string | null };

function cleanStaffInput(input: StaffInput): StaffInput | null {
  if (input.role !== "developer" && input.role !== "admin") return null;
  // Developers belong to a company; admins see every company.
  if (input.role === "developer" && !input.companyId) return null;
  return { role: input.role, companyId: input.role === "admin" ? null : input.companyId };
}

async function requireAdmin() {
  const account = await requireAccount();
  return account.role === "admin" ? account : null;
}

/** True when this change would leave no admin (the staff screen would lock everyone out). */
async function isLastAdmin(supabase: Awaited<ReturnType<typeof supabaseUser>>, email: string) {
  const { data } = await supabase.from("staff").select("email").eq("role", "admin");
  return Boolean(data?.some((row) => row.email === email) && data.length <= 1);
}

/**
 * Applies a staff change to the user's profile right away (proxy.ts and RLS read the role from profiles), instead of
 * at their next login. null = removed: the profile is deleted, so their very next request is sent to /login.
 */
async function syncStaffProfile(email: string, input: StaffInput | null) {
  const user = (await authUsersByEmail()).get(email);
  if (!user) return;
  const supabase = await supabaseUser();
  if (input) await supabase.from("profiles").upsert({ id: user.id, role: input.role, company_id: input.companyId });
  else await supabase.from("profiles").delete().eq("id", user.id);
}

/** Admin adds a developer or admin login. A resident's email can't be staff: login would treat it as staff. */
export async function addStaff(rawEmail: string, rawInput: StaffInput): Promise<ActionResult> {
  const email = rawEmail.trim().toLowerCase();
  const input = cleanStaffInput(rawInput);
  if (!EMAIL_PATTERN.test(email) || !input) return { ok: false, error: "פרטי איש הצוות אינם תקינים" };
  if (dataSource === "mock") return { ok: true };
  if (!(await requireAdmin())) return { ok: false, error: "רק אדמין יכול לנהל הרשאות" };

  const supabase = await supabaseUser();
  const [{ data: existing }, { data: resident }] = await Promise.all([
    supabase.from("staff").select("email").eq("email", email).maybeSingle(),
    supabase.from("residents").select("id").eq("email", email).maybeSingle(),
  ]);
  if (existing) return { ok: false, error: "המייל כבר רשום כאיש צוות" };
  if (resident) return { ok: false, error: "המייל רשום כמייל של דייר — יש להשתמש במייל אחר" };

  const { error } = await supabase.from("staff").insert({ email, role: input.role, company_id: input.companyId });
  if (error) return { ok: false, error: "הוספת איש הצוות נכשלה" };
  // A login that was removed earlier and added back gets its access now, not only at the next login.
  await syncStaffProfile(email, input);

  refreshAll();
  return { ok: true };
}

/** Admin changes a staff member's role or company. */
export async function updateStaff(email: string, rawInput: StaffInput): Promise<ActionResult> {
  const input = cleanStaffInput(rawInput);
  if (!input) return { ok: false, error: "פרטי איש הצוות אינם תקינים" };
  if (dataSource === "mock") return { ok: true };
  const account = await requireAdmin();
  if (!account) return { ok: false, error: "רק אדמין יכול לנהל הרשאות" };

  const supabase = await supabaseUser();
  if (input.role !== "admin") {
    if (email === account.email.toLowerCase()) return { ok: false, error: "אי אפשר להוריד את ההרשאה של עצמך" };
    if (await isLastAdmin(supabase, email)) return { ok: false, error: "חייב להישאר לפחות אדמין אחד" };
  }

  const { data, error } = await supabase.from("staff").update({ role: input.role, company_id: input.companyId }).eq("email", email).select("email");
  if (error || !data?.length) return { ok: false, error: "עדכון איש הצוות נכשל" };
  await syncStaffProfile(email, input);

  refreshAll();
  return { ok: true };
}

/** Admin removes a staff login. Access ends on the user's next request. */
export async function removeStaff(email: string): Promise<ActionResult> {
  if (dataSource === "mock") return { ok: true };
  const account = await requireAdmin();
  if (!account) return { ok: false, error: "רק אדמין יכול לנהל הרשאות" };
  if (email === account.email.toLowerCase()) return { ok: false, error: "אי אפשר להסיר את עצמך" };

  const supabase = await supabaseUser();
  if (await isLastAdmin(supabase, email)) return { ok: false, error: "חייב להישאר לפחות אדמין אחד" };
  const { data, error } = await supabase.from("staff").delete().eq("email", email).select("email");
  if (error || !data?.length) return { ok: false, error: "הסרת איש הצוות נכשלה" };
  await syncStaffProfile(email, null);

  refreshAll();
  return { ok: true };
}

// ---------- Admin: companies ----------

/** Admin creates a company (name + contact email). Its logo is set later from the company's settings screen. */
export async function createCompany(input: { name: string; contactEmail: string }): Promise<ActionResult> {
  const name = input.name.trim();
  const contactEmail = input.contactEmail.trim().toLowerCase();
  if (name.length < 2 || name.length > 80 || (contactEmail && !EMAIL_PATTERN.test(contactEmail))) {
    return { ok: false, error: "פרטי החברה אינם תקינים" };
  }
  if (dataSource === "mock") return { ok: true };
  if (!(await requireAdmin())) return { ok: false, error: "רק אדמין יכול ליצור חברה" };

  const { error } = await (await supabaseUser()).from("companies").insert({ name, contact_email: contactEmail || null });
  if (error) return { ok: false, error: "יצירת החברה נכשלה" };
  refreshAll();
  return { ok: true };
}

/**
 * Admin disables (or enables again) a company instead of deleting it. While disabled, its developers have no role
 * (app_role() in the database), so they are sent to /login and can't get a login code. Residents keep access.
 */
export async function setCompanyActive(companyId: string, active: boolean): Promise<ActionResult> {
  if (dataSource === "mock") return { ok: true };
  if (!(await requireAdmin())) return { ok: false, error: "רק אדמין יכול להשבית חברה" };

  const { data, error } = await (await supabaseUser()).from("companies").update({ active }).eq("id", companyId).select("id");
  if (error || !data?.length) return { ok: false, error: "עדכון החברה נכשל" };
  refreshAll();
  return { ok: true };
}

/** Admin enters a company: the developer screens then show only its projects, starting from its first one. */
export async function enterCompany(companyId: string): Promise<ActionResult> {
  if (dataSource === "mock") return { ok: true };
  if (!(await requireAdmin())) return { ok: false, error: "רק אדמין יכול להיכנס לחברה" };
  const { data } = await (await supabaseUser()).from("companies").select("id").eq("id", companyId).maybeSingle();
  if (!data) return { ok: false, error: "החברה לא נמצאה" };

  const store = await cookies();
  store.set(ADMIN_COMPANY_COOKIE, companyId, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 30 });
  store.delete(ACTIVE_PROJECT_COOKIE);
  refreshAll();
  return { ok: true };
}

/** Admin leaves the entered company and is back to seeing every company's projects. */
export async function exitCompany(): Promise<ActionResult> {
  const store = await cookies();
  store.delete(ADMIN_COMPANY_COOKIE);
  store.delete(ACTIVE_PROJECT_COOKIE);
  refreshAll();
  return { ok: true };
}

// ---------- Completed projects ("before/after" showcase) ----------

export type ShowcaseInput = {
  name: string;
  category: CompletedProject["category"];
  duration: string;
  units: number;
  /** Storage paths of images the browser just uploaded (lib/storage/upload.ts); omitted = keep the current image. */
  beforePath?: string;
  afterPath?: string;
  /** Standard apartment type shown as the project's representative apartment; null = none. */
  typeId: string | null;
};

const SHOWCASE_CATEGORIES: CompletedProject["category"][] = ["מגורים", "מסחרי"];
const PUBLIC_IMAGES = "/storage/v1/object/public/images/";

/** The Storage path of an image URL the company uploaded, or null for anything else (e.g. the seed's /mock files). */
function companyImagePath(url: string | null | undefined, companyId: string) {
  const path = url?.split(PUBLIC_IMAGES)[1];
  return path && decodeURIComponent(path).startsWith(`${companyId}/company/`) ? decodeURIComponent(path) : null;
}

/** Developer adds (id = null) or edits a completed project of their company. New ones need both images. */
export async function saveCompletedProject(companyId: string, id: string | null, input: ShowcaseInput): Promise<ActionResult> {
  const name = input.name.trim();
  const duration = input.duration.trim();
  const valid =
    name.length >= 2 &&
    name.length <= 80 &&
    duration.length >= 1 &&
    duration.length <= 40 &&
    SHOWCASE_CATEGORIES.includes(input.category) &&
    Number.isInteger(input.units) &&
    input.units >= 1 &&
    input.units <= 10000;
  if (!valid) return { ok: false, error: "פרטי הפרויקט אינם תקינים" };
  if (!id && (!input.beforePath || !input.afterPath)) return { ok: false, error: "יש להעלות תמונת לפני ותמונת אחרי" };
  if ([input.beforePath, input.afterPath].some((path) => path && !path.startsWith(`${companyId}/company/`))) {
    return { ok: false, error: "התמונה לא שייכת לחברה" };
  }
  if (dataSource === "mock") return { ok: true };

  const supabase = await supabaseUser();
  const images = supabase.storage.from("images");
  let representative: { apartment: ApartmentModel; typeId: string } | null = null;
  if (input.typeId) {
    const { data: type } = await supabase.from("apartment_types").select("id, rooms, openings, default_style").eq("id", input.typeId).maybeSingle();
    if (!type) return { ok: false, error: "סוג הדירה לא נמצא" };
    // The layout is copied, like a resident's apartment: later changes to the type library don't alter it.
    representative = {
      typeId: type.id,
      apartment: { rooms: type.rooms, openings: type.openings, style: type.default_style, model3dUrl: null, renderFallbackUrl: DEFAULT_RENDER },
    };
  }

  const fields = {
    name,
    category: input.category,
    duration,
    units: input.units,
    representative_apartment: representative?.apartment ?? null,
    representative_type_id: representative?.typeId ?? null,
    ...(input.beforePath ? { before_image_url: images.getPublicUrl(input.beforePath).data.publicUrl } : {}),
    ...(input.afterPath ? { after_image_url: images.getPublicUrl(input.afterPath).data.publicUrl } : {}),
  };

  if (!id) {
    const { count } = await supabase.from("completed_projects").select("id", { count: "exact", head: true }).eq("company_id", companyId);
    // Text id = the URL slug (/completed-projects/<id>).
    const { error } = await supabase.from("completed_projects").insert({ id: `cp-${randomUUID().slice(0, 8)}`, company_id: companyId, sort_order: count ?? 0, ...fields });
    if (error) return { ok: false, error: "שמירת הפרויקט נכשלה" };
  } else {
    const { data: current } = await supabase.from("completed_projects").select("before_image_url, after_image_url").eq("id", id).maybeSingle();
    const { data, error } = await supabase.from("completed_projects").update(fields).eq("id", id).eq("company_id", companyId).select("id");
    // No row back = RLS hid it (not this user's company).
    if (error || !data?.length) return { ok: false, error: "שמירת הפרויקט נכשלה" };
    // Replaced images that were uploaded to Storage are no longer used anywhere.
    const replaced = [input.beforePath && current?.before_image_url, input.afterPath && current?.after_image_url]
      .map((url) => (url ? companyImagePath(url, companyId) : null))
      .filter((path): path is string => Boolean(path));
    if (replaced.length) await images.remove(replaced);
  }

  refreshAll();
  return { ok: true };
}

/** Developer deletes a completed project, and the images uploaded for it. */
export async function deleteCompletedProject(companyId: string, id: string): Promise<ActionResult> {
  if (dataSource === "mock") return { ok: true };

  const supabase = await supabaseUser();
  const { data, error } = await supabase
    .from("completed_projects")
    .delete()
    .eq("id", id)
    .eq("company_id", companyId)
    .select("before_image_url, after_image_url");
  if (error || !data?.length) return { ok: false, error: "מחיקת הפרויקט נכשלה" };

  const paths = [data[0].before_image_url, data[0].after_image_url]
    .map((url) => companyImagePath(url, companyId))
    .filter((path): path is string => Boolean(path));
  if (paths.length) await supabase.storage.from("images").remove(paths);

  refreshAll();
  return { ok: true };
}

// ---------- Personal login links (lib/auth/loginLinks.ts) ----------

export type LoginLinkResult = ActionResult<{
  url: string;
  expiresAt: string;
  name: string;
  phone: string | null;
  email: string;
  /** What the link opens, for the email subject: the resident's project, or "Renewal" for staff. */
  place: string;
  /** Signs the prefilled message. */
  companyName: string;
}>;

/** Developer creates a login link for a resident (sent by WhatsApp/SMS). RLS decides whose residents they may read. */
export async function createResidentLoginLink(residentId: string): Promise<LoginLinkResult> {
  if (dataSource === "mock") return { ok: false, error: "קישורי כניסה זמינים רק במצב Supabase" };
  const account = await requireAccount();
  const { data: resident } = await (await supabaseUser())
    .from("residents")
    .select("name, phone, email, archived_at, buildings(project_id, projects(name, companies(name)))")
    .eq("id", residentId)
    .maybeSingle();
  if (!resident || resident.archived_at) return { ok: false, error: "הדייר לא נמצא" };
  if (!resident.email) return { ok: false, error: "לדייר אין מייל — הוסיפו מייל בעריכת הדייר (המייל הוא שם המשתמש שלו)" };
  const project = (resident.buildings as unknown as { projects: { name: string; companies: { name: string } | null } }).projects;

  const link = await createLoginLink(resident.email, account.userId);
  if (!link) return { ok: false, error: "יצירת הקישור נכשלה" };
  await supabaseAdmin()
    .from("events")
    .insert({
      project_id: (resident.buildings as unknown as { project_id: string }).project_id,
      type: "invite",
      description: `נוצר קישור כניסה אישי ל${resident.name}`,
      metadata: { resident_id: residentId, login_link: true },
    });
  return {
    ok: true,
    url: await portalUrl(`/auth/invite?token=${link.token}`),
    expiresAt: link.expiresAt,
    name: resident.name,
    phone: resident.phone,
    email: resident.email,
    place: `פורטל הדיירים — ${project.name}`,
    companyName: project.companies?.name ?? "",
  };
}

/** Admin creates a login link for a staff member. */
export async function createStaffLoginLink(email: string): Promise<LoginLinkResult> {
  if (dataSource === "mock") return { ok: false, error: "קישורי כניסה זמינים רק במצב Supabase" };
  const account = await requireAdmin();
  if (!account) return { ok: false, error: "רק אדמין יכול ליצור קישור לאיש צוות" };
  const { data: member } = await (await supabaseUser()).from("staff").select("email, role, companies(name)").eq("email", email).maybeSingle();
  if (!member) return { ok: false, error: "איש הצוות לא נמצא" };

  const link = await createLoginLink(member.email, account.userId);
  if (!link) return { ok: false, error: "יצירת הקישור נכשלה" };
  const companyName = (member.companies as unknown as { name: string } | null)?.name ?? "";
  return {
    ok: true,
    url: await portalUrl(`/auth/invite?token=${link.token}`),
    expiresAt: link.expiresAt,
    name: member.email,
    phone: null,
    email: member.email,
    place: member.role === "admin" ? "מערכת Renewal — ניהול" : `מערכת הניהול של ${companyName || "Renewal"}`,
    companyName,
  };
}
