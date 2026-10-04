"use client";

import type { ReactNode } from "react";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { mockResident, mockResidentSigned, type Resident } from "@/lib/mock/data";

// Mock-only session. In UI-6 this is replaced by Supabase Auth (JWT role claim) and the residents table.

export type Role = "resident" | "developer" | "admin";
export type Variant = "unsigned" | "signed" | "loading" | "error" | "empty";

export const roleHome: Record<Role, string> = {
  resident: "/dashboard",
  developer: "/developer",
  admin: "/admin",
};

type SessionState = {
  role: Role;
  variant: Variant;
  signedAt: string | null;
};

type MockSession = SessionState & {
  resident: Resident;
  isSigned: boolean;
  setRole: (role: Role) => void;
  setVariant: (variant: Variant) => void;
  markSigned: () => void;
};

const STORAGE_KEY = "renewal.mock-session";

const defaultState: SessionState = {
  role: "resident",
  variant: "unsigned",
  signedAt: null,
};

const MockSessionContext = createContext<MockSession | null>(null);

function readStoredState(): SessionState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? { ...defaultState, ...(JSON.parse(raw) as Partial<SessionState>) } : defaultState;
  } catch {
    return defaultState;
  }
}

export function MockSessionProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<SessionState>(defaultState);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    // localStorage is only available after mount, so the stored session is restored here.
    setState(readStoredState());
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) {
      return;
    }

    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Storage can be blocked (private mode); the session just won't persist.
    }
  }, [hydrated, state]);

  const setRole = useCallback((role: Role) => setState((current) => ({ ...current, role })), []);

  const setVariant = useCallback(
    (variant: Variant) =>
      setState((current) => ({
        ...current,
        variant,
        signedAt: variant === "signed" ? (current.signedAt ?? mockResidentSigned.signedAt) : current.signedAt,
      })),
    [],
  );

  const markSigned = useCallback(
    () => setState((current) => ({ ...current, variant: "signed", signedAt: new Date().toISOString() })),
    [],
  );

  const value = useMemo<MockSession>(() => {
    const isSigned = state.variant === "signed";
    const resident: Resident = isSigned
      ? { ...mockResident, signed: true, signedAt: state.signedAt ?? mockResidentSigned.signedAt }
      : mockResident;

    return { ...state, resident, isSigned, setRole, setVariant, markSigned };
  }, [state, setRole, setVariant, markSigned]);

  return <MockSessionContext.Provider value={value}>{children}</MockSessionContext.Provider>;
}

export function useMockSession() {
  const session = useContext(MockSessionContext);

  if (!session) {
    throw new Error("useMockSession must be used inside MockSessionProvider");
  }

  return session;
}

export function formatHebrewDate(iso: string | null) {
  if (!iso) {
    return "";
  }

  return new Date(iso).toLocaleDateString("he-IL", { day: "numeric", month: "long", year: "numeric" });
}
