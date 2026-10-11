import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { ACTIVE_PROJECT_COOKIE, ADMIN_COMPANY_COOKIE } from "@/lib/data/activeProject";
import { toNotificationSettings } from "@/lib/data/companySettings";
import { dataSource } from "@/lib/data/source";
import type { AdminAnalytics, ApartmentFuture, BuildingStats, CompanyOption, CompanySettings, CompanyStats, DeveloperStats, ProjectEvent, ProjectSummary, ProjectUpdate, SigningProgressPoint, StaffMember, StaffRole } from "@/lib/data/types";
import {
  mockApartmentFuture,
  mockApartmentTypes,
  mockBuildings,
  mockCompanies,
  mockCompany,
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
import { isApartmentStyle } from "@/lib/apartment/styles";
import { APARTMENT_TYPE_COLUMNS, toApartmentType, type ApartmentType } from "@/lib/apartment/types";
import { canPickRole } from "@/lib/auth/multiRole";
import { authUsersByEmail, getAccount, requireAccount } from "@/lib/auth/session";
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

const PROJECT_COLUMNS = "id, name, description, signature_target, status, progress_stage, timeline, total_residents, signed_count, signature_percentage";

type ProjectRow = {
  id: string;
  name: string;
  description: string;
  signature_target: number;
  status: string;
  progress_stage: string;
  timeline: unknown;
  total_residents: number;
  signed_count: number;
  signature_percentage: number | string;
};

function toProjectSummary(row: ProjectRow): ProjectSummary {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    signatureTarget: row.signature_target,
    status: row.status,
    progressStage: row.progress_stage,
    timeline: row.timeline as TimelineStep[],
    totalResidents: row.total_residents,
    signedCount: row.signed_count,
    signaturePercentage: Math.round(Number(row.signature_percentage)),
  };
}

const mockProjectSummary = (): ProjectSummary => ({ ...mockProject, timeline: mockProject.timeline as TimelineStep[] });

export async function getProject(projectId?: string): Promise<ProjectSummary> {
  if (dataSource === "mock") return mockProjectSummary();

  const query = (await supabaseUser()).from("projects").select(PROJECT_COLUMNS);
  const { data, error } = await (projectId ? query.eq("id", projectId) : query.order("created_at").limit(1)).single();
  if (error || !data) fail("project", error);
  return toProjectSummary(data as ProjectRow);
}

/**
 * The company an admin entered from the admin dashboard (cookie), or null — always null for other roles.
 * The developer screens then work only on that company.
 */
export const getViewedCompany = cache(async (): Promise<CompanyOption | null> => {
  if (dataSource === "mock") return null;
  const companyId = (await cookies()).get(ADMIN_COMPANY_COOKIE)?.value;
  if (!companyId || (await getAccount())?.role !== "admin") return null;
  const { data } = await (await supabaseUser()).from("companies").select("id, name").eq("id", companyId).maybeSingle();
  return data;
});

/**
 * Every project the logged-in user may see (RLS: a developer's company projects; an admin's are all, or only the
 * entered company's), oldest first.
 */
export const getProjects = cache(async (): Promise<ProjectSummary[]> => {
  if (dataSource === "mock") return [mockProjectSummary()];

  const supabase = await supabaseUser();
  const viewed = await getViewedCompany();
  const query = supabase.from("projects").select(PROJECT_COLUMNS);
  const { data, error } = await (viewed ? query.eq("company_id", viewed.id) : query).order("created_at").order("name");
  if (error || !data) fail("projects", error);
  return (data as ProjectRow[]).map(toProjectSummary);
});

/**
 * The project the developer screens work on: the one picked in the sidebar (cookie), or the first project when the
 * cookie is missing or points at a project this user can no longer see. Null when there are no projects at all.
 */
export const findActiveProject = cache(async (): Promise<ProjectSummary | null> => {
  const projects = await getProjects();
  const activeId = (await cookies()).get(ACTIVE_PROJECT_COOKIE)?.value;
  return projects.find((item) => item.id === activeId) ?? projects[0] ?? null;
});

/** The active project, for screens that need one. With no projects yet, sends the user to create the first one. */
export async function getActiveProject(): Promise<ProjectSummary> {
  const project = await findActiveProject();
  if (!project) redirect("/developer/projects");
  return project;
}

export async function getApartmentFuture(residentId: string): Promise<ApartmentFuture> {
  const apartment = await findApartmentFuture(residentId);
  if (!apartment) fail("future apartment", null);
  return apartment;
}

/** The resident's future apartment, or null while the developer hasn't set it up yet. */
export async function findApartmentFuture(residentId: string): Promise<ApartmentFuture | null> {
  if (dataSource === "mock") return mockApartmentFuture;

  const supabase = await supabaseUser();
  const { data, error } = await supabase.from("apartments_future").select("*").eq("resident_id", residentId).maybeSingle();
  if (error) fail("future apartment", error);
  if (!data) return null;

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
    style: isApartmentStyle(data.style) ? data.style : undefined,
  };
}

export async function getDocuments(projectId: string): Promise<DocumentItem[]> {
  if (dataSource === "mock") return mockDocuments;

  const supabase = await supabaseUser();
  const { data, error } = await supabase
    .from("documents")
    .select("id, title, type, description, requires_signature, content")
    .eq("project_id", projectId)
    .order("sort_order");
  if (error || !data) fail("documents", error);

  return data.map((row) => ({
    id: row.id,
    title: row.title,
    type: row.type,
    description: row.description,
    requiresSignature: row.requires_signature,
    content: row.content as DocumentItem["content"],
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
  representative_type_id: string | null;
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
    representativeTypeId: row.representative_type_id,
  };
}

/**
 * Completed projects ("before/after" showcase). RLS: a resident or developer sees their own company's; an admin sees
 * all, so the developer screen passes the company it manages.
 */
export async function getCompletedProjects(companyId?: string): Promise<CompletedProject[]> {
  if (dataSource === "mock") return mockCompletedProjects;

  const supabase = await supabaseUser();
  const query = supabase.from("completed_projects").select("*");
  const { data, error } = await (companyId ? query.eq("company_id", companyId) : query).order("sort_order").order("name");
  if (error || !data) fail("completed projects", error);
  return (data as CompletedProjectRow[]).map(toCompletedProject);
}

// ---------- Developer side ----------

/** The standard apartment types (shared library), for picking a layout. */
export async function getApartmentTypes(): Promise<ApartmentType[]> {
  if (dataSource === "mock") return mockApartmentTypes;

  const { data, error } = await (await supabaseUser()).from("apartment_types").select(APARTMENT_TYPE_COLUMNS).order("sort_order");
  if (error || !data) fail("apartment types", error);
  return data.map(toApartmentType);
}

/** Companies the user can see (RLS: an admin sees all) — the company picker when an admin creates a project. */
export async function getCompanies(): Promise<CompanyOption[]> {
  if (dataSource === "mock") return [];

  const supabase = await supabaseUser();
  const { data, error } = await supabase.from("companies").select("id, name").order("created_at");
  if (error || !data) fail("companies", error);
  return data;
}

/**
 * The company of the logged-in user, for the portal brand and the settings screen: a developer's or resident's own
 * company; for an admin, the company they entered, or else the company of the active project. Null when logged out or there is none.
 */
export const getCompanySettings = cache(async (): Promise<CompanySettings | null> => {
  if (dataSource === "mock") {
    return { ...mockCompany, contactEmail: "info@dekel.example", notifications: toNotificationSettings(null) };
  }

  const account = await getAccount();
  if (!account) return null;
  const supabase = await supabaseUser();
  let companyId: string | null = null;
  if (account.role === "admin") {
    const [viewed, active] = await Promise.all([getViewedCompany(), findActiveProject()]);
    if (viewed) companyId = viewed.id;
    else if (active) {
      const { data } = await supabase.from("projects").select("company_id").eq("id", active.id).maybeSingle();
      companyId = data?.company_id ?? null;
    }
  } else {
    const { data } = await supabase.from("profiles").select("company_id").eq("id", account.userId).maybeSingle();
    companyId = data?.company_id ?? null;
  }
  if (!companyId) return null;

  const { data, error } = await supabase
    .from("companies")
    .select("id, name, logo_url, contact_email, notification_settings")
    .eq("id", companyId)
    .maybeSingle();
  if (error) fail("company", error);
  if (!data) return null;
  return {
    id: data.id,
    name: data.name,
    logoUrl: data.logo_url,
    contactEmail: data.contact_email ?? "",
    notifications: toNotificationSettings(data.notification_settings),
  };
});

/** Admin dashboard: every company with its counts (archived residents left out). */
export async function getCompanyStats(): Promise<CompanyStats[]> {
  if (dataSource === "mock") {
    return mockCompanies.map((company, index) => ({
      id: `mock-company-${index + 1}`,
      name: company.name,
      contactEmail: "",
      active: true,
      projects: company.projects,
      residents: company.residents,
      signed: Math.round((company.residents * company.signatureRate) / 100),
      staff: 1,
    }));
  }

  const { data, error } = await (await supabaseUser()).rpc("admin_company_stats");
  if (error || !data) fail("company stats", error);
  return (data as { id: string; name: string; contact_email: string | null; active: boolean; projects: number; residents: number; signed: number; staff: number }[]).map((row) => ({
    id: row.id,
    name: row.name,
    contactEmail: row.contact_email ?? "",
    active: row.active,
    projects: Number(row.projects),
    residents: Number(row.residents),
    signed: Number(row.signed),
    staff: Number(row.staff),
  }));
}

/**
 * The resident's "updates from the project" card: the developer's updates meant for them (everyone, their building,
 * or "not signed yet" while they haven't signed) and stage changes, newest first. RLS only lets residents read these
 * two event types of their own project.
 */
export async function getProjectUpdates(resident: Resident, limit = 5): Promise<ProjectUpdate[]> {
  if (dataSource === "mock") return [];

  const supabase = await supabaseUser();
  const [{ data: self }, { data, error }] = await Promise.all([
    supabase.from("residents").select("building_id").eq("id", resident.id).single(),
    supabase
      .from("events")
      .select("id, type, description, metadata, created_at")
      .eq("project_id", resident.projectId)
      .in("type", ["announcement", "stage_change"])
      .order("created_at", { ascending: false })
      .limit(30),
  ]);
  if (error || !data) fail("project updates", error);

  return data
    .filter((row) => {
      if (row.type !== "announcement") return true;
      const audience = (row.metadata as { audience?: string }).audience ?? "all";
      return audience === "all" || (audience === "pending" ? !resident.signed : audience === self?.building_id);
    })
    .slice(0, limit)
    .map((row) => {
      const metadata = row.metadata as { subject?: string; message?: string };
      return row.type === "announcement"
        ? { id: row.id, kind: "announcement" as const, title: metadata.subject ?? row.description, body: metadata.message ?? "", createdAt: row.created_at }
        : { id: row.id, kind: "stage" as const, title: row.description, body: "", createdAt: row.created_at };
    });
}

/** Admin analytics screen, from the database in one call. */
export async function getAdminAnalytics(): Promise<AdminAnalytics> {
  if (dataSource === "mock") {
    return {
      signaturesByMonth: ["2026-05", "2026-06", "2026-07", "2026-08", "2026-09", "2026-10"].map((month, index) => ({ month, count: [4, 6, 3, 8, 25, 3][index] })),
      projectsByStatus: { signing: 1 },
      residents: mockDeveloperStats.totalResidents,
      activeResidents: 12,
    };
  }

  const { data, error } = await (await supabaseUser()).rpc("admin_analytics");
  if (error || !data) fail("analytics", error);
  const row = data as { signatures_by_month: { month: string; count: number }[]; projects_by_status: Record<string, number>; residents: number; active_residents: number };
  return {
    signaturesByMonth: row.signatures_by_month.map((item) => ({ month: item.month, count: Number(item.count) })),
    projectsByStatus: row.projects_by_status,
    residents: Number(row.residents),
    activeResidents: Number(row.active_residents),
  };
}

/** A project's cumulative signing at the end of each of the last 6 months (RLS: only projects the user may see). */
export async function getSigningProgress(projectId: string): Promise<SigningProgressPoint[]> {
  if (dataSource === "mock") {
    return ["2026-05", "2026-06", "2026-07", "2026-08", "2026-09", "2026-10"].map((month, index) => ({ month, signed: [0, 0, 0, 8, 33, 36][index], total: 50 }));
  }

  const { data, error } = await (await supabaseUser()).rpc("project_signing_progress", { target_project: projectId });
  if (error || !data) fail("signing progress", error);
  return (data as { month: string; signed: number; total: number }[]).map((row) => ({ month: row.month, signed: Number(row.signed), total: Number(row.total) }));
}

/** Admin staff screen: every developer/admin email (RLS: admins only), with company and last login. */
export async function getStaff(): Promise<StaffMember[]> {
  if (dataSource === "mock") return [];

  const account = await requireAccount();
  if (account.role !== "admin") return [];
  const supabase = await supabaseUser();
  const [{ data, error }, users] = await Promise.all([
    supabase.from("staff").select("email, role, company_id, companies(name)").order("role").order("email"),
    authUsersByEmail(),
  ]);
  if (error || !data) fail("staff", error);
  return data.map((row) => ({
    email: row.email,
    role: row.role as StaffRole,
    companyId: row.company_id,
    companyName: (row.companies as unknown as { name: string } | null)?.name ?? null,
    lastSignInAt: users.get(row.email)?.lastSignInAt ?? null,
    demo: canPickRole(row.email),
  }));
}

export async function getBuildingStats(projectId: string): Promise<BuildingStats[]> {
  if (dataSource === "mock") return mockBuildings;

  const supabase = await supabaseUser();
  const { data, error } = await supabase
    .from("buildings")
    .select("id, address, floors, status, residents(signed, archived_at)")
    .eq("project_id", projectId)
    .order("created_at")
    .order("id");
  if (error || !data) fail("buildings", error);

  return data.map((row) => {
    // Archived residents don't count (same as the project totals).
    const residents = (row.residents as { signed: boolean; archived_at: string | null }[]).filter((resident) => !resident.archived_at);
    return {
      id: row.id,
      address: row.address,
      floors: row.floors,
      status: row.status,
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
    .select("id, name, phone, email, apartment_number, signed, archived_at, created_at, buildings!inner(address, project_id), apartments_future(id)")
    .eq("buildings.project_id", projectId);
  if (error || !data) fail("residents", error);

  const address = (row: (typeof data)[number]) => (row.buildings as unknown as { address: string }).address;
  return data
    // Newest first (a resident added in the demo appears on top), then by building and apartment number.
    .sort(
      (a, b) =>
        String(b.created_at).localeCompare(String(a.created_at)) ||
        address(a).localeCompare(address(b), "he") ||
        Number(a.apartment_number) - Number(b.apartment_number),
    )
    .map((row) => ({
      id: row.id,
      name: row.name,
      phone: row.phone,
      email: row.email ?? undefined,
      archived: Boolean(row.archived_at),
      // One-to-one (unique resident_id): PostgREST returns the row or null.
      hasApartment: Boolean(row.apartments_future),
      building: address(row),
      apt: row.apartment_number,
      signed: row.signed,
    }));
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
