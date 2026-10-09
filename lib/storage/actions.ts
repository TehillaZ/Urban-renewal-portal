"use server";

import { randomUUID } from "node:crypto";
import { dataSource } from "@/lib/data/source";
import { BUCKETS, formatBytes, type Bucket } from "@/lib/storage/buckets";
import { supabaseUser } from "@/lib/supabase/server";

type ActionResult<T = object> = ({ ok: true } & T) | { ok: false; error: string };

/** Keeps letters (any script), digits, dot, dash and underscore, so the name is a safe path segment. */
function safeFileName(name: string) {
  const cleaned = name.normalize("NFC").replace(/[^\p{L}\p{N}._-]+/gu, "-").replace(/-+/g, "-").slice(-80);
  return cleaned || "file";
}

/**
 * Step 1 of an upload: checks the file against the bucket's limits and hands the browser a one-time signed upload
 * URL for <company>/<project>/<uuid>-<name>. The URL is created as the logged-in user, so the storage policies
 * decide whether they may upload to this project at all. The browser then sends the file straight to Storage.
 */
export async function requestUpload(
  projectId: string,
  bucket: Bucket,
  file: { name: string; size: number; type: string },
): Promise<ActionResult<{ path: string; token: string }>> {
  const limits = BUCKETS[bucket];
  if (!limits) return { ok: false, error: "סוג קובץ לא נתמך" };
  if (!(limits.types as readonly string[]).includes(file.type)) return { ok: false, error: "סוג הקובץ אינו מתאים" };
  if (file.size <= 0 || file.size > limits.maxBytes) return { ok: false, error: `הקובץ גדול מדי (עד ${formatBytes(limits.maxBytes)})` };
  if (dataSource === "mock") return { ok: false, error: "העלאת קבצים זמינה רק במצב Supabase" };

  const supabase = await supabaseUser();
  const { data: project } = await supabase.from("projects").select("company_id").eq("id", projectId).maybeSingle();
  if (!project) return { ok: false, error: "הפרויקט לא נמצא" };

  const path = `${project.company_id}/${projectId}/${randomUUID()}-${safeFileName(file.name)}`;
  const { data, error } = await supabase.storage.from(bucket).createSignedUploadUrl(path);
  if (error || !data) return { ok: false, error: "אין הרשאה להעלות קבצים לפרויקט הזה" };
  return { ok: true, path: data.path, token: data.token };
}
