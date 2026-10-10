import { LinkButton } from "@/components/ui/Button";

// Any address that doesn't exist (or a project/record the user can't see). "/" sends each role to its own home.
export default function NotFound() {
  return (
    <div className="error-state">
      <div className="error-state-card">
        <h1 className="section-title">הדף לא נמצא</h1>
        <p className="muted">ייתכן שהקישור שגוי, או שהדף הוסר.</p>
        <LinkButton href="/">חזרה לדף הבית</LinkButton>
      </div>
    </div>
  );
}
