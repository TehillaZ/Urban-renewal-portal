import { Button } from "@/components/ui/Button";

type ErrorStateProps = {
  title?: string;
  description?: string;
  onRetry?: () => void;
};

export function ErrorState({ title = "שגיאה בטעינה", description = "משהו השתבש. אפשר לנסות שוב בעוד רגע.", onRetry }: ErrorStateProps) {
  return (
    <div className="error-state">
      <div className="error-state-card">
        <h1 className="section-title">{title}</h1>
        <p className="muted">{description}</p>
        {onRetry ? (
          <Button type="button" onClick={onRetry}>
            נסה שוב
          </Button>
        ) : null}
      </div>
    </div>
  );
}
