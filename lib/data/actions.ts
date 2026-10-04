"use server";

import { createHash } from "node:crypto";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { DEMO_RESIDENT_PHONE, getCurrentResident, getProject } from "@/lib/data/queries";
import { dataSource } from "@/lib/data/source";
import type { ResidentRow } from "@/lib/mock/data";
import { supabaseServer } from "@/lib/supabase/server";

type ActionResult<T = object> = ({ ok: true } & T) | { ok: false; error: string };

const PHONE_PATTERN = /^05\d-?\d{7}$/;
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

  const supabase = supabaseServer();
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

/** Demo helper: undo the demo resident's signature so it can be signed again live. Dev toolbar only. */
export async function resetDemoSignature(): Promise<ActionResult> {
  if (dataSource === "mock") return { ok: true };
  if (process.env.NODE_ENV === "production" && process.env.ALLOW_DEMO_RESET !== "true") {
    return { ok: false, error: "Reset is disabled in production" };
  }

  const supabase = supabaseServer();
  const resident = await getCurrentResident();
  await supabase.from("signatures").delete().eq("resident_id", resident.id);
  await supabase.from("residents").update({ signed: false, signed_at: null }).eq("phone", DEMO_RESIDENT_PHONE);
  await supabase.from("events").insert({
    project_id: resident.projectId,
    type: "signature_reset",
    description: `איפוס חתימת דמו של ${resident.name}`,
  });

  refreshAll();
  return { ok: true };
}

/** Developer adds a resident (the insert trigger logs an "invite" event). */
export async function addResident(input: ResidentRow): Promise<ActionResult<{ resident: ResidentRow }>> {
  const resident: ResidentRow = {
    name: input.name.trim(),
    phone: input.phone.trim(),
    building: input.building,
    apt: input.apt.trim(),
    signed: false,
  };
  if (resident.name.length < 2 || !PHONE_PATTERN.test(resident.phone) || !/^\d{1,4}$/.test(resident.apt)) {
    return { ok: false, error: "פרטי הדייר אינם תקינים" };
  }
  if (dataSource === "mock") return { ok: true, resident };

  const project = await getProject();
  const supabase = supabaseServer();
  const { data: building } = await supabase
    .from("buildings")
    .select("id")
    .eq("project_id", project.id)
    .eq("address", resident.building)
    .single();
  if (!building) return { ok: false, error: "הבניין לא נמצא" };

  const { error } = await supabase.from("residents").insert({
    building_id: building.id,
    name: resident.name,
    phone: resident.phone,
    apartment_number: resident.apt,
  });
  if (error) {
    return { ok: false, error: error.code === "23505" ? "מספר הטלפון או הדירה כבר קיימים" : "שמירת הדייר נכשלה" };
  }

  refreshAll();
  return { ok: true, resident };
}

/** Developer marks a resident signed/pending manually (e.g. a paper signature). */
export async function setResidentSigned(phone: string, signed: boolean): Promise<ActionResult> {
  if (dataSource === "mock") return { ok: true };

  const { error } = await supabaseServer()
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
  const { error } = await supabaseServer().from("projects").update({ progress_stage: next.stage, timeline }).eq("id", projectId);
  if (error) return { ok: false, error: "עדכון השלב נכשל" };

  refreshAll();
  return { ok: true, stage: next.stage };
}
