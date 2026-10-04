"use client";

import Link from "next/link";
import type { FormEvent } from "react";
import { useState } from "react";
import { DeveloperLayout } from "@/components/developer/DeveloperLayout";
import { KpiCard } from "@/components/developer/KpiCard";
import { Button, LinkButton } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Modal } from "@/components/ui/Modal";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { Toast, useToast } from "@/components/ui/Toast";
import { mockBuildings, mockDeveloperStats, mockProject } from "@/lib/mock/data";

export default function DeveloperDashboardPage() {
  const [isUpdateOpen, setIsUpdateOpen] = useState(false);
  const { toast, showToast } = useToast();

  function handleSendUpdate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsUpdateOpen(false);
    showToast(`העדכון נשלח ל-${mockDeveloperStats.totalResidents} דיירים`);
  }

  return (
    <DeveloperLayout title={`דשבורד — ${mockProject.name}`} action={<LinkButton href="/developer/projects" variant="secondary">כל הפרויקטים</LinkButton>}>
      <div style={{ display: "grid", gap: 22 }}>
        <div className="grid four-col kpi-grid">
          <KpiCard label="דיירים" value={mockDeveloperStats.totalResidents} />
          <KpiCard label="חתומים" value={`${mockDeveloperStats.signedPercentage}%`} hint={`${mockDeveloperStats.signedCount} חתימות`} />
          <KpiCard label="בניינים" value={mockDeveloperStats.buildingsCount} />
          <KpiCard label="ממתינים" value={mockDeveloperStats.pendingSignatures} hint="טרם חתמו" />
        </div>

        <Card>
          <div style={{ display: "grid", gap: 18, padding: 24 }}>
            <h2 style={{ margin: 0 }}>התקדמות לפי בניין</h2>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>בניין</th>
                    <th>קומות</th>
                    <th>דיירים</th>
                    <th>חתומים</th>
                    <th>אחוז</th>
                    <th>
                      <span className="visually-hidden">פעולות</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {mockBuildings.map((building) => {
                    const value = Math.round((building.signed / building.residents) * 100);
                    return (
                      <tr key={building.id}>
                        <td>{building.address}</td>
                        <td>{building.floors}</td>
                        <td>{building.residents}</td>
                        <td>{building.signed}</td>
                        <td style={{ minWidth: 180 }}>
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
          </div>
        </Card>

        <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
          <LinkButton href="/developer/residents">+ הוסף דייר</LinkButton>
          <LinkButton href="/developer/documents" variant="secondary">
            העלה מסמך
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
              <Button type="submit">שלח</Button>
            </>
          }
        >
          <label className="field-label">
            נמענים
            <select className="field" defaultValue="all">
              <option value="all">כל הדיירים ({mockDeveloperStats.totalResidents})</option>
              <option value="pending">ממתינים לחתימה ({mockDeveloperStats.pendingSignatures})</option>
              {mockBuildings.map((building) => (
                <option key={building.id} value={building.id}>
                  {building.address} ({building.residents})
                </option>
              ))}
            </select>
          </label>
          <label className="field-label">
            נושא
            <input className="field" required placeholder="לדוגמה: התקבל היתר בנייה" />
          </label>
          <label className="field-label">
            הודעה
            <textarea className="field" required rows={4} placeholder="תוכן העדכון שיישלח במייל ויוצג בדשבורד הדייר" />
          </label>
        </Modal>
      ) : null}
    </DeveloperLayout>
  );
}
