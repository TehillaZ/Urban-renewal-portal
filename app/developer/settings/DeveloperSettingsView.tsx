"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { DeveloperLayout } from "@/components/developer/DeveloperLayout";
import { BrandMark } from "@/components/ui/BrandMark";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Toast, useToast } from "@/components/ui/Toast";
import { updateCompanySettings, updateNotificationSettings } from "@/lib/data/actions";
import { NOTIFICATION_OPTIONS, type NotificationSettings } from "@/lib/data/companySettings";
import type { CompanySettings } from "@/lib/data/types";
import { BUCKETS, formatBytes } from "@/lib/storage/buckets";
import { uploadCompanyImage } from "@/lib/storage/upload";

// Company settings: name, contact email and logo (shown in the portals), and which emails the company sends.
export function DeveloperSettingsView({ company }: { company: CompanySettings | null }) {
  const router = useRouter();
  const { toast, showToast } = useToast();
  const [name, setName] = useState(company?.name ?? "");
  const [contactEmail, setContactEmail] = useState(company?.contactEmail ?? "");
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  // Bumped after a save to clear the file picker.
  const [fileInputKey, setFileInputKey] = useState(0);
  const [status, setStatus] = useState("");
  const [notifications, setNotifications] = useState<NotificationSettings | null>(company?.notifications ?? null);
  const [isSavingNotifications, setIsSavingNotifications] = useState(false);

  useEffect(() => {
    if (!logoFile) {
      setLogoPreview(null);
      return;
    }
    const url = URL.createObjectURL(logoFile);
    setLogoPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [logoFile]);

  if (!company || !notifications) {
    return (
      <DeveloperLayout title="הגדרות">
        <Card>
          <p className="muted" style={{ margin: 0, padding: 24 }}>
            אין עדיין חברה להגדיר. אדמין: בחרו פרויקט כדי לערוך את הגדרות החברה שלו.
          </p>
        </Card>
      </DeveloperLayout>
    );
  }
  const companyId = company.id;

  async function handleCompanySubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    let logoPath: string | undefined;
    if (logoFile) {
      setStatus("מעלה לוגו...");
      const upload = await uploadCompanyImage(companyId, logoFile);
      if (!upload.ok) return fail(upload.error);
      logoPath = upload.path;
    }

    setStatus("שומר...");
    const result = await updateCompanySettings(companyId, { name, contactEmail, logoPath });
    if (!result.ok) return fail(result.error);
    setStatus("");
    setLogoFile(null);
    setFileInputKey((key) => key + 1);
    showToast("פרטי החברה נשמרו");
    router.refresh();
  }

  function fail(message: string) {
    setStatus("");
    showToast(message);
  }

  async function handleNotificationsSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!notifications) return;
    setIsSavingNotifications(true);
    const result = await updateNotificationSettings(companyId, notifications);
    setIsSavingNotifications(false);
    showToast(result.ok ? "ההתראות נשמרו" : result.error);
  }

  return (
    <DeveloperLayout title="הגדרות">
      <div className="grid two-col" style={{ alignItems: "start" }}>
        <Card>
          <form className="settings-form" style={{ padding: 24 }} onSubmit={handleCompanySubmit}>
            <h2 style={{ margin: 0 }}>פרטי החברה</h2>
            <label className="field-label">
              שם החברה
              <input className="field" value={name} onChange={(event) => setName(event.target.value)} minLength={2} maxLength={80} required />
            </label>
            <div className="field-label">
              לוגו (מוצג בפורטל הדיירים)
              <div className="brand" style={{ minHeight: 45 }}>
                <BrandMark key={logoPreview ?? company.logoUrl ?? "none"} name={name || company.name} logoUrl={logoPreview ?? company.logoUrl} />
              </div>
              <input
                className="field"
                key={fileInputKey}
                type="file"
                accept={BUCKETS.images.accept}
                aria-label="העלאת לוגו"
                onChange={(event) => setLogoFile(event.target.files?.[0] ?? null)}
              />
              <span className="muted" style={{ fontSize: ".8rem" }}>
                תמונה עד {formatBytes(BUCKETS.images.maxBytes)}. מומלץ לוגו רחב על רקע שקוף (PNG או SVG).
              </span>
            </div>
            <label className="field-label">
              מייל ליצירת קשר
              <input className="field" type="email" dir="ltr" value={contactEmail} onChange={(event) => setContactEmail(event.target.value)} />
            </label>
            <div>
              <Button type="submit" disabled={Boolean(status)}>
                {status || "שמור"}
              </Button>
            </div>
          </form>
        </Card>

        <Card>
          <form className="settings-form" style={{ padding: 24 }} onSubmit={handleNotificationsSubmit}>
            <h2 style={{ margin: 0 }}>התראות</h2>
            {NOTIFICATION_OPTIONS.map((option) => (
              <label key={option.key} className="checkbox-row">
                <input
                  type="checkbox"
                  checked={notifications[option.key]}
                  onChange={(event) => setNotifications({ ...notifications, [option.key]: event.target.checked })}
                />
                <span>{option.label}</span>
              </label>
            ))}
            <div>
              <Button type="submit" disabled={isSavingNotifications}>
                {isSavingNotifications ? "שומר..." : "שמור"}
              </Button>
            </div>
          </form>
        </Card>
      </div>

      <Toast message={toast} />
    </DeveloperLayout>
  );
}
