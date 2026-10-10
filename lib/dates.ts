// Dates are always shown in Israel time. Without a fixed zone the server (UTC on Vercel) and the browser render
// different text for the same moment, which breaks React hydration.
export const APP_TIME_ZONE = "Asia/Jerusalem";

/** "2026-09" → "ספט׳ 26" style short month label for chart axes. */
export function monthLabel(month: string) {
  const [year, monthIndex] = month.split("-").map(Number);
  return new Date(Date.UTC(year, monthIndex - 1, 15)).toLocaleDateString("he-IL", { month: "short", timeZone: "UTC" });
}
