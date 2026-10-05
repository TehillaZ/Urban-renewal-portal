"use client";

import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { resetDemoSignature } from "@/lib/data/actions";
import { roleHome, type Role } from "@/lib/auth/roles";
import { dataSource } from "@/lib/data/source";
import { useMockSession, type Variant } from "@/lib/mock/session";

export function DevToolbar() {
  const router = useRouter();
  const pathname = usePathname();
  const { account, role, variant, setRole, setVariant } = useMockSession();
  const [isResetting, setIsResetting] = useState(false);

  if (process.env.NODE_ENV !== "development" || pathname === "/login") {
    return null;
  }

  function handleRoleChange(nextRole: Role) {
    setRole(nextRole);
    router.push(roleHome[nextRole]);
  }

  async function handleReset() {
    setIsResetting(true);
    await resetDemoSignature();
    setVariant("unsigned");
    setIsResetting(false);
    router.refresh();
  }

  return (
    <aside className="dev-toolbar" aria-label="סרגל פיתוח" dir="ltr">
      <span className={`dev-source ${dataSource}`} title="NEXT_PUBLIC_DATA_SOURCE">
        {dataSource === "supabase" ? "DB" : "MOCK"}
      </span>
      {/* With Supabase the role comes from the login, so it can't be switched here. */}
      {dataSource === "mock" ? (
        <label>
          Role
          <select value={role} onChange={(event) => handleRoleChange(event.target.value as Role)}>
            <option value="resident">resident</option>
            <option value="developer">developer</option>
            <option value="admin">admin</option>
          </select>
        </label>
      ) : null}
      <label>
        State
        <select value={variant} onChange={(event) => setVariant(event.target.value as Variant)}>
          {/* With the database, signed/unsigned comes from Supabase — use the reset button instead. */}
          {dataSource === "mock" ? <option value="signed">signed</option> : null}
          <option value="unsigned">{dataSource === "mock" ? "unsigned" : "live data"}</option>
          <option value="empty">empty</option>
          <option value="loading">loading</option>
          <option value="error">error</option>
        </select>
      </label>
      {account?.role === "resident" ? (
        <button type="button" className="dev-reset" onClick={handleReset} disabled={isResetting} title="Remove your signature from Supabase so you can sign again">
          {isResetting ? "…" : "↺ reset signature"}
        </button>
      ) : null}
    </aside>
  );
}
