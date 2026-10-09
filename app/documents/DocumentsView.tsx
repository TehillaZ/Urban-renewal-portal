"use client";

import { useState } from "react";
import { logDocumentView } from "@/lib/data/actions";
import { FloorPlan } from "@/components/resident/FloorPlan";
import { ResidentLayout } from "@/components/resident/ResidentLayout";
import { Badge } from "@/components/ui/Badge";
import { LinkButton } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Modal } from "@/components/ui/Modal";
import { useResidentStatus } from "@/components/resident/useResidentStatus";
import type { ApartmentFuture } from "@/lib/data/types";
import type { DocumentItem, Resident } from "@/lib/mock/data";
import { formatHebrewDate, useMockSession } from "@/lib/mock/session";

const typeIcons: Record<DocumentItem["type"], string> = {
  agreement: "§",
  plan: "◰",
  info: "?",
  other: "▤",
};

type DocumentsViewProps = {
  documents: DocumentItem[];
  resident: Resident;
  /** Null until the developer sets up this resident's future apartment. */
  apartment: ApartmentFuture | null;
};

export function DocumentsView({ documents: serverDocuments, resident: serverResident, apartment }: DocumentsViewProps) {
  const { variant } = useMockSession();
  const { resident, isSigned } = useResidentStatus(serverResident);
  const [openDocument, setOpenDocument] = useState<DocumentItem | null>(null);
  const documents = variant === "empty" ? [] : serverDocuments;

  return (
    <ResidentLayout active="documents">
      <div className="narrow-page">
        <div>
          <p className="muted" style={{ margin: 0 }}>
            מסמכים
          </p>
          <h1 className="section-title" style={{ marginTop: 8 }}>
            כל המידע החשוב במקום אחד
          </h1>
        </div>

        {documents.length === 0 ? (
          <Card>
            <div className="empty-state">
              <span className="empty-icon" aria-hidden="true">
                ▤
              </span>
              <h2>אין מסמכים להצגה</h2>
              <p className="muted">היזם יעלה מסמכים בקרוב. נעדכן אותך במייל כשיהיו מסמכים חדשים.</p>
            </div>
          </Card>
        ) : (
          <div className="grid">
            {documents.map((document) => (
              <Card key={document.id} interactive>
                <button type="button" className="document-card" onClick={() => {
                    setOpenDocument(document);
                    void logDocumentView(document.id);
                  }}>
                  <span className={`document-icon ${document.type}`} aria-hidden="true">
                    {typeIcons[document.type]}
                  </span>
                  <span className="document-text">
                    <strong>{document.title}</strong>
                    <span className="muted">{document.description}</span>
                  </span>
                  <span className="document-meta">
                    {document.requiresSignature ? (
                      <Badge tone={isSigned ? "success" : "warning"}>{isSigned ? "נחתם" : "דורש חתימה"}</Badge>
                    ) : null}
                    <span className="document-open">צפה ←</span>
                  </span>
                </button>
              </Card>
            ))}
          </div>
        )}
      </div>

      {openDocument ? (
        <Modal
          title={openDocument.title}
          titleId="document-viewer-title"
          size="wide"
          onClose={() => setOpenDocument(null)}
          actions={
            openDocument.requiresSignature && !isSigned ? <LinkButton href="/sign">חתום על מסמך זה ←</LinkButton> : undefined
          }
        >
          <div className="pdf-page" tabIndex={0} aria-label={`תוכן המסמך ${openDocument.title}`}>
            <DocumentContent document={openDocument} apartment={apartment} />
            {openDocument.requiresSignature && isSigned ? (
              <p className="signed-stamp">נחתם דיגיטלית ע״י {resident.name} · {formatHebrewDate(resident.signedAt)}</p>
            ) : null}
          </div>
        </Modal>
      ) : null}
    </ResidentLayout>
  );
}

// The document text as the developer wrote it (sections). A plan also draws the resident's own floor plan.
function DocumentContent({ document, apartment }: { document: DocumentItem; apartment: ApartmentFuture | null }) {
  return (
    <>
      <h3 className="pdf-title">{document.title}</h3>
      {document.type === "plan" && !apartment ? <p className="muted">שרטוט הדירה שלך יופיע כאן אחרי שהחברה היזמית תגדיר את הדירה העתידית.</p> : null}
      {document.type === "plan" && apartment ? (
        <>
          <p>
            {apartment.sizeAfter} מ״ר · {apartment.roomsAfter} חדרים · מרפסת {apartment.balconySize} מ״ר
          </p>
          <FloorPlan rooms={apartment.rooms} openings={apartment.openings} />
        </>
      ) : null}
      {document.content.map((section, index) => (
        <section key={index}>
          {section.title ? <h4>{section.title}</h4> : null}
          {section.body ? <p>{section.body}</p> : null}
        </section>
      ))}
      {document.type !== "plan" && document.content.length === 0 ? <p className="muted">המסמך עדיין ריק.</p> : null}
    </>
  );
}
