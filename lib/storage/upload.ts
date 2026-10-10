"use client";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { requestCompanyImageUpload, requestUpload } from "@/lib/storage/actions";
import type { Bucket } from "@/lib/storage/buckets";

let client: SupabaseClient | null = null;

// Only used to send the file to a signed upload URL — the URL itself carries the permission, so no session is needed.
function storageClient() {
  client ??= createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return client;
}

type UploadResult = { ok: true; path: string } | { ok: false; error: string };
type Ticket = { ok: true; path: string; token: string } | { ok: false; error: string };

/** Uploads a file of a project straight from the browser to Storage. Returns the stored path to save in the database. */
export async function uploadProjectFile(projectId: string, bucket: Bucket, file: File): Promise<UploadResult> {
  // .glb files often come without a MIME type.
  const type = file.type || (bucket === "models-3d" ? "application/octet-stream" : "");
  return send(bucket, file, type, await requestUpload(projectId, bucket, { name: file.name, size: file.size, type }));
}

/** Uploads a company image — the logo or a completed project's photo (images bucket). Returns the stored path. */
export async function uploadCompanyImage(companyId: string, file: File): Promise<UploadResult> {
  return send("images", file, file.type, await requestCompanyImageUpload(companyId, { name: file.name, size: file.size, type: file.type }));
}

async function send(bucket: Bucket, file: File, type: string, ticket: Ticket): Promise<UploadResult> {
  if (!ticket.ok) return ticket;
  const { error } = await storageClient().storage.from(bucket).uploadToSignedUrl(ticket.path, ticket.token, file, { contentType: type });
  if (error) return { ok: false, error: "העלאת הקובץ נכשלה. נסו שוב." };
  return { ok: true, path: ticket.path };
}
