"use client";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { requestUpload } from "@/lib/storage/actions";
import type { Bucket } from "@/lib/storage/buckets";

let client: SupabaseClient | null = null;

// Only used to send the file to a signed upload URL — the URL itself carries the permission, so no session is needed.
function storageClient() {
  client ??= createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return client;
}

/** Uploads a file of a project straight from the browser to Storage. Returns the stored path to save in the database. */
export async function uploadProjectFile(projectId: string, bucket: Bucket, file: File): Promise<{ ok: true; path: string } | { ok: false; error: string }> {
  // .glb files often come without a MIME type.
  const type = file.type || (bucket === "models-3d" ? "application/octet-stream" : "");
  const ticket = await requestUpload(projectId, bucket, { name: file.name, size: file.size, type });
  if (!ticket.ok) return ticket;

  const { error } = await storageClient().storage.from(bucket).uploadToSignedUrl(ticket.path, ticket.token, file, { contentType: type });
  if (error) return { ok: false, error: "העלאת הקובץ נכשלה. נסו שוב." };
  return { ok: true, path: ticket.path };
}
