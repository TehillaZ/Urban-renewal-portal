import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { supabaseAdmin } from "@/lib/supabase/server";

// Personal login links (invitation links). The token in the URL is random (32 bytes); only its SHA-256 hash is
// stored, so the table can't be used to log in. A link works once and expires; a new link for the same email
// cancels the earlier unused ones.

export const LOGIN_LINK_DAYS = 7;

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

/** Creates a link token for this (lowercase) email. Returns the token for the URL and when it expires. */
export async function createLoginLink(email: string, createdBy: string): Promise<{ token: string; expiresAt: string } | null> {
  const admin = supabaseAdmin();
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + LOGIN_LINK_DAYS * 24 * 60 * 60 * 1000).toISOString();
  await admin.from("login_links").delete().eq("email", email).is("used_at", null);
  const { error } = await admin.from("login_links").insert({ token_hash: hashToken(token), email, created_by: createdBy, expires_at: expiresAt });
  return error ? null : { token, expiresAt };
}

/** The email a still-valid link is for, without using it up (for the "welcome — click to enter" page). */
export async function peekLoginLink(token: string): Promise<string | null> {
  const { data } = await supabaseAdmin()
    .from("login_links")
    .select("email")
    .eq("token_hash", hashToken(token))
    .is("used_at", null)
    .gt("expires_at", new Date().toISOString())
    .maybeSingle();
  return data?.email ?? null;
}

/** Uses the link up (atomically — a second click or a race can't use it again). Returns its email, or null. */
export async function consumeLoginLink(token: string): Promise<string | null> {
  const { data } = await supabaseAdmin()
    .from("login_links")
    .update({ used_at: new Date().toISOString() })
    .eq("token_hash", hashToken(token))
    .is("used_at", null)
    .gt("expires_at", new Date().toISOString())
    .select("email");
  return data?.[0]?.email ?? null;
}
