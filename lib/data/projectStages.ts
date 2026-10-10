// The standard Pinuy-Binuy stages, in order. A new project's timeline is built from these.
export const PROJECT_STAGES = ["תכנון", "היתר", "חתימות", "הריסה", "בנייה", "מסירה"] as const;

// Stages a new project may start at (the "new project" form).
export const STARTING_STAGES = ["תכנון", "היתר", "חתימות"] as const;

// The signing-target choices in the project settings.
export const SIGNATURE_TARGETS = [66, 80, 100] as const;

// projects.status, as the admin analytics screen shows it (in this order).
export const PROJECT_STATUS_LABELS: Record<string, string> = {
  draft: "טיוטה",
  active: "פעיל",
  signing: "חתימות",
  construction: "בנייה",
  completed: "הסתיים",
};
