"use client";

import { useRouter } from "next/navigation";
import type { FormEvent } from "react";
import { useState } from "react";
import { RowMenu } from "@/components/developer/ResidentTable";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { Toast, useToast } from "@/components/ui/Toast";
import { useSyncedState } from "@/components/ui/useSyncedState";
import { addBuilding, deleteBuilding, updateBuilding } from "@/lib/data/actions";
import { BUILDING_STATUSES, MAX_FLOORS, buildingStatusLabel, type BuildingStatus } from "@/lib/data/buildingStatus";
import type { BuildingStats } from "@/lib/data/types";

type BuildingManagerProps = {
  projectId: string;
  buildings: BuildingStats[];
};

// "Buildings" tab of a project: list with status and signing progress; add, edit and delete (empty buildings only).
export function BuildingManager({ projectId, buildings: initialBuildings }: BuildingManagerProps) {
  const router = useRouter();
  const [buildings, setBuildings] = useSyncedState(initialBuildings);
  // null = closed, "new" = adding, otherwise the building being edited.
  const [editing, setEditing] = useState<BuildingStats | "new" | null>(null);
  const [deleting, setDeleting] = useState<BuildingStats | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const { toast, showToast } = useToast();

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const input = {
      address: String(formData.get("address") ?? "").trim(),
      floors: Number(formData.get("floors")),
      status: String(formData.get("status")) as BuildingStatus,
    };

    setIsSaving(true);
    if (editing === "new") {
      const result = await addBuilding(projectId, input);
      setIsSaving(false);
      if (!result.ok) {
        showToast(result.error);
        return;
      }
      setBuildings((current) => [...current, { id: result.buildingId, ...input, residents: 0, signed: 0 }]);
      showToast(`הבניין ${input.address} נוסף`);
    } else {
      const editedId = editing!.id;
      const result = await updateBuilding(editedId, input);
      setIsSaving(false);
      if (!result.ok) {
        showToast(result.error);
        return;
      }
      setBuildings((current) => current.map((item) => (item.id === editedId ? { ...item, ...input } : item)));
      showToast("הבניין עודכן");
    }
    setEditing(null);
    // Other screens (resident form, dashboard) list the buildings too.
    router.refresh();
  }

  async function handleDelete() {
    if (!deleting) return;
    setIsSaving(true);
    const result = await deleteBuilding(deleting.id);
    setIsSaving(false);
    if (!result.ok) {
      showToast(result.error);
      setDeleting(null);
      return;
    }
    setBuildings((current) => current.filter((item) => item.id !== deleting.id));
    showToast(`הבניין ${deleting.address} נמחק`);
    setDeleting(null);
    router.refresh();
  }

  const form = editing === "new" ? { address: "", floors: 4, status: "occupied" as BuildingStatus } : editing;

  return (
    <div style={{ display: "grid", gap: 14 }}>
      <div className="row-between">
        <h2 style={{ margin: 0 }}>בניינים ({buildings.length})</h2>
        <Button type="button" onClick={() => setEditing("new")}>
          + הוסף בניין
        </Button>
      </div>

      {buildings.length === 0 ? (
        <div className="empty-state">
          <span className="empty-icon" aria-hidden="true">
            ▥
          </span>
          <h2>עדיין אין בניינים בפרויקט</h2>
          <p className="muted">הוסיפו בניין, ואחר כך את הדיירים שלו.</p>
        </div>
      ) : (
        <div className="table-wrap">
          <table className="stack-table">
            <thead>
              <tr>
                <th>כתובת</th>
                <th>קומות</th>
                <th>סטטוס</th>
                <th>דיירים</th>
                <th>חתימות</th>
                <th>
                  <span className="visually-hidden">פעולות</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {buildings.map((building) => {
                const percentage = building.residents ? Math.round((building.signed / building.residents) * 100) : 0;
                return (
                  <tr key={building.id}>
                    <td data-label="כתובת">{building.address}</td>
                    <td data-label="קומות">{building.floors}</td>
                    <td data-label="סטטוס">
                      <Badge>{buildingStatusLabel(building.status)}</Badge>
                    </td>
                    <td data-label="דיירים">{building.residents}</td>
                    <td data-label="חתימות" style={{ minWidth: 160 }}>
                      <ProgressBar value={percentage} label={`${building.signed}/${building.residents} · ${percentage}%`} />
                    </td>
                    <td>
                      <RowMenu
                        label={`פעולות לבניין ${building.address}`}
                        items={[
                          { label: "עריכה", onSelect: () => setEditing(building) },
                          { label: "מחיקה", onSelect: () => setDeleting(building) },
                        ]}
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <Toast message={toast} />

      {form ? (
        <Modal
          title={editing === "new" ? "הוסף בניין" : `עריכת ${form.address}`}
          titleId="building-form-title"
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
            כתובת
            <input className="field" name="address" required minLength={2} maxLength={80} defaultValue={form.address} placeholder="לדוגמה: הרצל 15" />
          </label>
          <div className="grid two-col" style={{ gap: 12 }}>
            <label className="field-label">
              קומות
              <input className="field" name="floors" type="number" required min={1} max={MAX_FLOORS} defaultValue={form.floors} />
            </label>
            <label className="field-label">
              סטטוס
              <select className="field" name="status" defaultValue={form.status}>
                {BUILDING_STATUSES.map((status) => (
                  <option key={status.value} value={status.value}>
                    {status.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </Modal>
      ) : null}

      {deleting ? (
        <Modal
          title={`למחוק את ${deleting.address}?`}
          titleId="building-delete-title"
          onClose={() => setDeleting(null)}
          actions={
            <>
              <Button type="button" variant="ghost" onClick={() => setDeleting(null)}>
                ביטול
              </Button>
              <Button type="button" onClick={handleDelete} disabled={isSaving}>
                {isSaving ? "מוחק..." : "מחק"}
              </Button>
            </>
          }
        >
          <p className="muted" style={{ margin: 0 }}>
            {deleting.residents
              ? `בבניין רשומים ${deleting.residents} דיירים. אפשר למחוק רק בניין ריק — קודם יש להעביר או למחוק את הדיירים.`
              : "הבניין יימחק מהפרויקט. אי אפשר לבטל את הפעולה."}
          </p>
        </Modal>
      ) : null}
    </div>
  );
}
