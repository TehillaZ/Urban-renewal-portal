"use client";

import { dataSource } from "@/lib/data/source";
import type { Resident } from "@/lib/mock/data";
import { useMockSession } from "@/lib/mock/session";

/**
 * Signed status for the resident screens: from the database in Supabase mode,
 * from the dev-toolbar mock session otherwise (so the toolbar's signed/unsigned switch keeps working).
 */
export function useResidentStatus(serverResident: Resident) {
  const session = useMockSession();

  if (dataSource === "supabase") {
    return { resident: serverResident, isSigned: serverResident.signed };
  }
  return { resident: session.resident, isSigned: session.isSigned };
}
