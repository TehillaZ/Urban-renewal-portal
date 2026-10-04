"use client";

import type { ChangeEvent, DragEvent } from "react";
import { useRef, useState } from "react";
import { DeveloperLayout } from "@/components/developer/DeveloperLayout";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Toast, useToast } from "@/components/ui/Toast";
import type { DocumentItem } from "@/lib/mock/data";

const MAX_BYTES = 10 * 1024 * 1024;

type UploadedDocument = {
  id: string;
  title: string;
  description: string;
  kind: "agreement" | "info" | "plan";
  sizeLabel?: string;
};

function formatSize(bytes: number) {
  return bytes > 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)}MB` : `${Math.max(1, Math.round(bytes / 1024))}KB`;
}

export function DeveloperDocumentsView({ documents: initialDocuments, projectName }: { documents: DocumentItem[]; projectName: string }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragActive, setIsDragActive] = useState(false);
  const [error, setError] = useState("");
  const [documents, setDocuments] = useState<UploadedDocument[]>(
    initialDocuments.map((document) => ({ id: document.id, title: document.title, description: document.description, kind: document.type })),
  );
  const { toast, showToast } = useToast();

  // UI-6: upload to the Supabase "documents" bucket and insert a documents row.
  function addFiles(fileList: FileList | null) {
    const files = Array.from(fileList ?? []);
    const rejected = files.filter((file) => file.type !== "application/pdf" || file.size > MAX_BYTES);
    const accepted = files.filter((file) => !rejected.includes(file));

    setError(rejected.length ? `${rejected.map((file) => file.name).join(", ")} — רק קבצי PDF עד 10MB` : "");

    if (!accepted.length) {
      return;
    }

    setDocuments((current) => [
      ...accepted.map((file, index) => ({
        id: `upload-${Date.now()}-${index}`,
        title: file.name.replace(/\.pdf$/i, ""),
        description: "הועלה עכשיו · ממתין להוספת הסבר לדייר",
        kind: "info" as const,
        sizeLabel: formatSize(file.size),
      })),
      ...current,
    ]);
    showToast(accepted.length === 1 ? "המסמך הועלה בהצלחה" : `${accepted.length} מסמכים הועלו בהצלחה`);
  }

  function handleDragOver(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragActive(true);
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragActive(false);
    addFiles(event.dataTransfer.files);
  }

  function handleFileInput(event: ChangeEvent<HTMLInputElement>) {
    addFiles(event.target.files);
    event.target.value = "";
  }

  return (
    <DeveloperLayout title={`מסמכים — ${projectName}`}>
      <div style={{ display: "grid", gap: 22 }}>
        <Card>
          <div
            className={`upload-zone ${isDragActive ? "active" : ""}`}
            onDragOver={handleDragOver}
            onDragLeave={() => setIsDragActive(false)}
            onDrop={handleDrop}
          >
            <div>
              <span className="empty-icon" aria-hidden="true">
                ⇪
              </span>
              <h2>גרור קבצים לכאן או בחר קובץ</h2>
              <p className="muted">PDF בלבד, עד 10MB לקובץ.</p>
              <input ref={inputRef} type="file" accept="application/pdf" multiple hidden onChange={handleFileInput} />
              <Button type="button" variant="secondary" onClick={() => inputRef.current?.click()}>
                בחר קובץ
              </Button>
              {error ? (
                <p role="alert" className="form-error" style={{ marginTop: 14 }}>
                  {error}
                </p>
              ) : null}
            </div>
          </div>
        </Card>

        <Card>
          <div style={{ display: "grid", gap: 14, padding: 24 }}>
            <h2 style={{ margin: 0 }}>מסמכים שהועלו ({documents.length})</h2>
            {documents.map((document) => (
              <div key={document.id} className="card document-row">
                <div>
                  <strong>{document.title}</strong>
                  <p className="muted" style={{ marginBottom: 0 }}>
                    {document.description}
                    {document.sizeLabel ? ` · ${document.sizeLabel}` : ""}
                  </p>
                </div>
                {document.kind === "agreement" ? <Badge tone="warning">לחתימה</Badge> : <Badge>{document.kind === "plan" ? "תוכנית" : "מידע"}</Badge>}
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Toast message={toast} />
    </DeveloperLayout>
  );
}
