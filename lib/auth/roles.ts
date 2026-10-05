// Roles and which routes each may open. Shared by proxy.ts (redirects) and the client UI.

export type Role = "resident" | "developer" | "admin";

export const roleHome: Record<Role, string> = {
  resident: "/dashboard",
  developer: "/developer",
  admin: "/admin",
};

const PUBLIC_PATHS = ["/login", "/auth"];

const ROUTE_ROLES: { prefix: string; roles: Role[] }[] = [
  { prefix: "/dashboard", roles: ["resident"] },
  { prefix: "/apartment", roles: ["resident"] },
  { prefix: "/documents", roles: ["resident"] },
  { prefix: "/sign", roles: ["resident"] },
  { prefix: "/developer", roles: ["developer", "admin"] },
  { prefix: "/admin", roles: ["admin"] },
];

function matches(pathname: string, prefix: string) {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

export function isPublicPath(pathname: string) {
  return PUBLIC_PATHS.some((prefix) => matches(pathname, prefix));
}

/** Roles allowed on a protected path; every logged-in role for paths not listed (e.g. /completed-projects). */
export function allowedRoles(pathname: string): Role[] {
  return ROUTE_ROLES.find((route) => matches(pathname, route.prefix))?.roles ?? ["resident", "developer", "admin"];
}
