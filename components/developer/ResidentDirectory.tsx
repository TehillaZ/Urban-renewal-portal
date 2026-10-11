"use client";

import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { ApartmentSetupModal } from "@/components/developer/ApartmentSetupModal";
import { ResidentTable, type ResidentTableRow } from "@/components/developer/ResidentTable";
import { Button, LinkButton } from "@/components/ui/Button";
import { FilterChips } from "@/components/ui/FilterChips";
import { Modal } from "@/components/ui/Modal";
import { LoginLinkModal } from "@/components/ui/LoginLinkModal";
import { Toast, useToast } from "@/components/ui/Toast";
import { useSyncedState } from "@/components/ui/useSyncedState";
import {
  addResident,
  createResidentLoginLink,
  deleteResident,
  remindResidentToSign,
  resendResidentInvite,
  setResidentArchived,
  setResidentSigned,
  updateResident,
} from "@/lib/data/actions";
import type { ResidentRow } from "@/lib/mock/data";
import { useMockSession } from "@/lib/mock/session";

type StatusFilter = "all" | "signed" | "pending" | "archived";

const statusOptions: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "הכל" },
  { value: "signed", label: "חתומים" },
  { value: "pending", label: "ממתינים" },
  { value: "archived", label: "ארכיון" },
];

type Dialog =
  | { kind: "add" }
  | { kind: "edit"; resident: ResidentTableRow }
  | { kind: "remove"; resident: ResidentTableRow }
  | { kind: "apartment"; resident: ResidentTableRow }
  | { kind: "login-link"; resident: ResidentTableRow }
  | null;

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
  const router = useRouter();
  const [residents, setResidents] = useSyncedState<ResidentTableRow[]>(initialResidents);
  const [isSaving, setIsSaving] = useState(false);
  // A failed save stays visible inside the dialog (a toast is too easy to miss) until a field changes.
  const [formError, setFormError] = useState("");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [building, setBuilding] = useState(initialBuilding);
  const [dialog, setDialog] = useState<Dialog>(null);
  const closeDialog = useCallback(() => setDialog(null), []);
  // A new dialog starts without the previous one's error.
  useEffect(() => setFormError(""), [dialog]);
  const { toast, showToast } = useToast();

  // Archived residents only show under the "archive" filter and are left out of the counts.
  const activeResidents = residents.filter((resident) => !resident.archived);
  const normalizedQuery = query.trim().replace(/-/g, "");
  const visibleResidents = residents.filter((resident) => {
    const matchesQuery =
      !normalizedQuery || resident.name.includes(normalizedQuery) || resident.phone.replace(/-/g, "").includes(normalizedQuery);
    const matchesStatus =
      status === "archived"
        ? resident.archived
        : !resident.archived && (status === "all" || (status === "signed" ? resident.signed : !resident.signed));
    const matchesBuilding = building === "all" || resident.building === building;
    return matchesQuery && matchesStatus && matchesBuilding;
  });
  const signedCount = activeResidents.filter((resident) => resident.signed).length;

  function updateRow(id: string, change: Partial<ResidentTableRow>) {
    setResidents((current) => current.map((resident) => (resident.id === id ? { ...resident, ...change } : resident)));
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!dialog || (dialog.kind !== "add" && dialog.kind !== "edit")) return;

    const formData = new FormData(event.currentTarget);
    const input = {
      name: String(formData.get("name") ?? ""),
      phone: String(formData.get("phone") ?? ""),
      email: String(formData.get("email") ?? ""),
      building: String(formData.get("building") ?? ""),
      apt: String(formData.get("apt") ?? ""),
    };
    setIsSaving(true);
    if (dialog.kind === "add") {
      const result = await addResident(input, projectId);
      setIsSaving(false);
      if (!result.ok) {
        setFormError(result.error);
        return;
      }
      setResidents((current) => [result.resident, ...current]);
      showToast(
        result.resident.email ? `${result.resident.name} נוסף/ה — אפשר להתחבר עם ${result.resident.email}` : `${result.resident.name} נוסף/ה`,
      );
    } else {
      const result = await updateResident(dialog.resident.id, input, projectId);
      setIsSaving(false);
      if (!result.ok) {
        setFormError(result.error);
        return;
      }
      updateRow(dialog.resident.id, result.resident);
      showToast(`הפרטים של ${result.resident.name} עודכנו`);
    }
    setDialog(null);
    router.refresh();
  }

  // Never signed → delete. Signed → archive (the signature is kept).
  async function handleRemove() {
    if (dialog?.kind !== "remove") return;
    const { resident } = dialog;
    setIsSaving(true);
    const result = resident.signed ? await setResidentArchived(resident.id, true) : await deleteResident(resident.id);
    setIsSaving(false);
    setDialog(null);
    if (!result.ok) {
      showToast(result.error);
      return;
    }
    if (resident.signed) {
      updateRow(resident.id, { archived: true });
      showToast(`${resident.name} הועבר/ה לארכיון`);
    } else {
      setResidents((current) => current.filter((item) => item.id !== resident.id));
      showToast(`${resident.name} נמחק/ה`);
    }
    router.refresh();
  }

  async function handleRestore(target: ResidentTableRow) {
    const result = await setResidentArchived(target.id, false);
    if (!result.ok) {
      showToast(result.error);
      return;
    }
    updateRow(target.id, { archived: false });
    showToast(`${target.name} הוחזר/ה מהארכיון`);
    router.refresh();
  }

  async function handleToggleSigned(target: ResidentTableRow) {
    const signed = !target.signed;
    updateRow(target.id, { signed });
    const result = await setResidentSigned(target.id, signed);
    if (!result.ok) {
      // Roll back the optimistic update.
      updateRow(target.id, { signed: target.signed });
      showToast(result.error);
      return;
    }
    router.refresh();
  }

  const editing = dialog?.kind === "edit" ? dialog.resident : null;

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
        <Button type="button" onClick={() => setDialog({ kind: "add" })}>
          + הוסף דייר
        </Button>
      </div>

      <div className="row-between">
        <FilterChips label="סינון לפי סטטוס" options={statusOptions} value={status} onChange={setStatus} />
        <span className="muted">
          {status === "archived"
            ? `${visibleResidents.length} בארכיון`
            : `${visibleResidents.length} מתוך ${activeResidents.length} · ${signedCount} חתומים`}
        </span>
      </div>

      {visibleResidents.length ? (
        <ResidentTable
          residents={visibleResidents}
          onEdit={(resident) => setDialog({ kind: "edit", resident })}
          onApartment={(resident) => setDialog({ kind: "apartment", resident })}
          onRemove={(resident) => setDialog({ kind: "remove", resident })}
          onRestore={handleRestore}
          onToggleSigned={handleToggleSigned}
          onRemind={async (resident) => {
            const result = await remindResidentToSign(resident.id);
            showToast(result.ok ? result.message : result.error);
          }}
          onLoginLink={(resident) => setDialog({ kind: "login-link", resident })}
          onInvite={async (resident) => {
            const result = await resendResidentInvite(resident.id);
            showToast(result.ok ? result.message : result.error);
          }}
        />
      ) : (
        <div className="empty-state">
          <span className="empty-icon" aria-hidden="true">
            ☺
          </span>
          <h2>{status === "archived" ? "הארכיון ריק" : activeResidents.length ? "לא נמצאו דיירים" : "עדיין אין דיירים בפרויקט"}</h2>
          <p className="muted">
            {status === "archived"
              ? "דיירים שחתמו והוסרו מהרשימה נשמרים כאן."
              : activeResidents.length
                ? "נסו לשנות את החיפוש או הסינון."
                : "הוסיפו דייר ראשון. דייר עם מייל מקבל הזמנה לפורטל."}
          </p>
        </div>
      )}

      <Toast message={toast} />

      {dialog?.kind === "add" || dialog?.kind === "edit" ? (
        <Modal
          title={editing ? `עריכת ${editing.name}` : "הוסף דייר"}
          titleId="resident-form-title"
          onClose={() => setDialog(null)}
          onSubmit={handleSave}
          actions={
            <>
              <Button type="button" variant="ghost" onClick={() => setDialog(null)}>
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
            <div style={{ display: "grid", gap: 16 }} onChange={() => setFormError("")}>
              <ResidentFields
                buildings={buildings}
                resident={editing ?? undefined}
                defaultBuilding={editing?.building ?? (building === "all" ? buildings[0]?.address : building)}
              />
              {formError ? (
                <p role="alert" className="form-error" style={{ margin: 0 }}>
                  {formError}
                </p>
              ) : null}
            </div>
          ) : (
            <p className="muted" style={{ margin: 0 }}>
              לפרויקט עוד אין בניינים. קודם מוסיפים בניין, ואז אפשר לשייך אליו דיירים.
            </p>
          )}
        </Modal>
      ) : null}

      {dialog?.kind === "login-link" ? (
        <LoginLinkModal
          title={`קישור כניסה אישי ל${dialog.resident.name}`}
          create={() => createResidentLoginLink(dialog.resident.id)}
          onClose={closeDialog}
        />
      ) : null}

      {dialog?.kind === "apartment" ? (
        <ApartmentSetupModal
          projectId={projectId}
          resident={dialog.resident}
          onClose={closeDialog}
          onError={showToast}
          onSaved={() => {
            updateRow(dialog.resident.id, { hasApartment: true });
            showToast(`הדירה העתידית של ${dialog.resident.name} נשמרה`);
            setDialog(null);
            router.refresh();
          }}
        />
      ) : null}

      {dialog?.kind === "remove" ? (
        <Modal
          title={dialog.resident.signed ? `להעביר את ${dialog.resident.name} לארכיון?` : `למחוק את ${dialog.resident.name}?`}
          titleId="resident-remove-title"
          onClose={() => setDialog(null)}
          actions={
            <>
              <Button type="button" variant="ghost" onClick={() => setDialog(null)}>
                ביטול
              </Button>
              <Button type="button" onClick={handleRemove} disabled={isSaving}>
                {isSaving ? "רגע..." : dialog.resident.signed ? "העבר לארכיון" : "מחק"}
              </Button>
            </>
          }
        >
          <p className="muted" style={{ margin: 0 }}>
            {dialog.resident.signed
              ? "הדייר חתם, ולכן אי אפשר למחוק אותו — החתימה נשמרת לתיעוד. בארכיון הוא לא יופיע ברשימות, לא ייספר באחוז החתימות ולא יוכל להיכנס לפורטל. אפשר לשחזר בכל עת."
              : "הדייר לא חתם ויימחק מהפרויקט לגמרי. אי אפשר לבטל את הפעולה."}
          </p>
        </Modal>
      ) : null}
    </div>
  );
}

function ResidentFields({
  buildings,
  resident,
  defaultBuilding,
}: {
  buildings: BuildingOption[];
  resident?: ResidentTableRow;
  defaultBuilding?: string;
}) {
  return (
    <>
      <label className="field-label">
        שם
        <input className="field" name="name" required minLength={2} maxLength={80} defaultValue={resident?.name} placeholder="שם מלא" />
      </label>
      <label className="field-label">
        טלפון
        <input className="field" name="phone" type="tel" dir="ltr" required pattern="05\d-?\d{7}" defaultValue={resident?.phone} placeholder="050-0000000" />
      </label>
      <label className="field-label">
        מייל (לכניסה לפורטל)
        <input className="field" name="email" type="email" dir="ltr" autoComplete="off" defaultValue={resident?.email} placeholder="name@example.com" />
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
          <input className="field" name="apt" required inputMode="numeric" defaultValue={resident?.apt} placeholder="12" />
        </label>
      </div>
    </>
  );
}
