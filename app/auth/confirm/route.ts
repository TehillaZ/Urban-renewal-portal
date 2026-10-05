import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { roleHome } from "@/lib/auth/roles";
import { linkAccount } from "@/lib/auth/session";
import { supabaseUser } from "@/lib/supabase/server";

// The link in the login email lands here (alternative to typing the code). Supabase sends either
// ?code= (default template) or ?token_hash=&type= (custom template).
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const supabase = await supabaseUser();

  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  // "magiclink" / "signup" are older names for the same login token; Supabase now verifies them as "email".
  const rawType = searchParams.get("type") ?? "email";
  const type = (["magiclink", "signup"].includes(rawType) ? "email" : rawType) as EmailOtpType;
  const { data, error } = code
    ? await supabase.auth.exchangeCodeForSession(code)
    : tokenHash
      ? await supabase.auth.verifyOtp({ token_hash: tokenHash, type })
      : { data: { user: null }, error: true };

  const user = data.user;
  const role = !error && user?.email ? await linkAccount(user.id, user.email) : null;
  if (!role) {
    await supabase.auth.signOut();
    return NextResponse.redirect(new URL("/login?error=link", request.url));
  }
  return NextResponse.redirect(new URL(roleHome[role], request.url));
}
