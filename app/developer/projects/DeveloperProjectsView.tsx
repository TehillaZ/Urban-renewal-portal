"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { FormEvent } from "react";
import { useMemo, useState } from "react";
import { DeveloperLayout } from "@/components/developer/DeveloperLayout";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { useSyncedState } from "@/components/ui/useSyncedState";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { Toast, useToast } from "@/components/ui/Toast";
import { createProject } from "@/lib/data/actions";
import { STARTING_STAGES } from "@/lib/data/projectStages";
import type { CompanyOption, ProjectSummary as ProjectData } from "@/lib/data/types";

type ProjectSummary = {
  id: string;
  name: string;
  stage: string;
  totalResidents: number;
  signedCount: number;
  signaturePercentage: number;
};

type DeveloperProjectsViewProps = {
  projects: ProjectData[];
  /** Only for an admin, who picks the company a new project belongs to. Empty for a developer. */
  companies: CompanyOption[];
};

export function DeveloperProjectsView({ projects: initialProjects, companies }: DeveloperProjectsViewProps) {
  const router = useRouter();
  const cards = useMemo(
    () =>
      initialProjects.map((project) => ({
        id: project.id,
        name: project.name,
        stage: project.progressStage,
        totalResidents: project.totalResidents,
        signedCount: project.signedCount,
        signaturePercentage: project.signaturePercentage,
      })),
    [initialProjects],
  );
  // Follows the server's data, so signing percentages update live.
  const [projects, setProjects] = useSyncedState<ProjectSummary[]>(cards);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const { toast, showToast } = useToast();

  async function handleCreateProject(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const name = String(formData.get("name") ?? "").trim();
    const stage = String(formData.get("stage") ?? STARTING_STAGES[0]);

    setIsSaving(true);
    const result = await createProject({
      name,
      description: String(formData.get("description") ?? ""),
      stage,
      companyId: companies.length ? String(formData.get("companyId") ?? "") : undefined,
    });

    if (!result.ok) {
      setIsSaving(false);
      showToast(result.error);
      return;
    }
    if (result.projectId) {
      // Saved: open the new project (it is now the active one). The button stays busy until the page changes.
      router.push(`/developer/projects/${result.projectId}`);
      return;
    }
    // Mock mode: show the new project in this list only.
    setIsSaving(false);
    setProjects((current) => [
      ...current,
      { id: `draft-${current.length + 1}`, name, stage, totalResidents: 0, signedCount: 0, signaturePercentage: 0 },
    ]);
    setIsModalOpen(false);
    showToast(`הפרויקט "${name}" נוצר בהצלחה`);
  }

  return (
    <DeveloperLayout title="פרויקטים" action={<Button onClick={() => setIsModalOpen(true)}>+ פרויקט חדש</Button>}>
      {projects.length === 0 ? (
        <Card>
          <div className="empty-state">
            <span className="empty-icon" aria-hidden="true">
              ▦
            </span>
            <h2>עדיין אין פרויקטים</h2>
            <p className="muted">צרו את הפרויקט הראשון — אחר כך מוסיפים לו בניינים ודיירים.</p>
            <Button onClick={() => setIsModalOpen(true)}>+ פרויקט חדש</Button>
          </div>
        </Card>
      ) : (
        <div className="grid two-col">
          {projects.map((project) => (
            <Card key={project.id} interactive>
              <div style={{ display: "grid", gap: 18, padding: 24 }}>
                <div className="row-between" style={{ alignItems: "flex-start" }}>
                  <div>
                    <h2 style={{ margin: 0 }}>{project.name}</h2>
                    <p className="muted" style={{ marginBottom: 0 }}>
                      {project.totalResidents ? `${project.totalResidents} דיירים · ${project.signedCount} חתומים` : "עדיין אין דיירים"}
                    </p>
                  </div>
                  <Badge>שלב {project.stage}</Badge>
                </div>
                <ProgressBar value={project.signaturePercentage} label={`${project.signaturePercentage}% חתימות`} />
                <Link className="button secondary" href={`/developer/projects/${project.id}`}>
                  פתח פרויקט ←
                </Link>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Toast message={toast} />

      {isModalOpen ? (
        <Modal
          title="פרויקט חדש"
          titleId="new-project-title"
          onClose={() => setIsModalOpen(false)}
          onSubmit={handleCreateProject}
          actions={
            <>
              <Button type="button" variant="ghost" onClick={() => setIsModalOpen(false)}>
                ביטול
              </Button>
              <Button type="submit" disabled={isSaving}>
                {isSaving ? "יוצר..." : "צור"}
              </Button>
            </>
          }
        >
          <label className="field-label">
            שם
            <input className="field" name="name" required minLength={2} maxLength={80} placeholder="לדוגמה: שכונת הדקל" />
          </label>
          <label className="field-label">
            תיאור
            <textarea className="field" name="description" rows={4} maxLength={1000} placeholder="תיאור קצר של הפרויקט" />
          </label>
          {companies.length ? (
            <label className="field-label">
              חברה
              <select className="field" name="companyId" required defaultValue={companies[0].id}>
                {companies.map((company) => (
                  <option key={company.id} value={company.id}>
                    {company.name}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
          <label className="field-label">
            שלב ראשוני
            <select className="field" name="stage" defaultValue={STARTING_STAGES[0]}>
              {STARTING_STAGES.map((stage) => (
                <option key={stage} value={stage}>
                  {stage}
                </option>
              ))}
            </select>
          </label>
        </Modal>
      ) : null}
    </DeveloperLayout>
  );
}
