"use client";

import type { FormEvent } from "react";
import { useState } from "react";
import { ResidentTable, type ResidentTableRow } from "@/components/developer/ResidentTable";
import { Button, LinkButton } from "@/components/ui/Button";
import { FilterChips } from "@/components/ui/FilterChips";
import { Modal } from "@/components/ui/Modal";
import { Toast, useToast } from "@/components/ui/Toast";
import { addResident, setResidentSigned } from "@/lib/data/actions";
import type { ResidentRow } from "@/lib/mock/data";
import { useMockSession } from "@/lib/mock/session";

type StatusFilter = "all" | "signed" | "pending";

const statusOptions: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "הכל" },
  { value: "signed", label: "חתומים" },
  { value: "pending", label: "ממתינים" },
];

type BuildingOption = { id: string; address: string };

type ResidentDirectoryProps = {
  projectId: string;
  residents: ResidentRow[];
  buildings: BuildingOption[];
  initialBuilding?: string;
};

// Searchable resident list. Adds/edits go through server actions (Supabase) and update the list optimistically.
export function ResidentDirectory({ projectId, residents, buildings, initialBuilding = "all" }: ResidentDirectoryProps) {
  const { variant } = useMockSession();
  const isEmpty = variant === "empty";

  // Remount when the project changes or the dev-toolbar "empty" state flips, so the list resets.
  return (
    <DirectoryContent
      key={`${projectId}-${isEmpty ? "empty" : "seeded"}`}
      projectId={projectId}
      initialResidents={isEmpty ? [] : residents}
      buildings={buildings}
      initialBuilding={initialBuilding}
    />
  );
}

function DirectoryContent({
  projectId,
  initialResidents,
  buildings,
  initialBuilding,
}: {
  projectId: string;
  initialResidents: ResidentRow[];
  buildings: BuildingOption[];
  initialBuilding: string;
}) {
  const [residents, setResidents] = useState<ResidentTableRow[]>(initialResidents);
  const [isSaving, setIsSaving] = useState(false);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [building, setBuilding] = useState(initialBuilding);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const { toast, showToast } = useToast();

  const normalizedQuery = query.trim().replace(/-/g, "");
  const visibleResidents = residents.filter((resident) => {
    const matchesQuery =
      !normalizedQuery || resident.name.includes(normalizedQuery) || resident.phone.replace(/-/g, "").includes(normalizedQuery);
    const matchesStatus = status === "all" || (status === "signed" ? resident.signed : !resident.signed);
    const matchesBuilding = building === "all" || resident.building === building;
    return matchesQuery && matchesStatus && matchesBuilding;
  });
  const signedCount = residents.filter((resident) => resident.signed).length;

  async function handleAddResident(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const formData = new FormData(event.currentTarget);
    setIsSaving(true);
    const result = await addResident({
      name: String(formData.get("name") ?? ""),
      phone: String(formData.get("phone") ?? ""),
      email: String(formData.get("email") ?? ""),
      building: String(formData.get("building") ?? ""),
      apt: String(formData.get("apt") ?? ""),
      signed: false,
    }, projectId);
    setIsSaving(false);

    if (!result.ok) {
      showToast(result.error);
      return;
    }
    setResidents((current) => [result.resident, ...current]);
    setIsModalOpen(false);
    showToast(
      result.resident.email ? `${result.resident.name} נוסף/ה — אפשר להתחבר עם ${result.resident.email}` : `${result.resident.name} נוסף/ה`,
    );
  }

  async function handleToggleSigned(target: ResidentTableRow) {
    const signed = !target.signed;
    setResidents((current) => current.map((resident) => (resident === target ? { ...resident, signed } : resident)));
    const result = await setResidentSigned(target.phone, signed);
    if (!result.ok) {
      // Roll back the optimistic update.
      setResidents((current) => current.map((resident) => (resident.phone === target.phone ? { ...resident, signed: target.signed } : resident)));
      showToast(result.error);
    }
  }

  return (
    <div style={{ display: "grid", gap: 18 }}>
      <div className="directory-toolbar">
        <input
          className="field"
          type="search"
          placeholder="חיפוש לפי שם או טלפון"
          aria-label="חיפוש דייר"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <select className="field" aria-label="סינון לפי בניין" value={building} onChange={(event) => setBuilding(event.target.value)}>
          <option value="all">כל הבניינים</option>
          {buildings.map((item) => (
            <option key={item.id} value={item.address}>
              {item.address}
            </option>
          ))}
        </select>
        <Button type="button" onClick={() => setIsModalOpen(true)}>
          + הוסף דייר
        </Button>
      </div>

      <div className="row-between">
        <FilterChips label="סינון לפי סטטוס" options={statusOptions} value={status} onChange={setStatus} />
        <span className="muted">
          {visibleResidents.length} מתוך {residents.length} · {signedCount} חתומים
        </span>
      </div>

      {visibleResidents.length ? (
        <ResidentTable
          residents={visibleResidents}
          onToggleSigned={handleToggleSigned}
          onRemind={(resident) => showToast(`תזכורת לחתימה נשלחה ל${resident.name}`)}
        />
      ) : (
        <div className="empty-state">
          <span className="empty-icon" aria-hidden="true">
            ☺
          </span>
          <h2>{residents.length ? "לא נמצאו דיירים" : "עדיין אין דיירים בפרויקט"}</h2>
          <p className="muted">{residents.length ? "נסו לשנות את החיפוש או הסינון." : "הוסיפו דייר ראשון — הוא יקבל הזמנה אוטומטית."}</p>
        </div>
      )}

      <Toast message={toast} />

      {isModalOpen ? (
        <Modal
          title="הוסף דייר"
          titleId="new-resident-title"
          onClose={() => setIsModalOpen(false)}
          onSubmit={handleAddResident}
          actions={
            <>
              <Button type="button" variant="ghost" onClick={() => setIsModalOpen(false)}>
                ביטול
              </Button>
              {buildings.length ? (
                <Button type="submit" disabled={isSaving}>
                  {isSaving ? "שומר..." : "שמור"}
                </Button>
              ) : (
                <LinkButton href={`/developer/projects/${projectId}?tab=buildings`}>+ הוסף בניין</LinkButton>
              )}
            </>
          }
        >
          {buildings.length ? (
            <ResidentFields buildings={buildings} defaultBuilding={building === "all" ? buildings[0]?.address : building} />
          ) : (
            <p className="muted" style={{ margin: 0 }}>
              לפרויקט עוד אין בניינים. קודם מוסיפים בניין, ואז אפשר לשייך אליו דיירים.
            </p>
          )}
        </Modal>
      ) : null}
    </div>
  );
}

function ResidentFields({ buildings, defaultBuilding }: { buildings: BuildingOption[]; defaultBuilding?: string }) {
  return (
    <>
      <label className="field-label">
        שם
        <input className="field" name="name" required placeholder="שם מלא" />
      </label>
      <label className="field-label">
        טלפון
        <input className="field" name="phone" type="tel" dir="ltr" required pattern="05\d-?\d{7}" placeholder="050-0000000" />
      </label>
      <label className="field-label">
        מייל (לכניסה לפורטל)
        <input className="field" name="email" type="email" dir="ltr" autoComplete="off" placeholder="name@example.com" />
      </label>
      <div className="grid two-col" style={{ gap: 12 }}>
        <label className="field-label">
          בניין
          <select className="field" name="building" defaultValue={defaultBuilding}>
            {buildings.map((item) => (
              <option key={item.id} value={item.address}>
                {item.address}
              </option>
            ))}
          </select>
        </label>
        <label className="field-label">
          מספר דירה
          <input className="field" name="apt" required inputMode="numeric" placeholder="12" />
        </label>
      </div>
    </>
  );
}
