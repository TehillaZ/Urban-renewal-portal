"use client";

import { usePathname, useRouter } from "next/navigation";
import { roleHome, useMockSession, type Role, type Variant } from "@/lib/mock/session";

export function DevToolbar() {
  const router = useRouter();
  const pathname = usePathname();
  const { role, variant, setRole, setVariant } = useMockSession();

  if (process.env.NODE_ENV !== "development" || pathname === "/login") {
    return null;
  }

  function handleRoleChange(nextRole: Role) {
    setRole(nextRole);
    router.push(roleHome[nextRole]);
  }

  return (
    <aside className="dev-toolbar" aria-label="סרגל פיתוח" dir="ltr">
      <label>
        Role
        <select value={role} onChange={(event) => handleRoleChange(event.target.value as Role)}>
          <option value="resident">resident</option>
          <option value="developer">developer</option>
          <option value="admin">admin</option>
        </select>
      </label>
      <label>
        State
        <select value={variant} onChange={(event) => setVariant(event.target.value as Variant)}>
          <option value="unsigned">unsigned</option>
          <option value="signed">signed</option>
          <option value="empty">empty</option>
          <option value="loading">loading</option>
          <option value="error">error</option>
        </select>
      </label>
    </aside>
  );
}
