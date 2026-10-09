import "server-only";
import { BUCKETS, type Bucket } from "@/lib/storage/buckets";
import { supabaseUser } from "@/lib/supabase/server";

/**
 * A URL the browser can open for a stored file. Public buckets get their permanent public URL; private ones
 * (documents) a signed URL that expires — created as the logged-in user, so the storage policies apply.
 * Null when the user may not read the file.
 */
export async function fileUrl(bucket: Bucket, path: string, expiresInSeconds = 60 * 60): Promise<string | null> {
  const storage = (await supabaseUser()).storage.from(bucket);
  if (BUCKETS[bucket].public) return storage.getPublicUrl(path).data.publicUrl;

  const { data, error } = await storage.createSignedUrl(path, expiresInSeconds);
  return error || !data ? null : data.signedUrl;
}

/** Deletes a stored file (as the logged-in user: only staff who manage that project may). */
export async function removeFile(bucket: Bucket, path: string): Promise<boolean> {
  const { data, error } = await (await supabaseUser()).storage.from(bucket).remove([path]);
  return !error && data.length > 0;
}
