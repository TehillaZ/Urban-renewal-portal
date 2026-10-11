"use client";

import { useRouter } from "next/navigation";
import type { FormEvent } from "react";
import { useState } from "react";
import { DeveloperLayout } from "@/components/developer/DeveloperLayout";
import { RowMenu } from "@/components/developer/ResidentTable";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Modal } from "@/components/ui/Modal";
import { Toast, useToast } from "@/components/ui/Toast";
import { useSyncedState } from "@/components/ui/useSyncedState";
import { createDocument, deleteDocument, updateDocument } from "@/lib/data/actions";
import { DOCUMENT_LIMITS, DOCUMENT_TYPES, documentTypeLabel } from "@/lib/data/documentTypes";
import type { DocumentItem, DocumentSection } from "@/lib/mock/data";

type DeveloperDocumentsViewProps = {
  projectId: string;
  projectName: string;
  documents: DocumentItem[];
};

// Documents are written here as text (title, type, a plain explanation and sections) — no PDF files (PLAN.md decision 7).
export function DeveloperDocumentsView({ projectId, projectName, documents: initialDocuments }: DeveloperDocumentsViewProps) {
  const router = useRouter();
  const [documents, setDocuments] = useSyncedState(initialDocuments);
  // null = closed, "new" = writing a new document, otherwise the document being edited.
  const [editing, setEditing] = useState<DocumentItem | "new" | null>(null);
  const [deleting, setDeleting] = useState<DocumentItem | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const { toast, showToast } = useToast();

  async function handleSave(input: Omit<DocumentItem, "id">) {
    setIsSaving(true);
    const result = editing === "new" ? await createDocument(projectId, input) : await updateDocument(editing!.id, projectId, input);
    setIsSaving(false);
    if (!result.ok) {
      showToast(result.error);
      return;
    }
    const saved = result.document;
    setDocuments((current) =>
      editing === "new" ? [...current, saved] : current.map((document) => (document.id === saved.id ? saved : document)),
    );
    showToast(editing === "new" ? `המסמך "${saved.title}" נוסף` : "המסמך עודכן");
    setEditing(null);
    router.refresh();
  }

  async function handleDelete() {
    if (!deleting) return;
    setIsSaving(true);
    const result = await deleteDocument(deleting.id);
    setIsSaving(false);
    setDeleting(null);
    if (!result.ok) {
      showToast(result.error);
      return;
    }
    setDocuments((current) => current.filter((document) => document.id !== deleting.id));
    showToast(`המסמך "${deleting.title}" נמחק`);
    router.refresh();
  }

  return (
    <DeveloperLayout title={`מסמכים — ${projectName}`} action={<Button onClick={() => setEditing("new")}>+ מסמך חדש</Button>}>
      <Card>
        <div style={{ display: "grid", gap: 14, padding: 24 }}>
          <h2 style={{ margin: 0 }}>מסמכי הפרויקט ({documents.length})</h2>
          {documents.length === 0 ? (
            <div className="empty-state">
              <span className="empty-icon" aria-hidden="true">
                ▤
              </span>
              <h2>עדיין אין מסמכים</h2>
              <p className="muted">כתבו את ההסכם ומסמכי המידע לדיירים — הם יראו אותם בפורטל האישי.</p>
            </div>
          ) : (
            documents.map((document) => (
              <div key={document.id} className="card document-row">
                <div>
                  <strong>{document.title}</strong>
                  <p className="muted" style={{ marginBottom: 0 }}>
                    {document.description || "ללא הסבר"} · {document.content.length} סעיפים
                  </p>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  {document.requiresSignature ? <Badge tone="warning">לחתימה</Badge> : null}
                  <Badge>{documentTypeLabel(document.type)}</Badge>
                  <RowMenu
                    label={`פעולות למסמך ${document.title}`}
                    items={[
                      { label: "עריכה", onSelect: () => setEditing(document) },
                      { label: "מחיקה", onSelect: () => setDeleting(document) },
                    ]}
                  />
                </div>
              </div>
            ))
          )}
        </div>
      </Card>

      <Toast message={toast} />

      {editing ? (
        <DocumentEditor
          document={editing === "new" ? null : editing}
          isSaving={isSaving}
          onSave={handleSave}
          onClose={() => setEditing(null)}
        />
      ) : null}

      {deleting ? (
        <Modal
          title={`למחוק את "${deleting.title}"?`}
          titleId="document-delete-title"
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
            המסמך יוסר מהפורטל של כל הדיירים. מסמך שדיירים כבר חתמו עליו אי אפשר למחוק — רק לערוך.
          </p>
        </Modal>
      ) : null}
    </DeveloperLayout>
  );
}

type EditableSection = DocumentSection & { key: number };

function DocumentEditor({
  document,
  isSaving,
  onSave,
  onClose,
}: {
  document: DocumentItem | null;
  isSaving: boolean;
  onSave: (input: Omit<DocumentItem, "id">) => void;
  onClose: () => void;
}) {
  const [type, setType] = useState<DocumentItem["type"]>(document?.type ?? "info");
  const [requiresSignature, setRequiresSignature] = useState(document?.requiresSignature ?? false);
  const [sections, setSections] = useState<EditableSection[]>(() =>
    (document?.content.length ? document.content : [{ title: "", body: "" }]).map((section, index) => ({ ...section, key: index })),
  );

  function changeSection(key: number, change: Partial<DocumentSection>) {
    setSections((current) => current.map((section) => (section.key === key ? { ...section, ...change } : section)));
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    onSave({
      title: String(formData.get("title") ?? ""),
      type,
      description: String(formData.get("description") ?? ""),
      requiresSignature,
      content: sections.map(({ title, body }) => ({ title, body })),
    });
  }

  return (
    <Modal
      title={document ? `עריכת "${document.title}"` : "מסמך חדש"}
      titleId="document-editor-title"
      size="wide"
      onClose={onClose}
      onSubmit={handleSubmit}
      actions={
        <>
          <Button type="button" variant="ghost" onClick={onClose}>
            ביטול
          </Button>
          <Button type="submit" disabled={isSaving}>
            {isSaving ? "שומר..." : "שמור"}
          </Button>
        </>
      }
    >
      <div className="grid two-col" style={{ gap: 12 }}>
        <label className="field-label">
          כותרת
          <input className="field" name="title" required minLength={2} maxLength={DOCUMENT_LIMITS.title} defaultValue={document?.title} placeholder="לדוגמה: הסכם פינוי-בינוי" />
        </label>
        <label className="field-label">
          סוג
          <select
            className="field"
            value={type}
            onChange={(event) => {
              const next = event.target.value as DocumentItem["type"];
              setType(next);
              // The agreement is what residents sign.
              if (next === "agreement") setRequiresSignature(true);
            }}
          >
            {DOCUMENT_TYPES.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </label>
      </div>
      <label className="field-label">
        הסבר פשוט לדייר
        <input className="field" name="description" maxLength={DOCUMENT_LIMITS.description} defaultValue={document?.description} placeholder="משפט אחד: מה המסמך הזה ולמה הוא חשוב" />
      </label>
      <label className="checkbox-row">
        <input type="checkbox" checked={requiresSignature} onChange={(event) => setRequiresSignature(event.target.checked)} />
        <span>דורש חתימה של הדייר</span>
      </label>
      {type === "plan" ? <p className="muted" style={{ margin: 0 }}>במסמך מסוג תוכנית, הדייר רואה מתחת לטקסט גם את שרטוט הדירה העתידית שלו.</p> : null}
      {type === "agreement" ? <p className="muted" style={{ margin: 0 }}>זה הטקסט שהדיירים יקראו ויחתמו עליו במסך החתימה.</p> : null}

      <div style={{ display: "grid", gap: 12 }}>
        <span className="field-label">תוכן המסמך</span>
        {sections.map((section, index) => (
          <div key={section.key} className="card" style={{ display: "grid", gap: 8, padding: 14 }}>
            <div className="row-between" style={{ gap: 8 }}>
              <input
                className="field"
                aria-label={`כותרת סעיף ${index + 1}`}
                maxLength={DOCUMENT_LIMITS.sectionTitle}
                value={section.title}
                onChange={(event) => changeSection(section.key, { title: event.target.value })}
                placeholder={`כותרת סעיף ${index + 1}`}
              />
              <Button
                type="button"
                variant="ghost"
                aria-label={`הסר סעיף ${index + 1}`}
                disabled={sections.length === 1}
                onClick={() => setSections((current) => current.filter((item) => item.key !== section.key))}
              >
                ×
              </Button>
            </div>
            <textarea
              className="field"
              aria-label={`טקסט סעיף ${index + 1}`}
              rows={3}
              maxLength={DOCUMENT_LIMITS.sectionBody}
              value={section.body}
              onChange={(event) => changeSection(section.key, { body: event.target.value })}
              placeholder="הטקסט של הסעיף"
            />
          </div>
        ))}
        {sections.length < DOCUMENT_LIMITS.sections ? (
          <div>
            <Button
              type="button"
              variant="secondary"
              onClick={() => setSections((current) => [...current, { title: "", body: "", key: Math.max(...current.map((item) => item.key)) + 1 }])}
            >
              + הוסף סעיף
            </Button>
          </div>
        ) : null}
      </div>
    </Modal>
  );
}
