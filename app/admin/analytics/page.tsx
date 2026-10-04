import { AdminLayout } from "@/components/admin/AdminLayout";
import { Card } from "@/components/ui/Card";

const bars = [
  { month: "ינו", value: 42 },
  { month: "פבר", value: 55 },
  { month: "מרץ", value: 61 },
  { month: "אפר", value: 68 },
  { month: "מאי", value: 74 },
  { month: "יונ", value: 81 },
];

export default function AdminAnalyticsPage() {
  return (
    <AdminLayout title="אנליטיקות מערכת">
      <div className="grid two-col">
        <Card>
          <div style={{ display: "grid", gap: 18, padding: 24 }}>
            <h2 style={{ margin: 0 }}>חתימות לפי חודש</h2>
            <div style={{ display: "flex", alignItems: "end", gap: 12, minHeight: 260 }}>
              {bars.map((bar) => (
                <div key={bar.month} style={{ display: "grid", flex: 1, gap: 8, justifyItems: "center" }}>
                  <div
                    aria-label={`${bar.month} ${bar.value}%`}
                    style={{
                      width: "100%",
                      minHeight: 20,
                      height: `${bar.value * 2}px`,
                      borderRadius: "10px 10px 0 0",
                      background: "linear-gradient(180deg, var(--accent-gold), rgba(201,169,98,.35))",
                    }}
                  />
                  <span className="muted">{bar.month}</span>
                </div>
              ))}
            </div>
          </div>
        </Card>

        <Card>
          <div style={{ display: "grid", gap: 16, padding: 24 }}>
            <h2 style={{ margin: 0 }}>פרויקטים לפי סטטוס</h2>
            <Metric label="חתימות" value="5 פרויקטים" />
            <Metric label="בנייה" value="4 פרויקטים" />
            <Metric label="הסתיימו" value="3 פרויקטים" />
          </div>
        </Card>
      </div>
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
