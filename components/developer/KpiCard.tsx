import { Card } from "@/components/ui/Card";

type KpiCardProps = {
  label: string;
  value: string | number;
  hint?: string;
};

export function KpiCard({ label, value, hint }: KpiCardProps) {
  return (
    <Card>
      <div style={{ padding: 20 }}>
        <p className="muted" style={{ margin: 0 }}>
          {label}
        </p>
        <strong style={{ display: "block", marginTop: 8, fontSize: "2rem" }}>{value}</strong>
        {hint ? <span className="muted">{hint}</span> : null}
      </div>
    </Card>
  );
}
