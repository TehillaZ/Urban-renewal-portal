"use server";

import { createHash, randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { cookies, headers } from "next/headers";
import { requireAccount } from "@/lib/auth/session";
import { ACTIVE_PROJECT_COOKIE } from "@/lib/data/activeProject";
import { BUILDING_STATUSES, MAX_FLOORS, type BuildingStatus } from "@/lib/data/buildingStatus";
import { PROJECT_STAGES, SIGNATURE_TARGETS, STARTING_STAGES } from "@/lib/data/projectStages";
import { getCurrentResident, getProject } from "@/lib/data/queries";
import { dataSource } from "@/lib/data/source";
import type { ResidentRow } from "@/lib/mock/data";
import { supabaseAdmin, supabaseUser } from "@/lib/supabase/server";

type ActionResult<T = object> = ({ ok: true } & T) | { ok: false; error: string };

const PHONE_PATTERN = /^05\d-?\d{7}$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_SIGNATURE_BYTES = 500_000;

function refreshAll() {
  // Every screen reads the same few tables; refresh them all after a write.
  revalidatePath("/", "layout");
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
    .select("id")
    .eq("project_id", resident.projectId)
    .eq("type", "agreement")
    .limit(1)
    .maybeSingle();

  const requestHeaders = await headers();
  const signedAt = new Date().toISOString();
  const { error } = await supabase.from("signatures").insert({
    resident_id: resident.id,
    document_id: agreement?.id ?? null,
    signed_at: signedAt,
    signature_data: {
      image: signatureDataUrl,
      sha256: createHash("sha256").update(signatureDataUrl).digest("hex"),
    },
    ip_address: requestHeaders.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
    user_agent: requestHeaders.get("user-agent"),
  });
  if (error) {
    return { ok: false, error: "שמירת החתימה נכשלה. נסו שוב." };
  }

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
  await supabase.from("events").insert({
    project_id: resident.projectId,
    type: "signature_reset",
    description: `איפוס חתימת דמו של ${resident.name}`,
  });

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

/** Developer adds a resident to a project (the insert trigger logs an "invite" event). The email is the resident's login. */
export async function addResident(input: ResidentRow, projectId: string): Promise<ActionResult<{ resident: ResidentRow }>> {
  const resident: ResidentRow = {
    name: input.name.trim(),
    phone: input.phone.trim(),
    email: input.email?.trim().toLowerCase() || undefined,
    building: input.building,
    apt: input.apt.trim(),
    signed: false,
  };
  if (
    resident.name.length < 2 ||
    !PHONE_PATTERN.test(resident.phone) ||
    !/^\d{1,4}$/.test(resident.apt) ||
    (resident.email && !EMAIL_PATTERN.test(resident.email))
  ) {
    return { ok: false, error: "פרטי הדייר אינם תקינים" };
  }
  if (dataSource === "mock") return { ok: true, resident };

  const supabase = await supabaseUser();
  const { data: building } = await supabase
    .from("buildings")
    .select("id")
    .eq("project_id", projectId)
    .eq("address", resident.building)
    .single();
  if (!building) return { ok: false, error: "הבניין לא נמצא" };

  const { error } = await supabase.from("residents").insert({
    building_id: building.id,
    name: resident.name,
    phone: resident.phone,
    apartment_number: resident.apt,
    email: resident.email ?? null,
  });
  if (error) {
    return { ok: false, error: error.code === "23505" ? "הטלפון, המייל או הדירה כבר קיימים" : "שמירת הדייר נכשלה" };
  }

  refreshAll();
  return { ok: true, resident };
}

/** Developer marks a resident signed/pending manually (e.g. a paper signature). */
export async function setResidentSigned(phone: string, signed: boolean): Promise<ActionResult> {
  if (dataSource === "mock") return { ok: true };

  const supabase = await supabaseUser();
  const { error } = await supabase
    .from("residents")
    .update({ signed, signed_at: signed ? new Date().toISOString() : null })
    .eq("phone", phone);
  if (error) return { ok: false, error: "העדכון נכשל" };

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

  refreshAll();
  return { ok: true, stage: next.stage };
}
