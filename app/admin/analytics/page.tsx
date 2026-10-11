import { AdminLayout } from "@/components/admin/AdminLayout";
import { KpiCard } from "@/components/developer/KpiCard";
import { Card } from "@/components/ui/Card";
import { ColumnChart } from "@/components/ui/ColumnChart";
import { LiveRefresh } from "@/components/ui/LiveRefresh";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { PROJECT_STATUS_LABELS } from "@/lib/data/projectStages";
import { getAdminAnalytics, getCompanyStats } from "@/lib/data/queries";
import { monthLabel } from "@/lib/dates";

export const dynamic = "force-dynamic";

export default async function AdminAnalyticsPage() {
  const [analytics, companies] = await Promise.all([getAdminAnalytics(), getCompanyStats()]);
  const totalSigned = companies.reduce((sum, company) => sum + company.signed, 0);
  const statuses = Object.keys(PROJECT_STATUS_LABELS).filter((status) => analytics.projectsByStatus[status]);
  const activePercent = analytics.residents ? Math.round((analytics.activeResidents / analytics.residents) * 100) : 0;

  return (
    <AdminLayout title="אנליטיקות מערכת">
      <div style={{ display: "grid", gap: 22 }}>
        <div className="grid three-col">
          <KpiCard label="דיירים" value={analytics.residents.toLocaleString("he-IL")} />
          <KpiCard label="חתמו" value={`${analytics.residents ? Math.round((totalSigned / analytics.residents) * 100) : 0}%`} />
          <KpiCard label="דיירים פעילים (30 יום)" value={analytics.activeResidents.toLocaleString("he-IL")} hint={`${activePercent}% מהדיירים נכנסו לפורטל`} />
        </div>

        <div className="grid two-col" style={{ alignItems: "start" }}>
          <Card>
            <div style={{ display: "grid", gap: 18, padding: 24 }}>
              <div>
                <h2 style={{ margin: 0 }}>חתימות לפי חודש</h2>
                <p className="muted" style={{ margin: "4px 0 0" }}>
                  דיירים שחתמו בכל חודש, ב-6 החודשים האחרונים
                </p>
              </div>
              <ColumnChart
                title="חתימות לפי חודש"
                data={analytics.signaturesByMonth.map((item) => ({
                  key: item.month,
                  label: monthLabel(item.month),
                  value: item.count,
                  display: `${item.count.toLocaleString("he-IL")} חתימות`,
                }))}
              />
            </div>
          </Card>

          <Card>
            <div style={{ display: "grid", gap: 16, padding: 24 }}>
              <h2 style={{ margin: 0 }}>פרויקטים לפי סטטוס</h2>
              {statuses.length ? (
                statuses.map((status) => (
                  <Metric key={status} label={PROJECT_STATUS_LABELS[status]} value={analytics.projectsByStatus[status] === 1 ? "פרויקט אחד" : `${analytics.projectsByStatus[status]} פרויקטים`} />
                ))
              ) : (
                <p className="muted" style={{ margin: 0 }}>
                  עדיין אין פרויקטים.
                </p>
              )}
            </div>
          </Card>
        </div>

        <Card>
          <div style={{ display: "grid", gap: 16, padding: 24 }}>
            <h2 style={{ margin: 0 }}>שיעור חתימות לפי חברה</h2>
            {companies.map((company) => {
              const percent = company.residents ? Math.round((company.signed / company.residents) * 100) : 0;
              return (
                <ProgressBar
                  key={company.id}
                  value={percent}
                  label={`${company.name} · ${company.residents ? `${percent}% (${company.signed}/${company.residents})` : "אין עדיין דיירים"}`}
                />
              );
            })}
          </div>
        </Card>
      </div>
      <LiveRefresh />
    </AdminLayout>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="card" style={{ display: "flex", justifyContent: "space-between", padding: 16 }}>
      <span className="muted">{label}</span>
      <strong>{value}</strong>
    </div>
  );
}
