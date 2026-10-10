"use client";

import Image from "next/image";
import { LinkButton } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { ProjectTimeline } from "@/components/resident/ProjectTimeline";
import { ApartmentPending } from "@/components/resident/ApartmentPending";
import { ResidentLayout } from "@/components/resident/ResidentLayout";
import { useResidentStatus } from "@/components/resident/useResidentStatus";
import { APP_NAME, useCompanyBrand } from "@/components/ui/BrandMark";
import { LiveRefresh } from "@/components/ui/LiveRefresh";
import type { ApartmentFuture, ProjectSummary, ProjectUpdate } from "@/lib/data/types";
import type { Resident } from "@/lib/mock/data";
import { formatHebrewDate, useMockSession } from "@/lib/mock/session";

type DashboardViewProps = {
  resident: Resident;
  project: ProjectSummary;
  /** Null until the developer sets up this resident's future apartment. */
  apartment: ApartmentFuture | null;
  documentCount: number;
  updates: ProjectUpdate[];
};

export function DashboardView({ resident: serverResident, project, apartment, documentCount: serverDocumentCount, updates }: DashboardViewProps) {
  const companyName = useCompanyBrand()?.name ?? APP_NAME;
  const { variant } = useMockSession();
  const { resident, isSigned } = useResidentStatus(serverResident);
  const documentCount = variant === "empty" ? 0 : serverDocumentCount;

  return (
    <ResidentLayout active="dashboard">
      <div style={{ display: "grid", gap: 24 }}>
        <div>
          <p className="muted" style={{ margin: 0 }}>
            פרויקט: {project.name} · {resident.building}, דירה {resident.apartmentNumber}
          </p>
          <h1 className="section-title" style={{ marginTop: 8 }}>
            {isSigned ? `תודה, ${resident.name.split(" ")[0]}! ההסכם שלך חתום` : "רואים את הדירה העתידית לפני שחותמים"}
          </h1>
        </div>

        {apartment ? (
          <div className="grid two-col">
            <Card interactive>
              <div style={{ display: "grid", gap: 18, padding: 24 }}>
                <div className="asset-preview">
                  <Image src={apartment.renderFallbackUrl} unoptimized={apartment.renderFallbackUrl.endsWith(".svg")} alt="הדמיה של הדירה העתידית" fill sizes="(max-width: 900px) 100vw, 50vw" priority />
                  <span className="asset-preview-tag">תלת-ממד</span>
                </div>
                <LinkButton href="/apartment" variant="secondary">
                  צפה בדירה המלאה ←
                </LinkButton>
              </div>
            </Card>

            <Card>
              <div style={{ display: "grid", gap: 18, padding: 24 }}>
                <h2 className="section-title">מה אתה מקבל</h2>
                <div className="grid two-col benefits-grid">
                  <Benefit label="שטח דירה" value={`${apartment.sizeAfter} מ״ר`} detail={`+${apartment.sizeAfter - apartment.sizeBefore} מ״ר`} />
                  <Benefit label="חדרים" value={`${apartment.roomsAfter}`} detail={`+${apartment.roomsAfter - apartment.roomsBefore} חדר`} />
                  {apartment.balcony ? <Benefit label="מרפסת" value={`${apartment.balconySize} מ״ר`} detail="מרפסת שמש חדשה" /> : null}
                  {extras(apartment) ? <Benefit label="תוספות" value={extras(apartment)!} detail="כלול בתמורה" /> : null}
                </div>
              </div>
            </Card>
          </div>
        ) : (
          <ApartmentPending compact />
        )}

        <Card>
          <div style={{ display: "grid", gap: 14, padding: 24 }}>
            <h2 style={{ margin: 0 }}>התקדמות חתימות בפרויקט</h2>
            <ProgressBar
              value={project.signaturePercentage}
              label={`${project.signaturePercentage}% (${project.signedCount}/${project.totalResidents} דיירים)`}
            />
          </div>
        </Card>

        {updates.length ? (
          <Card>
            <div style={{ display: "grid", gap: 14, padding: 24 }}>
              <h2 style={{ margin: 0 }}>עדכונים מהפרויקט</h2>
              <ul className="update-list">
                {updates.map((update) => (
                  <li key={update.id}>
                    <div className="row-between">
                      <strong>{update.title}</strong>
                      <time className="muted" dateTime={update.createdAt}>
                        {formatHebrewDate(update.createdAt)}
                      </time>
                    </div>
                    {update.kind === "stage" ? <Badge>שלב בפרויקט</Badge> : null}
                    {update.body ? <p className="update-body">{update.body}</p> : null}
                  </li>
                ))}
              </ul>
            </div>
          </Card>
        ) : null}

        <div className="grid three-col">
          <Card>
            <div className="quick-card">
              <Badge tone={isSigned ? "success" : "warning"}>{isSigned ? "✓ חתמת" : "◷ ממתין לחתימה"}</Badge>
              <h3>סטטוס אישי</h3>
              <p className="muted">{isSigned ? `נחתם ב-${formatHebrewDate(resident.signedAt)}` : "ההסכם מוכן לחתימה דיגיטלית."}</p>
            </div>
          </Card>
          <Card interactive>
            <div className="quick-card">
              <h3>{documentCount ? `${documentCount} מסמכים` : "אין מסמכים עדיין"}</h3>
              <p className="muted">{documentCount ? "הסכם, תוכנית דירה ומידע כללי." : "היזם יעלה מסמכים בקרוב."}</p>
              <LinkButton href="/documents" variant="secondary">
                צפייה במסמכים
              </LinkButton>
            </div>
          </Card>
          <Card interactive className={isSigned ? "" : "cta-card"}>
            <div className="quick-card">
              <h3>{isSigned ? "אישור חתימה" : "חתום על ההסכם"}</h3>
              <p className="muted">{isSigned ? "אפשר לצפות בפרטי החתימה בכל עת." : "כ-5 דקות · מהנייד או מהמחשב."}</p>
              <LinkButton href="/sign" variant={isSigned ? "secondary" : "primary"}>
                {isSigned ? "צפה באישור" : "חתום עכשיו ←"}
              </LinkButton>
            </div>
          </Card>
        </div>

        <Card>
          <div style={{ display: "grid", gap: 18, padding: 24 }}>
            <h2 style={{ margin: 0 }}>ציר זמן פרויקט</h2>
            <ProjectTimeline steps={project.timeline} />
          </div>
        </Card>

        <Card interactive>
          <div className="row-between" style={{ padding: 22 }}>
            <div>
              <h3 style={{ margin: 0 }}>פרויקטים קודמים של החברה</h3>
              <p className="muted" style={{ marginBottom: 0 }}>
                ראו לפני ואחרי בפרויקטים ש{companyName} כבר השלימה.
              </p>
            </div>
            <LinkButton href="/completed-projects" variant="secondary">
              לצפייה
            </LinkButton>
          </div>
        </Card>
      </div>
      <LiveRefresh projectId={project.id} />
    </ResidentLayout>
  );
}

function Benefit({ label, value, detail }: { label: string; value: string; detail: string }) {
  return (
    <div className="card benefit" style={{ padding: 16 }}>
      <p className="muted" style={{ margin: 0 }}>
        {label}
      </p>
      <strong className="benefit-value">{value}</strong>
      <span className="benefit-detail">{detail}</span>
    </div>
  );
}

/** "ממ״ד וחניה" etc. — only what this apartment actually includes. */
function extras(apartment: ApartmentFuture) {
  const items = [apartment.mamad ? "ממ״ד" : null, apartment.parking ? "חניה" : null].filter(Boolean);
  return items.length ? items.join(" ו") : null;
}
