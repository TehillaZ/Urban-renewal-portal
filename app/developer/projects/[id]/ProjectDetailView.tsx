"use client";

import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useActiveProject } from "@/components/developer/ActiveProject";
import { BuildingManager } from "@/components/developer/BuildingManager";
import { DeveloperLayout } from "@/components/developer/DeveloperLayout";
import { ResidentDirectory } from "@/components/developer/ResidentDirectory";
import { ProjectTimeline } from "@/components/resident/ProjectTimeline";
import { Badge } from "@/components/ui/Badge";
import { Button, LinkButton } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { FilterChips } from "@/components/ui/FilterChips";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { Toast, useToast } from "@/components/ui/Toast";
import { useSyncedState } from "@/components/ui/useSyncedState";
import { advanceProjectStage, setActiveProject, updateProject } from "@/lib/data/actions";
import { SIGNATURE_TARGETS } from "@/lib/data/projectStages";
import type { BuildingStats, ProjectSummary } from "@/lib/data/types";
import type { DocumentItem, ResidentRow, TimelineStep } from "@/lib/mock/data";

type ProjectDetailViewProps = {
  project: ProjectSummary;
  documents: DocumentItem[];
  residents: ResidentRow[];
  buildings: BuildingStats[];
  initialTab?: Tab;
};

export type Tab = "residents" | "buildings" | "documents" | "settings" | "timeline";

const tabs: { value: Tab; label: string }[] = [
  { value: "residents", label: "דיירים" },
  { value: "buildings", label: "בניינים" },
  { value: "documents", label: "מסמכים" },
  { value: "settings", label: "הגדרות" },
  { value: "timeline", label: "ציר זמן" },
];

export function ProjectDetailView({ project, documents, residents, buildings, initialTab = "residents" }: ProjectDetailViewProps) {
  const [tab, setTab] = useState<Tab>(initialTab);
  const [projectName, setProjectName] = useState(project.name);
  const [signatureTarget, setSignatureTarget] = useState(project.signatureTarget);
  const [isSaving, setIsSaving] = useState(false);
  const [timeline, setTimeline] = useSyncedState<TimelineStep[]>(project.timeline);
  const { toast, showToast } = useToast();
  const router = useRouter();
  const activeProjectId = useActiveProject()?.activeProjectId;

  // Opening a project makes it the active one, so the dashboard, residents and documents screens follow it.
  useEffect(() => {
    if (activeProjectId === undefined || activeProjectId === project.id) return;
    void setActiveProject(project.id).then((result) => {
      if (result.ok) router.refresh();
    });
  }, [activeProjectId, project.id, router]);

  const currentIndex = timeline.findIndex((step) => step.current);
  const currentStage = timeline[currentIndex]?.stage ?? "מסירה";
  const nextStage = timeline[currentIndex + 1]?.stage;

  async function advanceStage() {
    // Updates projects.progress_stage; a database trigger logs the stage_change event.
    const result = await advanceProjectStage(project.id);
    if (!result.ok) {
      showToast(result.error);
      return;
    }
    setTimeline((steps) =>
      steps.map((step, index) => ({
        stage: step.stage,
        completed: index <= currentIndex,
        current: index === currentIndex + 1,
      })),
    );
    showToast(`הפרויקט עבר לשלב "${nextStage}" — הדיירים יקבלו עדכון במייל`);
  }

  async function handleSaveSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const name = String(formData.get("name") ?? "").trim();
    const target = Number(formData.get("signatureTarget"));

    setIsSaving(true);
    const result = await updateProject(project.id, { name, description: String(formData.get("description") ?? ""), signatureTarget: target });
    setIsSaving(false);
    if (!result.ok) {
      showToast(result.error);
      return;
    }
    setProjectName(name);
    setSignatureTarget(target);
    showToast("ההגדרות נשמרו");
    // The sidebar picker and the projects list show the name too.
    router.refresh();
  }

  return (
    <DeveloperLayout title={`פרויקט — ${projectName}`} action={<LinkButton href="/developer/projects" variant="ghost">→ כל הפרויקטים</LinkButton>}>
      <div style={{ display: "grid", gap: 22 }}>
        <Card>
          <div className="project-summary">
            <div>
              <Badge>שלב: {currentStage}</Badge>
              <p className="muted" style={{ marginBottom: 0 }}>
                {project.totalResidents} דיירים · {project.signedCount} חתומים
              </p>
            </div>
            <div style={{ flex: 1, minWidth: 220 }}>
              <ProgressBar value={project.signaturePercentage} label={`${project.signaturePercentage}% חתימות · יעד ${signatureTarget}%`} />
            </div>
          </div>
        </Card>

        <FilterChips label="לשוניות פרויקט" options={tabs} value={tab} onChange={setTab} />

        <Card>
          <div style={{ padding: 24 }}>
            {tab === "residents" ? <ResidentDirectory projectId={project.id} residents={residents} buildings={buildings} /> : null}

            {tab === "buildings" ? <BuildingManager projectId={project.id} buildings={buildings} /> : null}

            {tab === "documents" ? (
              <div style={{ display: "grid", gap: 14 }}>
                <div className="row-between">
                  <h2 style={{ margin: 0 }}>מסמכי פרויקט</h2>
                  <LinkButton href="/developer/documents" variant="secondary">
                    ניהול מסמכים
                  </LinkButton>
                </div>
                <div className="grid three-col">
                  {documents.map((document) => (
                    <div className="card" key={document.id} style={{ padding: 16 }}>
                      <strong>{document.title}</strong>
                      <p className="muted">{document.description}</p>
                      {document.requiresSignature ? <Badge tone="warning">דורש חתימה</Badge> : <Badge>מידע</Badge>}
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

            {tab === "settings" ? (
              <form className="settings-form" onSubmit={handleSaveSettings}>
                <h2 style={{ margin: 0 }}>הגדרות פרויקט</h2>
                <label className="field-label">
                  שם הפרויקט
                  <input className="field" name="name" defaultValue={projectName} required minLength={2} maxLength={80} />
                </label>
                <label className="field-label">
                  תיאור
                  <textarea className="field" name="description" rows={3} maxLength={1000} defaultValue={project.description} />
                </label>
                <label className="field-label">
                  יעד חתימות לקידום שלב
                  <select className="field" name="signatureTarget" defaultValue={String(signatureTarget)}>
                    {SIGNATURE_TARGETS.map((target) => (
                      <option key={target} value={target}>
                        {target === 66 ? "66% (רוב מיוחס)" : `${target}%`}
                      </option>
                    ))}
                  </select>
                </label>
                <div>
                  <Button type="submit" disabled={isSaving}>
                    {isSaving ? "שומר..." : "שמור שינויים"}
                  </Button>
                </div>
              </form>
            ) : null}

            {tab === "timeline" ? (
              <div style={{ display: "grid", gap: 22 }}>
                <h2 style={{ margin: 0 }}>ציר זמן</h2>
                <ProjectTimeline steps={timeline} />
                <div className="row-between">
                  <p className="muted" style={{ margin: 0 }}>
                    {nextStage ? `קידום לשלב "${nextStage}" ישלח מייל עדכון לכל הדיירים.` : "הפרויקט בשלב האחרון."}
                  </p>
                  <Button type="button" onClick={advanceStage} disabled={!nextStage}>
                    קדם שלב ←
                  </Button>
                </div>
              </div>
            ) : null}
          </div>
        </Card>
      </div>

      <Toast message={toast} />
    </DeveloperLayout>
  );
}
