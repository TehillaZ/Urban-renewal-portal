import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { allowedRoles, isPublicPath, roleHome, type Role } from "@/lib/auth/roles";
import { dataSource } from "@/lib/data/source";

// Runs before every page: refreshes the Supabase session cookie, sends logged-out visitors to /login and
// keeps each role on its own screens. The data itself is protected by RLS, not by these redirects.
export async function proxy(request: NextRequest) {
  if (dataSource !== "supabase") return NextResponse.next();

  let response = NextResponse.next({ request });
  const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (cookiesToSet) => {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims.sub;
  const { pathname } = request.nextUrl;

  function redirectTo(path: string) {
    const redirect = NextResponse.redirect(new URL(path, request.url));
    // Keep any refreshed session cookies.
    response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
    return redirect;
  }

  if (!userId) {
    return isPublicPath(pathname) ? response : redirectTo("/login");
  }

  // app_role() is null for a developer whose company was disabled (and for users with no profile).
  const { data: appRole } = await supabase.rpc("app_role");
  const role = (appRole ?? undefined) as Role | undefined;

  if (pathname === "/login") {
    return role ? redirectTo(roleHome[role]) : response;
  }
  if (isPublicPath(pathname)) return response;
  if (!role) return redirectTo("/login");
  if (!allowedRoles(pathname).includes(role)) return redirectTo(roleHome[role]);
  return response;
}

export const config = {
  // Everything except Next.js internals and static files (incl. the 3D model decoder in public/draco).
  matcher: ["/((?!_next/static|_next/image|favicon.ico|draco/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|glb|gltf)$).*)"],
};
