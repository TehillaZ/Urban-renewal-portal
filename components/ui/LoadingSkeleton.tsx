type LoadingSkeletonProps = {
  variant?: "cards" | "table";
};

export function LoadingSkeleton({ variant = "cards" }: LoadingSkeletonProps) {
  if (variant === "table") {
    return (
      <div className="loading-grid" aria-label="טוען טבלה">
        {Array.from({ length: 5 }).map((_, index) => (
          <div key={index} className="grid four-col">
            <div className="skeleton-cell" />
            <div className="skeleton-cell" />
            <div className="skeleton-cell" />
            <div className="skeleton-cell" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="loading-grid" aria-label="טוען תוכן">
      <div className="grid three-col">
        <div className="skeleton-card" />
        <div className="skeleton-card" />
        <div className="skeleton-card" />
      </div>
      <div className="skeleton-line medium" />
      <div className="skeleton-line short" />
    </div>
  );
}
