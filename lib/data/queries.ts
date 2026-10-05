import "server-only";
import { dataSource } from "@/lib/data/source";
import type { ApartmentFuture, BuildingStats, DeveloperStats, ProjectEvent, ProjectSummary } from "@/lib/data/types";
import {
  mockApartmentFuture,
  mockBuildings,
  mockCompletedProjects,
  mockDeveloperStats,
  mockDocuments,
  mockProject,
  mockResident,
  mockResidentsTable,
  type ApartmentModel,
  type CompletedProject,
  type DocumentItem,
  type Resident,
  type ResidentRow,
  type TimelineStep,
} from "@/lib/mock/data";
import { requireAccount } from "@/lib/auth/session";
import { supabaseUser } from "@/lib/supabase/server";

function fail(what: string, error: { message: string } | null): never {
  throw new Error(`Supabase: failed to load ${what}${error ? ` — ${error.message}` : ""}`);
}

// ---------- Resident side ----------

export async function getCurrentResident(): Promise<Resident> {
  if (dataSource === "mock") return mockResident;

  const { userId } = await requireAccount();
  const supabase = await supabaseUser();
  const { data, error } = await supabase
    .from("residents")
    .select("id, name, phone, apartment_number, signed, signed_at, buildings(address, project_id)")
    .eq("user_id", userId)
    .single();
  if (error || !data) fail("resident", error);

  const building = data.buildings as unknown as { address: string; project_id: string };
  return {
    id: data.id,
    name: data.name,
    phone: data.phone,
    building: building.address,
    apartmentNumber: data.apartment_number,
    signed: data.signed,
    signedAt: data.signed_at,
    projectId: building.project_id,
  };
}

export async function getProject(projectId?: string): Promise<ProjectSummary> {
  if (dataSource === "mock") return { ...mockProject, timeline: mockProject.timeline as TimelineStep[] };

  const query = (await supabaseUser()).from("projects").select("id, name, status, progress_stage, timeline, total_residents, signed_count, signature_percentage");
  const { data, error } = await (projectId ? query.eq("id", projectId) : query.order("created_at").limit(1)).single();
  if (error || !data) fail("project", error);

  return {
    id: data.id,
    name: data.name,
    status: data.status,
    progressStage: data.progress_stage,
    timeline: data.timeline as TimelineStep[],
    totalResidents: data.total_residents,
    signedCount: data.signed_count,
    signaturePercentage: Math.round(Number(data.signature_percentage)),
  };
}

export async function getApartmentFuture(residentId: string): Promise<ApartmentFuture> {
  if (dataSource === "mock") return mockApartmentFuture;

  const supabase = await supabaseUser();
  const { data, error } = await supabase.from("apartments_future").select("*").eq("resident_id", residentId).single();
  if (error || !data) fail("future apartment", error);

  return {
    sizeBefore: Number(data.size_before),
    sizeAfter: Number(data.size_after),
    roomsBefore: data.rooms_before,
    roomsAfter: data.rooms_after,
    balcony: data.balcony,
    balconySize: Number(data.balcony_size ?? 0),
    parking: data.parking,
    mamad: data.mamad,
    model3dUrl: data.model_3d_url,
    renderFallbackUrl: data.render_fallback_url,
    rooms: data.rooms,
    openings: data.openings,
  };
}

export async function getDocuments(projectId: string): Promise<DocumentItem[]> {
  if (dataSource === "mock") return mockDocuments;

  const supabase = await supabaseUser();
  const { data, error } = await supabase
    .from("documents")
    .select("id, title, type, description, requires_signature")
    .eq("project_id", projectId)
    .order("sort_order");
  if (error || !data) fail("documents", error);

  return data.map((row) => ({
    id: row.id,
    title: row.title,
    type: row.type,
    description: row.description,
    requiresSignature: row.requires_signature,
  }));
}

// ---------- Completed projects ----------

type CompletedProjectRow = {
  id: string;
  name: string;
  category: CompletedProject["category"];
  duration: string;
  units: number;
  before_image_url: string;
  after_image_url: string;
  representative_apartment: ApartmentModel | null;
};

function toCompletedProject(row: CompletedProjectRow): CompletedProject {
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    duration: row.duration,
    units: row.units,
    beforeImageUrl: row.before_image_url,
    afterImageUrl: row.after_image_url,
    representativeApartment: row.representative_apartment ?? undefined,
  };
}

export async function getCompletedProjects(): Promise<CompletedProject[]> {
  if (dataSource === "mock") return mockCompletedProjects;

  const supabase = await supabaseUser();
  const { data, error } = await supabase.from("completed_projects").select("*").order("sort_order");
  if (error || !data) fail("completed projects", error);
  return (data as CompletedProjectRow[]).map(toCompletedProject);
}

// ---------- Developer side ----------

export async function getBuildingStats(projectId: string): Promise<BuildingStats[]> {
  if (dataSource === "mock") return mockBuildings;

  const supabase = await supabaseUser();
  const { data, error } = await supabase
    .from("buildings")
    .select("id, address, floors, residents(signed)")
    .eq("project_id", projectId)
    .order("created_at")
    .order("id");
  if (error || !data) fail("buildings", error);

  return data.map((row) => {
    const residents = row.residents as { signed: boolean }[];
    return {
      id: row.id,
      address: row.address,
      floors: row.floors,
      residents: residents.length,
      signed: residents.filter((resident) => resident.signed).length,
    };
  });
}

export async function getResidentsTable(projectId: string): Promise<ResidentRow[]> {
  if (dataSource === "mock") return mockResidentsTable;

  const supabase = await supabaseUser();
  const { data, error } = await supabase
    .from("residents")
    .select("name, phone, apartment_number, signed, created_at, buildings!inner(address, project_id)")
    .eq("buildings.project_id", projectId);
  if (error || !data) fail("residents", error);

  return data
    .map((row) => ({
      name: row.name,
      phone: row.phone,
      building: (row.buildings as unknown as { address: string }).address,
      apt: row.apartment_number,
      signed: row.signed,
      createdAt: row.created_at as string,
    }))
    // Newest first (a resident added in the demo appears on top), then by building and apartment number.
    .sort(
      (a, b) =>
        b.createdAt.localeCompare(a.createdAt) ||
        a.building.localeCompare(b.building, "he") ||
        Number(a.apt) - Number(b.apt),
    )
    .map((row) => ({ name: row.name, phone: row.phone, building: row.building, apt: row.apt, signed: row.signed }));
}

export async function getDeveloperStats(projectId: string): Promise<DeveloperStats> {
  if (dataSource === "mock") return mockDeveloperStats;

  const supabase = await supabaseUser();
  const [project, buildings, documents] = await Promise.all([
    getProject(projectId),
    supabase.from("buildings").select("id", { count: "exact", head: true }).eq("project_id", projectId),
    supabase.from("documents").select("id", { count: "exact", head: true }).eq("project_id", projectId),
  ]);
  return {
    totalResidents: project.totalResidents,
    signedCount: project.signedCount,
    signedPercentage: project.signaturePercentage,
    pendingSignatures: project.totalResidents - project.signedCount,
    buildingsCount: buildings.count ?? 0,
    documentsUploaded: documents.count ?? 0,
  };
}

/** Latest audit-log entries (signatures, new residents, stage changes). Empty in mock mode. */
export async function getRecentEvents(projectId: string, limit = 6): Promise<ProjectEvent[]> {
  if (dataSource === "mock") return [];

  const supabase = await supabaseUser();
  const { data, error } = await supabase
    .from("events")
    .select("id, type, description, created_at")
    .eq("project_id", projectId)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error || !data) fail("events", error);
  return data.map((row) => ({ id: row.id, type: row.type, description: row.description, createdAt: row.created_at }));
}
