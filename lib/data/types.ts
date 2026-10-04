import type { ApartmentModel, TimelineStep } from "@/lib/mock/data";

// Shapes shared by the mock data and the Supabase queries — the UI only depends on these.

export type ProjectSummary = {
  id: string;
  name: string;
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

export type BuildingStats = { id: string; address: string; floors: number; residents: number; signed: number };

export type DeveloperStats = {
  totalResidents: number;
  signedPercentage: number;
  signedCount: number;
  buildingsCount: number;
  pendingSignatures: number;
  documentsUploaded: number;
};

export type ProjectEvent = { id: string; type: string; description: string; createdAt: string };
