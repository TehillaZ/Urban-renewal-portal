"use client";

import { useRouter } from "next/navigation";
import type { FormEvent } from "react";
import { useState } from "react";
import { RowMenu } from "@/components/developer/ResidentTable";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Modal } from "@/components/ui/Modal";
import { Toast, useToast } from "@/components/ui/Toast";
import { createCompany, enterCompany, setCompanyActive, updateCompanySettings } from "@/lib/data/actions";
import type { CompanyStats } from "@/lib/data/types";

// Admin dashboard: every company with its real numbers. Create, edit, disable/enable, and "enter" a company to work
// in its developer screens.
export function CompanyManager({ companies }: { companies: CompanyStats[] }) {
  const router = useRouter();
  // null = closed, "new" = adding, otherwise the company being edited.
  const [editing, setEditing] = useState<CompanyStats | "new" | null>(null);
  const [toggling, setToggling] = useState<CompanyStats | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const { toast, showToast } = useToast();

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const input = { name: String(formData.get("name") ?? ""), contactEmail: String(formData.get("contactEmail") ?? "") };

    setIsSaving(true);
    const result = editing === "new" ? await createCompany(input) : await updateCompanySettings(editing!.id, input);
    setIsSaving(false);
    if (!result.ok) {
      showToast(result.error);
      return;
    }
    showToast(editing === "new" ? `החברה ${input.name.trim()} נוצרה` : "פרטי החברה נשמרו");
    setEditing(null);
    router.refresh();
  }

  async function handleToggle() {
    if (!toggling) return;
    setIsSaving(true);
    const result = await setCompanyActive(toggling.id, !toggling.active);
    setIsSaving(false);
    showToast(result.ok ? (toggling.active ? `${toggling.name} הושבתה` : `${toggling.name} הופעלה מחדש`) : result.error);
    setToggling(null);
    if (result.ok) router.refresh();
  }

  async function handleEnter(company: CompanyStats) {
    const result = await enterCompany(company.id);
    if (!result.ok) {
      showToast(result.error);
      return;
    }
    router.push("/developer");
  }

  const form = editing === "new" ? { name: "", contactEmail: "" } : editing;

  return (
    <Card>
      <div style={{ padding: 24, display: "grid", gap: 14 }}>
        <div className="row-between">
          <h2 style={{ margin: 0 }}>חברות</h2>
          <Button type="button" onClick={() => setEditing("new")}>
            + חברה חדשה
          </Button>
        </div>
        <div className="table-wrap">
          <table className="stack-table">
            <thead>
              <tr>
                <th>חברה</th>
                <th>סטטוס</th>
                <th>פרויקטים</th>
                <th>דיירים</th>
                <th>שיעור חתימות</th>
                <th>אנשי צוות</th>
                <th>
                  <span className="visually-hidden">פעולות</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {companies.map((company) => (
                <tr key={company.id}>
                  <td data-label="חברה">
                    <button className="link-button" type="button" onClick={() => handleEnter(company)}>
                      {company.name}
                    </button>
                  </td>
                  <td data-label="סטטוס">
                    <Badge tone={company.active ? "success" : "warning"}>{company.active ? "פעילה" : "מושבתת"}</Badge>
                  </td>
                  <td data-label="פרויקטים">{company.projects}</td>
                  <td data-label="דיירים">{company.residents.toLocaleString("he-IL")}</td>
                  <td data-label="שיעור חתימות">{company.residents ? `${Math.round((company.signed / company.residents) * 100)}%` : "—"}</td>
                  <td data-label="אנשי צוות">{company.staff}</td>
                  <td>
                    <RowMenu
                      label={`פעולות לחברה ${company.name}`}
                      items={[
                        { label: "כניסה לחברה", onSelect: () => handleEnter(company) },
                        { label: "עריכה", onSelect: () => setEditing(company) },
                        { label: company.active ? "השבתה" : "הפעלה מחדש", onSelect: () => setToggling(company) },
                      ]}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Toast message={toast} />

      {form ? (
        <Modal
          title={editing === "new" ? "חברה חדשה" : `עריכת ${form.name}`}
          titleId="company-form-title"
          onClose={() => setEditing(null)}
          onSubmit={handleSave}
          actions={
            <>
              <Button type="button" variant="ghost" onClick={() => setEditing(null)}>
                ביטול
              </Button>
              <Button type="submit" disabled={isSaving}>
                {isSaving ? "שומר..." : "שמור"}
              </Button>
            </>
          }
        >
          <label className="field-label">
            שם החברה
            <input className="field" name="name" required minLength={2} maxLength={80} defaultValue={form.name} />
          </label>
          <label className="field-label">
            מייל ליצירת קשר
            <input className="field" name="contactEmail" type="email" dir="ltr" defaultValue={form.contactEmail} />
          </label>
          {editing === "new" ? (
            <p className="muted" style={{ margin: 0, fontSize: ".85rem" }}>
              אחרי היצירה: מוסיפים יזם לחברה במסך &quot;צוות והרשאות&quot;, והלוגו נקבע בהגדרות של החברה.
            </p>
          ) : null}
        </Modal>
      ) : null}

      {toggling ? (
        <Modal
          title={toggling.active ? `להשבית את ${toggling.name}?` : `להפעיל מחדש את ${toggling.name}?`}
          titleId="company-toggle-title"
          onClose={() => setToggling(null)}
          actions={
            <>
              <Button type="button" variant="ghost" onClick={() => setToggling(null)}>
                ביטול
              </Button>
              <Button type="button" onClick={handleToggle} disabled={isSaving}>
                {isSaving ? "שומר..." : toggling.active ? "השבת" : "הפעל"}
              </Button>
            </>
          }
        >
          <p className="muted" style={{ margin: 0 }}>
            {toggling.active
              ? "היזמים של החברה ינותקו מיד ולא יוכלו להיכנס. הדיירים ממשיכים לראות את הפרויקט שלהם, והחתימות נשמרות. אפשר להפעיל מחדש בכל זמן."
              : "היזמים של החברה יוכלו להיכנס שוב."}
          </p>
        </Modal>
      ) : null}
    </Card>
  );
}
