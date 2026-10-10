import "server-only";
import { cache } from "react";
import type { Role } from "@/lib/auth/roles";
import { dataSource } from "@/lib/data/source";
import { supabaseAdmin, supabaseUser } from "@/lib/supabase/server";

export type Account = { userId: string; email: string; role: Role; name: string };

/** The logged-in user, or null (always null in mock mode). Cached per request. */
export const getAccount = cache(async (): Promise<Account | null> => {
  if (dataSource !== "supabase") return null;

  const supabase = await supabaseUser();
  const { data } = await supabase.auth.getClaims();
  if (!data) return null;
  const userId = data.claims.sub;
  const email = String(data.claims.email ?? "");

  // app_role() (not profiles.role): a developer of a disabled company has no role.
  const { data: role } = await supabase.rpc("app_role");
  if (!role) return null;

  let name = email;
  if (role === "resident") {
    const { data: resident } = await supabase.from("residents").select("name").eq("user_id", userId).maybeSingle();
    name = resident?.name ?? email;
  }
  return { userId, email, role: role as Role, name };
});

/** Account that must exist: page data is only loaded behind proxy.ts, so a missing one means the session ended. */
export async function requireAccount(): Promise<Account> {
  const account = await getAccount();
  if (!account) throw new Error("Not logged in");
  return account;
}

/**
 * Connects a freshly logged-in auth user to the app: a staff email gets its role and company; a resident email
 * gets residents.user_id set. Writes the profiles row RLS reads the role from. Returns null for unknown emails.
 */
export async function linkAccount(userId: string, rawEmail: string): Promise<Role | null> {
  const email = rawEmail.toLowerCase();
  const admin = supabaseAdmin();

  const { data: staff } = await admin.from("staff").select("role, company_id").eq("email", email).maybeSingle();
  if (staff) {
    const { error } = await admin.from("profiles").upsert({ id: userId, role: staff.role, company_id: staff.company_id });
    return error ? null : (staff.role as Role);
  }

  const { data: resident } = await admin
    .from("residents")
    .select("id, user_id, name, buildings(project_id, projects(company_id))")
    .eq("email", email)
    // Archived residents can't log in.
    .is("archived_at", null)
    .maybeSingle();
  if (!resident) return null;

  if (resident.user_id !== userId) {
    // user_id is unique: release it from any row this login was linked to before (email moved between residents).
    await admin.from("residents").update({ user_id: null }).eq("user_id", userId);
    const { error } = await admin.from("residents").update({ user_id: userId }).eq("id", resident.id);
    if (error) return null;
  }
  const building = resident.buildings as unknown as { project_id: string; projects: { company_id: string } };
  const { error } = await admin.from("profiles").upsert({ id: userId, role: "resident", company_id: building.projects.company_id });
  if (error) return null;

  // Every resident login goes through here (code and email link), so this is where it is logged — the developer's
  // activity list and the admin's "active residents" read it. A failed log never blocks the login.
  await admin.from("events").insert({
    project_id: building.project_id,
    type: "login",
    description: `${resident.name} נכנס/ה לפורטל`,
    metadata: { resident_id: resident.id },
  });
  return "resident";
}

/** Login accounts (auth.users) by lowercase email — for the staff screen. Admin client: only call after checking the caller is an admin. */
export async function authUsersByEmail(): Promise<Map<string, { id: string; lastSignInAt: string | null }>> {
  const users = new Map<string, { id: string; lastSignInAt: string | null }>();
  const admin = supabaseAdmin();
  for (let page = 1; ; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) break;
    data.users.forEach((user) => user.email && users.set(user.email.toLowerCase(), { id: user.id, lastSignInAt: user.last_sign_in_at ?? null }));
    if (data.users.length < 1000) break;
  }
  return users;
}
