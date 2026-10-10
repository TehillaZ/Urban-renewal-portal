// Company notification preferences (companies.notification_settings) — shared by the settings screen and the server.
// The keys are stored in the database as written here; step 12 reads them before sending each kind of email.

export const NOTIFICATION_OPTIONS = [
  { key: "resident_invite", label: "מייל הזמנה לדייר חדש" },
  { key: "stage_update", label: "עדכון לדיירים בשינוי שלב" },
  { key: "signature_alert", label: "התראה אליי על כל חתימה חדשה" },
] as const;

export type NotificationKey = (typeof NOTIFICATION_OPTIONS)[number]["key"];
export type NotificationSettings = Record<NotificationKey, boolean>;

export const DEFAULT_NOTIFICATIONS: NotificationSettings = { resident_invite: true, stage_update: true, signature_alert: true };

/** Reads the stored JSON; a missing key falls back to its default. */
export function toNotificationSettings(value: unknown): NotificationSettings {
  const stored = (value && typeof value === "object" ? value : {}) as Partial<Record<string, unknown>>;
  return Object.fromEntries(
    NOTIFICATION_OPTIONS.map(({ key }) => [key, typeof stored[key] === "boolean" ? stored[key] : DEFAULT_NOTIFICATIONS[key]]),
  ) as NotificationSettings;
}
