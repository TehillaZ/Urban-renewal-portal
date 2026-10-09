import { LinkButton } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";

/** Shown instead of the apartment until the developer sets up this resident's future apartment. */
export function ApartmentPending({ compact = false }: { compact?: boolean }) {
  return (
    <Card>
      <div className="empty-state">
        <span className="empty-icon" aria-hidden="true">
          ⌂
        </span>
        <h2>הדירה העתידית שלך בהכנה</h2>
        <p className="muted">החברה היזמית מגדירה את הדירה החדשה שלך. ברגע שתהיה מוכנה, תוכלו לראות כאן את התוכנית ולסייר בה בתלת-ממד.</p>
        {compact ? null : <LinkButton href="/dashboard">חזרה לדשבורד</LinkButton>}
      </div>
    </Card>
  );
}
