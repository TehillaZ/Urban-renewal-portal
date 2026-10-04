"use client";

import type { FormEvent } from "react";
import { useState } from "react";
import { ResidentTable, type ResidentTableRow } from "@/components/developer/ResidentTable";
import { Button } from "@/components/ui/Button";
import { FilterChips } from "@/components/ui/FilterChips";
import { Modal } from "@/components/ui/Modal";
import { Toast, useToast } from "@/components/ui/Toast";
import { mockBuildings, mockResidentsTable } from "@/lib/mock/data";
import { useMockSession } from "@/lib/mock/session";

type StatusFilter = "all" | "signed" | "pending";

const statusOptions: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "הכל" },
  { value: "signed", label: "חתומים" },
  { value: "pending", label: "ממתינים" },
];

type ResidentDirectoryProps = {
  initialBuilding?: string;
};

// Searchable resident list with local-state add/edit. UI-6: back with Supabase residents + users.
export function ResidentDirectory({ initialBuilding = "all" }: ResidentDirectoryProps) {
  const { variant } = useMockSession();
  const isEmpty = variant === "empty";

  // Remount when the dev-toolbar "empty" state flips, so the list resets.
  return <DirectoryContent key={isEmpty ? "empty" : "seeded"} initialBuilding={initialBuilding} isEmpty={isEmpty} />;
}

function DirectoryContent({ initialBuilding, isEmpty }: { initialBuilding: string; isEmpty: boolean }) {
  const [residents, setResidents] = useState<ResidentTableRow[]>(isEmpty ? [] : mockResidentsTable);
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

  function handleAddResident(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const formData = new FormData(event.currentTarget);
    const resident: ResidentTableRow = {
      name: String(formData.get("name") ?? "").trim(),
      phone: String(formData.get("phone") ?? "").trim(),
      building: String(formData.get("building") ?? ""),
      apt: String(formData.get("apt") ?? "").trim(),
      signed: false,
    };

    setResidents((current) => [resident, ...current]);
    setIsModalOpen(false);
    showToast(`${resident.name} נוסף/ה — נשלחה הזמנה ב-SMS ובמייל`);
  }

  function handleToggleSigned(target: ResidentTableRow) {
    setResidents((current) => current.map((resident) => (resident === target ? { ...resident, signed: !resident.signed } : resident)));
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
          {mockBuildings.map((item) => (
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
              <Button type="submit">שמור ושלח הזמנה</Button>
            </>
          }
        >
          <label className="field-label">
            שם
            <input className="field" name="name" required placeholder="שם מלא" />
          </label>
          <label className="field-label">
            טלפון
            <input className="field" name="phone" type="tel" dir="ltr" required pattern="05\d-?\d{7}" placeholder="050-0000000" />
          </label>
          <div className="grid two-col" style={{ gap: 12 }}>
            <label className="field-label">
              בניין
              <select className="field" name="building" defaultValue={building === "all" ? mockBuildings[0].address : building}>
                {mockBuildings.map((item) => (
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
        </Modal>
      ) : null}
    </div>
  );
}
