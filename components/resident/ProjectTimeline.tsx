import type { TimelineStep } from "@/lib/mock/data";

type ProjectTimelineProps = {
  steps: TimelineStep[];
};

export function ProjectTimeline({ steps }: ProjectTimelineProps) {
  return (
    <ol className="timeline" style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}>
      {steps.map((step) => {
        const state = step.completed ? "completed" : step.current ? "current" : "pending";
        const stateLabel = step.completed ? "הושלם" : step.current ? "שלב נוכחי" : "עתידי";

        return (
          <li key={step.stage} className={`timeline-step ${state}`} aria-current={step.current ? "step" : undefined}>
            <span className="timeline-dot" aria-hidden="true">
              {step.completed ? "✓" : null}
            </span>
            <span className="timeline-label">{step.stage}</span>
            <span className="visually-hidden">{stateLabel}</span>
          </li>
        );
      })}
    </ol>
  );
}
