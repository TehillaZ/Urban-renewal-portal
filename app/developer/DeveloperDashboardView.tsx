"use client";

import Link from "next/link";
import type { FormEvent } from "react";
import { useState } from "react";
import { DeveloperLayout } from "@/components/developer/DeveloperLayout";
import { KpiCard } from "@/components/developer/KpiCard";
import { Badge } from "@/components/ui/Badge";
import { Button, LinkButton } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ColumnChart } from "@/components/ui/ColumnChart";
import { LiveRefresh } from "@/components/ui/LiveRefresh";
import { Modal } from "@/components/ui/Modal";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { Toast, useToast } from "@/components/ui/Toast";
import { sendAnnouncement } from "@/lib/data/actions";
import { buildingStatusLabel } from "@/lib/data/buildingStatus";
import type { BuildingStats, DeveloperStats, ProjectEvent, ProjectSummary, SigningProgressPoint } from "@/lib/data/types";
import { APP_TIME_ZONE, monthLabel } from "@/lib/dates";

type DeveloperDashboardViewProps = {
  project: ProjectSummary;
  stats: DeveloperStats;
  buildings: BuildingStats[];
  events: ProjectEvent[];
  progress: SigningProgressPoint[];
};

const eventIcons: Record<string, string> = {
  signature: "✍",
  signature_reset: "↺",
  invite: "+",
  stage_change: "➜",
  login: "⇥",
  email: "✉",
  view_document: "◉",
  document_upload: "▤",
  project_created: "★",
  announcement: "📣",
};

export function DeveloperDashboardView({ project, stats, buildings, events, progress }: DeveloperDashboardViewProps) {
  const [isUpdateOpen, setIsUpdateOpen] = useState(false);
  const { toast, showToast } = useToast();

  const [isSending, setIsSending] = useState(false);

  async function handleSendUpdate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setIsSending(true);
    const result = await sendAnnouncement(project.id, {
      audience: String(formData.get("audience") ?? "all"),
      subject: String(formData.get("subject") ?? ""),
      message: String(formData.get("message") ?? ""),
    });
    setIsSending(false);
    showToast(result.ok ? result.message : result.error);
    if (result.ok) setIsUpdateOpen(false);
  }

  return (
    <DeveloperLayout title={`דשבורד — ${project.name}`} action={<LinkButton href="/developer/projects" variant="secondary">כל הפרויקטים</LinkButton>}>
      <div style={{ display: "grid", gap: 22 }}>
        <div className="grid four-col kpi-grid">
          <KpiCard label="דיירים" value={stats.totalResidents} />
          <KpiCard label="חתומים" value={`${stats.signedPercentage}%`} hint={`${stats.signedCount} חתימות`} />
          <KpiCard label="בניינים" value={stats.buildingsCount} />
          <KpiCard label="ממתינים" value={stats.pendingSignatures} hint="טרם חתמו" />
        </div>

        {stats.totalResidents ? (
          <Card>
            <div style={{ display: "grid", gap: 18, padding: 24 }}>
              <div>
                <h2 style={{ margin: 0 }}>התקדמות חתימות</h2>
                <p className="muted" style={{ margin: "4px 0 0" }}>
                  אחוז הדיירים שחתמו עד סוף כל חודש, מתוך הדיירים בפרויקט היום
                </p>
              </div>
              <ColumnChart
                title="התקדמות חתימות לפי חודש"
                max={100}
                target={{ value: project.signatureTarget, label: `יעד ${project.signatureTarget}%` }}
                data={progress.map((point) => {
                  const percent = point.total ? Math.round((point.signed / point.total) * 100) : 0;
                  return { key: point.month, label: monthLabel(point.month), value: percent, display: `${percent}%`, detail: `${point.signed} מתוך ${point.total} דיירים` };
                })}
              />
            </div>
          </Card>
        ) : null}

        <Card>
          <div style={{ display: "grid", gap: 18, padding: 24 }}>
            <h2 style={{ margin: 0 }}>התקדמות לפי בניין</h2>
            {buildings.length === 0 ? (
              <div className="row-between">
                <p className="muted" style={{ margin: 0 }}>
                  עדיין אין בניינים בפרויקט.
                </p>
                <LinkButton href={`/developer/projects/${project.id}?tab=buildings`} variant="secondary">
                  + הוסף בניין
                </LinkButton>
              </div>
            ) : (
              <div className="table-wrap">
                <table className="stack-table">
                  <thead>
                    <tr>
                      <th>בניין</th>
                      <th>קומות</th>
                      <th>סטטוס</th>
                      <th>דיירים</th>
                      <th>חתומים</th>
                      <th>אחוז</th>
                      <th>
                        <span className="visually-hidden">פעולות</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {buildings.map((building) => {
                      const value = building.residents ? Math.round((building.signed / building.residents) * 100) : 0;
                      return (
                        <tr key={building.id}>
                          <td data-label="בניין">{building.address}</td>
                          <td data-label="קומות">{building.floors}</td>
                          <td data-label="סטטוס">
                            <Badge>{buildingStatusLabel(building.status)}</Badge>
                          </td>
                          <td data-label="דיירים">{building.residents}</td>
                          <td data-label="חתומים">{building.signed}</td>
                          <td data-label="אחוז" style={{ minWidth: 180 }}>
                            <ProgressBar value={value} label={`${value}%`} />
                          </td>
                          <td>
                            <Link className="button ghost" href={`/developer/residents?building=${encodeURIComponent(building.address)}`}>
                              לדיירים ←
                            </Link>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </Card>

        {events.length ? (
          <Card>
            <div style={{ display: "grid", gap: 14, padding: 24 }}>
              <h2 style={{ margin: 0 }}>פעילות אחרונה</h2>
              <ul className="activity-list">
                {events.map((event) => (
                  <li key={event.id}>
                    <span className={`activity-icon ${event.type}`} aria-hidden="true">
                      {eventIcons[event.type] ?? "•"}
                    </span>
                    <span>{event.description}</span>
                    <time className="muted" dateTime={event.createdAt}>
                      {new Date(event.createdAt).toLocaleString("he-IL", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: APP_TIME_ZONE })}
                    </time>
                  </li>
                ))}
              </ul>
            </div>
          </Card>
        ) : null}

        <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
          <LinkButton href="/developer/residents">+ הוסף דייר</LinkButton>
          <LinkButton href="/developer/documents" variant="secondary">
            הוסף מסמך
          </LinkButton>
          <Button variant="secondary" onClick={() => setIsUpdateOpen(true)}>
            שלח עדכון לדיירים
          </Button>
        </div>
      </div>

      <Toast message={toast} />

      {isUpdateOpen ? (
        <Modal
          title="שליחת עדכון לדיירים"
          titleId="send-update-title"
          onClose={() => setIsUpdateOpen(false)}
          onSubmit={handleSendUpdate}
          actions={
            <>
              <Button type="button" variant="ghost" onClick={() => setIsUpdateOpen(false)}>
                ביטול
              </Button>
              <Button type="submit" disabled={isSending}>
                {isSending ? "שולח..." : "שלח"}
              </Button>
            </>
          }
        >
          <label className="field-label">
            נמענים
            <select className="field" name="audience" defaultValue="all">
              <option value="all">כל הדיירים ({stats.totalResidents})</option>
              <option value="pending">ממתינים לחתימה ({stats.pendingSignatures})</option>
              {buildings.map((building) => (
                <option key={building.id} value={building.id}>
                  {building.address} ({building.residents})
                </option>
              ))}
            </select>
          </label>
          <label className="field-label">
            נושא
            <input className="field" name="subject" required minLength={2} maxLength={120} placeholder="לדוגמה: התקבל היתר בנייה" />
          </label>
          <label className="field-label">
            הודעה
            <textarea className="field" name="message" required minLength={2} maxLength={2000} rows={4} placeholder="תוכן העדכון שיישלח במייל ויוצג בדשבורד הדייר" />
          </label>
        </Modal>
      ) : null}
      <LiveRefresh projectId={project.id} />
    </DeveloperLayout>
  );
}
