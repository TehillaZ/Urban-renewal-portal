"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import type { FormEvent } from "react";
import { useEffect, useState } from "react";
import { RowMenu } from "@/components/developer/ResidentTable";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Modal } from "@/components/ui/Modal";
import { Toast, useToast } from "@/components/ui/Toast";
import { apartmentTotals } from "@/lib/apartment/plan";
import type { ApartmentType } from "@/lib/apartment/types";
import { deleteCompletedProject, saveCompletedProject, type ShowcaseInput } from "@/lib/data/actions";
import type { CompletedProject } from "@/lib/mock/data";
import { BUCKETS, formatBytes } from "@/lib/storage/buckets";
import { uploadCompanyImage } from "@/lib/storage/upload";

type ShowcaseManagerProps = {
  companyId: string;
  projects: CompletedProject[];
  types: ApartmentType[];
};

// Developer screen for the company's completed projects: add/edit (facts, before/after images uploaded straight to
// Storage, an optional representative apartment from the standard types) and delete.
export function ShowcaseManager({ companyId, projects, types }: ShowcaseManagerProps) {
  const router = useRouter();
  // null = closed, "new" = adding, otherwise the project being edited.
  const [editing, setEditing] = useState<CompletedProject | "new" | null>(null);
  const [deleting, setDeleting] = useState<CompletedProject | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const { toast, showToast } = useToast();

  async function handleDelete() {
    if (!deleting) return;
    setIsDeleting(true);
    const result = await deleteCompletedProject(companyId, deleting.id);
    setIsDeleting(false);
    showToast(result.ok ? `${deleting.name} נמחק` : result.error);
    setDeleting(null);
    if (result.ok) router.refresh();
  }

  return (
    <div style={{ display: "grid", gap: 18 }}>
      <div className="row-between">
        <p className="muted" style={{ margin: 0 }}>
          הדיירים רואים את הפרויקטים האלה במסך &quot;פרויקטים קודמים&quot;: תמונות לפני ואחרי ודירה לדוגמה.
        </p>
        <Button type="button" onClick={() => setEditing("new")}>
          + פרויקט שהסתיים
        </Button>
      </div>

      {projects.length === 0 ? (
        <div className="empty-state">
          <span className="empty-icon" aria-hidden="true">
            ★
          </span>
          <h2>עדיין אין פרויקטים שהסתיימו</h2>
          <p className="muted">הוסיפו פרויקט עם תמונות לפני ואחרי — זה בונה אמון אצל הדיירים.</p>
        </div>
      ) : (
        <div className="grid three-col">
          {projects.map((project) => (
            <Card key={project.id}>
              <div className="showcase-thumbs">
                <Thumb src={project.beforeImageUrl} alt={`${project.name} — לפני`} label="לפני" />
                <Thumb src={project.afterImageUrl} alt={`${project.name} — אחרי`} label="אחרי" />
              </div>
              <div className="row-between" style={{ padding: "14px 18px 18px", alignItems: "start" }}>
                <div>
                  <h3 style={{ margin: 0 }}>{project.name}</h3>
                  <p className="muted" style={{ margin: "6px 0 0" }}>
                    {project.category} · {project.units} יח״ד · {project.duration}
                  </p>
                  {project.representativeApartment ? (
                    <p className="muted" style={{ margin: "4px 0 0", fontSize: ".85rem" }}>
                      ◰ דירה מייצגת · {apartmentTotals(project.representativeApartment.rooms).roomCount} חדרים
                    </p>
                  ) : null}
                </div>
                <RowMenu
                  label={`פעולות לפרויקט ${project.name}`}
                  items={[
                    { label: "עריכה", onSelect: () => setEditing(project) },
                    { label: "מחיקה", onSelect: () => setDeleting(project) },
                  ]}
                />
              </div>
            </Card>
          ))}
        </div>
      )}

      <Toast message={toast} />

      {editing ? (
        <ShowcaseForm
          companyId={companyId}
          project={editing === "new" ? null : editing}
          types={types}
          onClose={() => setEditing(null)}
          onSaved={(message) => {
            setEditing(null);
            showToast(message);
            router.refresh();
          }}
          onError={showToast}
        />
      ) : null}

      {deleting ? (
        <Modal
          title={`למחוק את ${deleting.name}?`}
          titleId="showcase-delete-title"
          onClose={() => setDeleting(null)}
          actions={
            <>
              <Button type="button" variant="ghost" onClick={() => setDeleting(null)}>
                ביטול
              </Button>
              <Button type="button" onClick={handleDelete} disabled={isDeleting}>
                {isDeleting ? "מוחק..." : "מחק"}
              </Button>
            </>
          }
        >
          <p className="muted" style={{ margin: 0 }}>
            הפרויקט והתמונות שהועלו לו יימחקו, והדיירים לא יראו אותו יותר. אי אפשר לבטל את הפעולה.
          </p>
        </Modal>
      ) : null}
    </div>
  );
}

function Thumb({ src, alt, label }: { src: string; alt: string; label: string }) {
  return (
    <div className="showcase-thumb">
      <Image src={src} alt={alt} fill unoptimized={src.endsWith(".svg") || src.startsWith("blob:")} sizes="200px" />
      <span>{label}</span>
    </div>
  );
}

type ShowcaseFormProps = {
  companyId: string;
  project: CompletedProject | null;
  types: ApartmentType[];
  onClose: () => void;
  onSaved: (message: string) => void;
  onError: (message: string) => void;
};

function ShowcaseForm({ companyId, project, types, onClose, onSaved, onError }: ShowcaseFormProps) {
  const [beforeFile, setBeforeFile] = useState<File | null>(null);
  const [afterFile, setAfterFile] = useState<File | null>(null);
  const beforePreview = usePreview(beforeFile);
  const afterPreview = usePreview(afterFile);
  const [status, setStatus] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    if (!project && (!beforeFile || !afterFile)) return onError("יש לבחור תמונת לפני ותמונת אחרי");

    const paths: { beforePath?: string; afterPath?: string } = {};
    for (const [key, file, label] of [
      ["beforePath", beforeFile, "לפני"],
      ["afterPath", afterFile, "אחרי"],
    ] as const) {
      if (!file) continue;
      setStatus(`מעלה תמונת ${label}...`);
      const upload = await uploadCompanyImage(companyId, file);
      if (!upload.ok) return fail(upload.error);
      paths[key] = upload.path;
    }

    setStatus("שומר...");
    const input: ShowcaseInput = {
      name: String(formData.get("name") ?? ""),
      category: String(formData.get("category")) as ShowcaseInput["category"],
      duration: String(formData.get("duration") ?? ""),
      units: Number(formData.get("units")),
      typeId: String(formData.get("typeId") ?? "") || null,
      ...paths,
    };
    const result = await saveCompletedProject(companyId, project?.id ?? null, input);
    if (!result.ok) return fail(result.error);
    setStatus("");
    onSaved(project ? "הפרויקט עודכן" : `${input.name.trim()} נוסף`);
  }

  function fail(message: string) {
    setStatus("");
    onError(message);
  }

  const imageHint = `תמונה עד ${formatBytes(BUCKETS.images.maxBytes)}`;

  return (
    <Modal
      title={project ? `עריכת ${project.name}` : "פרויקט שהסתיים"}
      titleId="showcase-form-title"
      size="wide"
      onClose={onClose}
      onSubmit={handleSubmit}
      actions={
        <>
          <Button type="button" variant="ghost" onClick={onClose}>
            ביטול
          </Button>
          <Button type="submit" disabled={Boolean(status)}>
            {status || "שמור"}
          </Button>
        </>
      }
    >
      <div className="grid two-col" style={{ gap: 12 }}>
        <label className="field-label">
          שם הפרויקט
          <input className="field" name="name" required minLength={2} maxLength={80} defaultValue={project?.name} placeholder="לדוגמה: שכונת הרימון" />
        </label>
        <label className="field-label">
          סוג
          <select className="field" name="category" defaultValue={project?.category ?? "מגורים"}>
            <option value="מגורים">מגורים</option>
            <option value="מסחרי">מסחרי</option>
          </select>
        </label>
        <label className="field-label">
          משך ביצוע
          <input className="field" name="duration" required maxLength={40} defaultValue={project?.duration} placeholder="לדוגמה: 36 חודשים" />
        </label>
        <label className="field-label">
          יחידות דיור
          <input className="field" name="units" type="number" required min={1} max={10000} defaultValue={project?.units} />
        </label>
      </div>

      <div className="grid two-col" style={{ gap: 12 }}>
        {[
          { label: "לפני", file: beforeFile, setFile: setBeforeFile, preview: beforePreview ?? project?.beforeImageUrl },
          { label: "אחרי", file: afterFile, setFile: setAfterFile, preview: afterPreview ?? project?.afterImageUrl },
        ].map((image) => (
          <div key={image.label} className="field-label">
            תמונת {image.label}
            {image.preview ? <Thumb src={image.preview} alt={`תצוגה מקדימה — ${image.label}`} label={image.label} /> : null}
            <input
              className="field"
              type="file"
              accept={BUCKETS.images.accept}
              aria-label={`העלאת תמונת ${image.label}`}
              onChange={(event) => image.setFile(event.target.files?.[0] ?? null)}
            />
            <span className="muted" style={{ fontSize: ".8rem" }}>
              {project && !image.file ? `${imageHint} — קובץ חדש יחליף את הקיימת` : imageHint}
            </span>
          </div>
        ))}
      </div>

      <label className="field-label">
        דירה מייצגת (לא חובה)
        <select className="field" name="typeId" defaultValue={project?.representativeTypeId ?? ""}>
          <option value="">בלי דירה מייצגת</option>
          {types.map((type) => (
            <option key={type.id} value={type.id}>
              {type.name}
            </option>
          ))}
        </select>
        <span className="muted" style={{ fontSize: ".8rem" }}>
          הדיירים יוכלו לראות את התוכנית ולסייר בה בתלת-ממד, כדוגמה לדירה בפרויקט.
        </span>
      </label>
    </Modal>
  );
}

/** A temporary browser URL to preview a picked file. */
function usePreview(file: File | null) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!file) {
      setUrl(null);
      return;
    }
    const objectUrl = URL.createObjectURL(file);
    setUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [file]);
  return url;
}
