"use client";

import { createBrowserClient } from "@supabase/ssr";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { dataSource } from "@/lib/data/source";

const FALLBACK_REFRESH_MS = 60_000;

/**
 * Keeps a screen live: listens (Supabase Realtime, as the logged-in user — RLS decides what arrives) for changes to
 * the project row (signing %, stage) and new events in it (signatures, updates), and reloads the page data. Without
 * a projectId it listens to every project the user may see (projects list, admin screens). If the live connection
 * can't be made, it reloads every minute instead. Renders nothing.
 */
export function LiveRefresh({ projectId }: { projectId?: string }) {
  const router = useRouter();

  useEffect(() => {
    if (dataSource !== "supabase") return;

    const supabase = createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
    let timer: ReturnType<typeof setTimeout> | undefined;
    let fallback: ReturnType<typeof setInterval> | undefined;
    // One refresh for a burst of changes (a signature updates the project and adds events at once).
    const refresh = () => {
      clearTimeout(timer);
      timer = setTimeout(() => router.refresh(), 600);
    };

    const channel = supabase
      .channel(`live-${projectId ?? "all"}`)
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "projects", ...(projectId ? { filter: `id=eq.${projectId}` } : {}) }, refresh)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "events", ...(projectId ? { filter: `project_id=eq.${projectId}` } : {}) }, refresh);
    let cancelled = false;

    // Join as the logged-in user: without their token the channel connects anonymously and RLS lets nothing through.
    void supabase.auth.getSession().then(({ data }) => {
      if (cancelled) return;
      if (data.session) supabase.realtime.setAuth(data.session.access_token);
      channel.subscribe((status) => {
        if (status === "SUBSCRIBED") {
          clearInterval(fallback);
          fallback = undefined;
        } else if ((status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") && !fallback) {
          fallback = setInterval(() => router.refresh(), FALLBACK_REFRESH_MS);
        }
      });
    });

    return () => {
      cancelled = true;
      clearTimeout(timer);
      clearInterval(fallback);
      void supabase.removeChannel(channel);
    };
  }, [projectId, router]);

  return null;
}
