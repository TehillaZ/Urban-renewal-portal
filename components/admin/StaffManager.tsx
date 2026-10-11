"use client";

import { useRouter } from "next/navigation";
import type { FormEvent } from "react";
import { useState } from "react";
import { RowMenu } from "@/components/developer/ResidentTable";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { LoginLinkModal } from "@/components/ui/LoginLinkModal";
import { Modal } from "@/components/ui/Modal";
import { Toast, useToast } from "@/components/ui/Toast";
import { addStaff, createStaffLoginLink, removeStaff, updateStaff } from "@/lib/data/actions";
import type { CompanyOption, StaffMember, StaffRole } from "@/lib/data/types";
import { APP_TIME_ZONE } from "@/lib/dates";

type StaffManagerProps = {
  staff: StaffMember[];
  companies: CompanyOption[];
  /** The logged-in admin, who can't remove or demote themselves. */
  currentEmail: string;
};

const ROLE_LABELS: Record<StaffRole, string> = { developer: "יזם", admin: "אדמין" };

function formatLastLogin(iso: string | null) {
  if (!iso) return "עוד לא נכנס/ה";
  return new Date(iso).toLocaleString("he-IL", { timeZone: APP_TIME_ZONE, day: "numeric", month: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

// Admin staff screen: who may log in as a developer (and for which company) or as an admin.
// Changes apply immediately — the server updates the user's profile, which every request checks.
export function StaffManager({ staff, companies, currentEmail }: StaffManagerProps) {
  const router = useRouter();
  // null = closed, "new" = adding, otherwise the member being edited.
  const [editing, setEditing] = useState<StaffMember | "new" | null>(null);
  const [removing, setRemoving] = useState<StaffMember | null>(null);
  const [linkFor, setLinkFor] = useState<StaffMember | null>(null);
  const [role, setRole] = useState<StaffRole>("developer");
  const [isSaving, setIsSaving] = useState(false);
  const { toast, showToast } = useToast();

  function openForm(member: StaffMember | "new") {
    setRole(member === "new" ? "developer" : member.role);
    setEditing(member);
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const input = { role, companyId: role === "developer" ? String(formData.get("company") ?? "") || null : null };

    setIsSaving(true);
    const result =
      editing === "new" ? await addStaff(String(formData.get("email") ?? ""), input) : await updateStaff(editing!.email, input);
    setIsSaving(false);
    if (!result.ok) {
      showToast(result.error);
      return;
    }
    showToast(editing === "new" ? "איש הצוות נוסף — אפשר להיכנס עם המייל הזה" : "ההרשאה עודכנה");
    setEditing(null);
    router.refresh();
  }

  async function handleRemove() {
    if (!removing) return;
    setIsSaving(true);
    const result = await removeStaff(removing.email);
    setIsSaving(false);
    showToast(result.ok ? `${removing.email} הוסר/ה` : result.error);
    setRemoving(null);
    if (result.ok) router.refresh();
  }

  const form = editing === "new" ? { email: "", companyId: companies[0]?.id ?? null } : editing;

  return (
    <Card>
      <div style={{ padding: 24, display: "grid", gap: 14 }}>
        <div className="row-between">
          <h2 style={{ margin: 0 }}>אנשי צוות ({staff.length})</h2>
          <Button type="button" onClick={() => openForm("new")}>
            + הוסף איש צוות
          </Button>
        </div>
        <p className="muted" style={{ margin: 0 }}>
          רק מיילים שברשימה יכולים להיכנס כיזם או כאדמין. דיירים נוספים מתוך מסך הדיירים של היזם.
        </p>

        <div className="table-wrap">
          <table className="stack-table">
            <thead>
              <tr>
                <th>מייל</th>
                <th>תפקיד</th>
                <th>חברה</th>
                <th>כניסה אחרונה</th>
                <th>
                  <span className="visually-hidden">פעולות</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {staff.map((member) => (
                <tr key={member.email}>
                  <td data-label="מייל">
                    <span dir="ltr">{member.email}</span>
                    {member.email === currentEmail ? <span className="muted"> (את/ה)</span> : null}
                  </td>
                  <td data-label="תפקיד">
                    <Badge tone={member.role === "admin" ? "warning" : "info"}>{ROLE_LABELS[member.role]}</Badge>
                    {member.demo ? (
                      <span title="מייל הדגמה: בכל כניסה בוחרים לו תפקיד, והבחירה מחליפה את ההגדרה כאן">
                        {" "}
                        <Badge tone="success">דמו</Badge>
                      </span>
                    ) : null}
                  </td>
                  <td data-label="חברה">{member.companyName ?? "כל החברות"}</td>
                  <td data-label="כניסה אחרונה" className="muted">
                    {formatLastLogin(member.lastSignInAt)}
                  </td>
                  <td>
                    <RowMenu
                      label={`פעולות ל-${member.email}`}
                      items={[
                        { label: "קישור כניסה (וואטסאפ)", onSelect: () => setLinkFor(member) },
                        { label: "עריכה", onSelect: () => openForm(member) },
                        { label: "הסרה", onSelect: () => setRemoving(member) },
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
          title={editing === "new" ? "הוסף איש צוות" : `עריכת ${form.email}`}
          titleId="staff-form-title"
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
          {editing === "new" ? (
            <label className="field-label">
              מייל
              <input className="field" name="email" type="email" dir="ltr" required placeholder="name@company.co.il" />
            </label>
          ) : null}
          <label className="field-label">
            תפקיד
            <select className="field" value={role} onChange={(event) => setRole(event.target.value as StaffRole)}>
              <option value="developer">יזם — מנהל את הפרויקטים של החברה שלו</option>
              <option value="admin">אדמין — כל החברות וההרשאות</option>
            </select>
          </label>
          {role === "developer" ? (
            <label className="field-label">
              חברה
              <select className="field" name="company" required defaultValue={form.companyId ?? companies[0]?.id}>
                {companies.map((company) => (
                  <option key={company.id} value={company.id}>
                    {company.name}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
          {editing !== "new" && editing?.demo ? (
            <p className="muted" style={{ margin: 0, fontSize: ".85rem" }}>
              זה מייל הדגמה: התפקיד שנבחר בכניסה הבאה יחליף את מה שנשמר כאן.
            </p>
          ) : null}
        </Modal>
      ) : null}

      {linkFor ? (
        <LoginLinkModal title={`קישור כניסה אישי ל-${linkFor.email}`} create={() => createStaffLoginLink(linkFor.email)} onClose={() => setLinkFor(null)} />
      ) : null}

      {removing ? (
        <Modal
          title={`להסיר את ${removing.email}?`}
          titleId="staff-remove-title"
          onClose={() => setRemoving(null)}
          actions={
            <>
              <Button type="button" variant="ghost" onClick={() => setRemoving(null)}>
                ביטול
              </Button>
              <Button type="button" onClick={handleRemove} disabled={isSaving}>
                {isSaving ? "מסיר..." : "הסר"}
              </Button>
            </>
          }
        >
          <p className="muted" style={{ margin: 0 }}>
            הגישה למערכת תיחסם מיד, גם אם המשתמש/ת מחובר/ת עכשיו. אפשר להוסיף את המייל שוב בכל זמן.
          </p>
        </Modal>
      ) : null}
    </Card>
  );
}
