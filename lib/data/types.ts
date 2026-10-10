import type { BuildingStatus } from "@/lib/data/buildingStatus";
import type { NotificationSettings } from "@/lib/data/companySettings";
import type { ApartmentModel, TimelineStep } from "@/lib/mock/data";

// Shapes shared by the mock data and the Supabase queries — the UI only depends on these.

export type ProjectSummary = {
  id: string;
  name: string;
  description: string;
  /** Signing % the developer aims for (project settings). */
  signatureTarget: number;
  status: string;
  progressStage: string;
  signaturePercentage: number;
  signedCount: number;
  totalResidents: number;
  timeline: TimelineStep[];
};

export type ApartmentFuture = ApartmentModel & {
  sizeBefore: number;
  sizeAfter: number;
  roomsBefore: number;
  roomsAfter: number;
  balcony: boolean;
  balconySize: number;
  parking: boolean;
  mamad: boolean;
};

export type BuildingStats = { id: string; address: string; floors: number; status: BuildingStatus; residents: number; signed: number };

export type DeveloperStats = {
  totalResidents: number;
  signedPercentage: number;
  signedCount: number;
  buildingsCount: number;
  pendingSignatures: number;
  documentsUploaded: number;
};

export type CompanyOption = { id: string; name: string };

/** What the portals show of the company: its name and logo (null = show the name as text). */
export type CompanyBrand = { name: string; logoUrl: string | null };

export type CompanySettings = CompanyBrand & { id: string; contactEmail: string; notifications: NotificationSettings };

export type ProjectEvent = { id: string; type: string; description: string; createdAt: string };

export type StaffRole = "developer" | "admin";

/** A developer/admin email allowed to log in (the staff table), for the admin's staff screen. */
export type StaffMember = {
  email: string;
  role: StaffRole;
  companyId: string | null;
  companyName: string | null;
  /** Last login (ISO), or null when the email never logged in. */
  lastSignInAt: string | null;
  /** A MULTI_ROLE_EMAILS demo email: its row is rewritten by the role picked at each login. */
  demo: boolean;
};

/** A company with its real counts, for the admin dashboard (admin_company_stats()). */
export type CompanyStats = {
  id: string;
  name: string;
  contactEmail: string;
  active: boolean;
  projects: number;
  residents: number;
  signed: number;
  staff: number;
};

/** Admin analytics screen (admin_analytics()). Months are "YYYY-MM", oldest first. */
export type AdminAnalytics = {
  signaturesByMonth: { month: string; count: number }[];
  projectsByStatus: Record<string, number>;
  residents: number;
  /** Residents who logged in during the last 30 days. */
  activeResidents: number;
};

/** A project's signing progress at the end of each recent month (project_signing_progress()). */
export type SigningProgressPoint = { month: string; signed: number; total: number };

/** Who a developer's update is for: everyone, residents who haven't signed, or one building (its id). */
export type AnnouncementAudience = "all" | "pending" | string;

/** An item in the resident's "updates from the project" card: a developer update or a stage change. */
export type ProjectUpdate = { id: string; kind: "announcement" | "stage"; title: string; body: string; createdAt: string };
