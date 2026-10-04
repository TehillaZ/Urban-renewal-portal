"use client";

import type { FormEvent } from "react";
import { DeveloperLayout } from "@/components/developer/DeveloperLayout";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Toast, useToast } from "@/components/ui/Toast";
import { mockCompany } from "@/lib/mock/data";

export default function DeveloperSettingsPage() {
  const { toast, showToast } = useToast();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    showToast("ההגדרות נשמרו");
  }

  return (
    <DeveloperLayout title="הגדרות">
      <div className="grid two-col" style={{ alignItems: "start" }}>
        <Card>
          <form className="settings-form" style={{ padding: 24 }} onSubmit={handleSubmit}>
            <h2 style={{ margin: 0 }}>פרטי החברה</h2>
            <label className="field-label">
              שם החברה
              <input className="field" defaultValue={mockCompany.name} required />
            </label>
            <label className="field-label">
              לוגו (מוצג בפורטל הדיירים)
              <input className="field" type="file" accept="image/png,image/svg+xml" />
            </label>
            <label className="field-label">
              מייל ליצירת קשר
              <input className="field" type="email" dir="ltr" defaultValue="info@dekel.example" />
            </label>
            <div>
              <Button type="submit">שמור</Button>
            </div>
          </form>
        </Card>

        <Card>
          <form className="settings-form" style={{ padding: 24 }} onSubmit={handleSubmit}>
            <h2 style={{ margin: 0 }}>התראות</h2>
            {[
              { label: "מייל הזמנה לדייר חדש", defaultChecked: true },
              { label: "עדכון לדיירים בשינוי שלב", defaultChecked: true },
              { label: "התראה אליי על כל חתימה חדשה", defaultChecked: true },
              { label: "סיכום שבועי של התקדמות חתימות", defaultChecked: false },
            ].map((item) => (
              <label key={item.label} className="checkbox-row">
                <input type="checkbox" defaultChecked={item.defaultChecked} />
                <span>{item.label}</span>
              </label>
            ))}
            <div>
              <Button type="submit">שמור</Button>
            </div>
          </form>
        </Card>
      </div>

      <Toast message={toast} />
    </DeveloperLayout>
  );
}
