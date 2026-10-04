"use client";

import { useState } from "react";
import { FloorPlan } from "@/components/resident/FloorPlan";
import { ResidentLayout } from "@/components/resident/ResidentLayout";
import { Badge } from "@/components/ui/Badge";
import { LinkButton } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Modal } from "@/components/ui/Modal";
import { useResidentStatus } from "@/components/resident/useResidentStatus";
import type { ApartmentFuture } from "@/lib/data/types";
import { mockAgreementSections, mockFaq, type DocumentItem, type Resident } from "@/lib/mock/data";
import { formatHebrewDate, useMockSession } from "@/lib/mock/session";

const typeIcons: Record<DocumentItem["type"], string> = {
  agreement: "§",
  plan: "◰",
  info: "?",
};

type DocumentsViewProps = {
  documents: DocumentItem[];
  resident: Resident;
  apartment: ApartmentFuture;
  projectName: string;
};

export function DocumentsView({ documents: serverDocuments, resident: serverResident, apartment, projectName }: DocumentsViewProps) {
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
                <button type="button" className="document-card" onClick={() => setOpenDocument(document)}>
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
            <DocumentContent document={openDocument} apartment={apartment} projectName={projectName} />
            {openDocument.requiresSignature && isSigned ? (
              <p className="signed-stamp">נחתם דיגיטלית ע״י {resident.name} · {formatHebrewDate(resident.signedAt)}</p>
            ) : null}
          </div>
        </Modal>
      ) : null}
    </ResidentLayout>
  );
}

// Mock stand-in for the PDF viewer; UI-6 swaps this for an iframe with a signed Storage URL.
function DocumentContent({ document, apartment, projectName }: { document: DocumentItem; apartment: ApartmentFuture; projectName: string }) {
  if (document.type === "agreement") {
    return (
      <>
        <h3 className="pdf-title">הסכם פינוי-בינוי — {projectName}</h3>
        {mockAgreementSections.map((section) => (
          <section key={section.title}>
            <h4>{section.title}</h4>
            <p>{section.body}</p>
          </section>
        ))}
      </>
    );
  }

  if (document.type === "plan") {
    return (
      <>
        <h3 className="pdf-title">תוכנית דירה עתידית</h3>
        <p>
          {apartment.sizeAfter} מ״ר · {apartment.roomsAfter} חדרים · מרפסת {apartment.balconySize} מ״ר
        </p>
        <FloorPlan rooms={apartment.rooms} openings={apartment.openings} />
      </>
    );
  }

  return (
    <>
      <h3 className="pdf-title">שאלות ותשובות</h3>
      {mockFaq.map((item) => (
        <section key={item.q}>
          <h4>{item.q}</h4>
          <p>{item.a}</p>
        </section>
      ))}
    </>
  );
}
