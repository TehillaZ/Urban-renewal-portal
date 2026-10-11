"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import type { LoginLinkResult } from "@/lib/data/actions";
import { APP_TIME_ZONE } from "@/lib/dates";

type LoginLinkModalProps = {
  title: string;
  /** Creates the link (server action) — called once when the dialog opens. */
  create: () => Promise<LoginLinkResult>;
  onClose: () => void;
};

/** Israeli mobile "05X-XXXXXXX" → "9725XXXXXXXX" for a wa.me link. */
function whatsappNumber(phone: string | null) {
  const digits = phone?.replace(/\D/g, "") ?? "";
  return /^05\d{8}$/.test(digits) ? `972${digits.slice(1)}` : "";
}

// A personal login link to send by WhatsApp/SMS: works once, expires in 7 days; a new link cancels the previous one.
export function LoginLinkModal({ title, create, onClose }: LoginLinkModalProps) {
  const [result, setResult] = useState<LoginLinkResult | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void create().then((value) => {
      if (!cancelled) setResult(value);
    });
    return () => {
      cancelled = true;
    };
    // Create one link per opening of the dialog.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const link = result?.ok ? result : null;
  const until = link ? new Date(link.expiresAt).toLocaleDateString("he-IL", { day: "numeric", month: "long", timeZone: APP_TIME_ZONE }) : "";
  const message = link ? `שלום ${link.name}, זה קישור אישי לכניסה לפורטל הפרויקט: ${link.url}\nהקישור עובד פעם אחת ותקף עד ${until}.` : "";

  async function copy() {
    if (!link) return;
    try {
      await navigator.clipboard.writeText(link.url);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <Modal
      title={title}
      titleId="login-link-title"
      onClose={onClose}
      actions={
        <Button type="button" variant="ghost" onClick={onClose}>
          סגור
        </Button>
      }
    >
      {!result ? (
        <p className="muted" style={{ margin: 0 }}>
          יוצר קישור...
        </p>
      ) : !link ? (
        <p role="alert" className="form-error">
          {result.ok ? "" : result.error}
        </p>
      ) : (
        <div style={{ display: "grid", gap: 12 }}>
          <p className="muted" style={{ margin: 0 }}>
            שלחו את הקישור בוואטסאפ או ב-SMS. לחיצה עליו מכניסה ישר לפורטל, בלי קוד. הקישור עובד <strong>פעם אחת</strong> ותקף
            עד {until}; קישור חדש מבטל את הקודם.
          </p>
          <input className="field" dir="ltr" readOnly value={link.url} aria-label="קישור הכניסה" onFocus={(event) => event.currentTarget.select()} />
          <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
            <Button type="button" onClick={copy}>
              {copied ? "הועתק ✓" : "העתק קישור"}
            </Button>
            <a
              className="button secondary"
              href={`https://wa.me/${whatsappNumber(link.phone)}?text=${encodeURIComponent(message)}`}
              target="_blank"
              rel="noreferrer"
            >
              שלח בוואטסאפ
            </a>
          </div>
          <p className="muted" style={{ margin: 0, fontSize: ".8rem" }}>
            שימו לב: כל מי שמקבל את הקישור יכול להיכנס בשם האדם הזה — שלחו אותו רק אליו.
          </p>
        </div>
      )}
    </Modal>
  );
}
