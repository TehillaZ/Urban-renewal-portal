import "server-only";
import { createServerClient } from "@supabase/ssr";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";

function env(name: "NEXT_PUBLIC_SUPABASE_URL" | "NEXT_PUBLIC_SUPABASE_ANON_KEY" | "SUPABASE_SERVICE_ROLE_KEY") {
  const value = process.env[name];
  if (!value) throw new Error(`Supabase env var missing: ${name} (.env.local / Vercel project settings)`);
  return value;
}

/**
 * Supabase client acting as the logged-in user (session from cookies). RLS applies, so every query only sees
 * what that user's role allows. Use this for all page data and user actions.
 */
export async function supabaseUser(): Promise<SupabaseClient> {
  const cookieStore = await cookies();
  return createServerClient(env("NEXT_PUBLIC_SUPABASE_URL"), env("NEXT_PUBLIC_SUPABASE_ANON_KEY"), {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (cookiesToSet) => {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Server components can't set cookies; proxy.ts refreshes the session instead.
        }
      },
    },
  });
}

let adminClient: SupabaseClient | null = null;

/**
 * Supabase client with the secret (service-role) key. It bypasses RLS, so it must never reach the browser —
 * `server-only` makes the build fail if a client component imports this file. Only for steps no user may do
 * themselves: checking the login allow-list, linking a new login to its resident/staff row, the demo reset.
 */
export function supabaseAdmin(): SupabaseClient {
  if (!adminClient) {
    adminClient = createClient(env("NEXT_PUBLIC_SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"), {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return adminClient;
}
