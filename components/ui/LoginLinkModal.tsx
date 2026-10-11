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
  // An email the user sends from their own mailbox (Gmail or their mail app) — no Resend, so it reaches anyone.
  const firstName = link && !link.name.includes("@") ? link.name.split(" ")[0] : "";
  const emailSubject = link ? `הזמנה ל${link.place}` : "";
  const emailBody = link
    ? [
        firstName ? `שלום ${firstName},` : "שלום,",
        "",
        `מצורף קישור אישי לכניסה ל${link.place}:`,
        link.url,
        "",
        `לחיצה על הקישור ואז על "כניסה לפורטל" — ואתם בפנים, בלי סיסמה ובלי קוד.`,
        `הקישור אישי, עובד פעם אחת ותקף עד ${until}. אם הוא לא עובד, בקשו קישור חדש.`,
        "",
        "בברכה,",
        link.companyName || "צוות הפרויקט",
      ].join("\n")
    : "";
  const encoded = (value: string) => encodeURIComponent(value);
  const gmailUrl = link ? `https://mail.google.com/mail/?view=cm&fs=1&to=${encoded(link.email)}&su=${encoded(emailSubject)}&body=${encoded(emailBody)}` : "";
  const mailtoUrl = link ? `mailto:${encoded(link.email)}?subject=${encoded(emailSubject)}&body=${encoded(emailBody)}` : "";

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
            שלחו את הקישור בוואטסאפ, במייל או ב-SMS. לחיצה עליו מכניסה ישר לפורטל, בלי קוד. הקישור עובד <strong>פעם אחת</strong> ותקף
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
            <a className="button secondary" href={gmailUrl} target="_blank" rel="noreferrer">
              שלח מ-Gmail
            </a>
            <a className="button ghost" href={mailtoUrl}>
              שלח מאפליקציית המייל
            </a>
          </div>
          <p className="muted" style={{ margin: 0, fontSize: ".8rem" }}>
            המייל נפתח מתיבת המייל שלכם, מוכן לשליחה אל <bdi dir="ltr">{link.email}</bdi> — בודקים ולוחצים &quot;שלח&quot;.
          </p>
          <p className="muted" style={{ margin: 0, fontSize: ".8rem" }}>
            שימו לב: כל מי שמקבל את הקישור יכול להיכנס בשם האדם הזה — שלחו אותו רק אליו.
          </p>
        </div>
      )}
    </Modal>
  );
}
