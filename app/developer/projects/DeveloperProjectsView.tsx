"use client";

import Link from "next/link";
import type { FormEvent } from "react";
import { useState } from "react";
import { DeveloperLayout } from "@/components/developer/DeveloperLayout";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { Toast, useToast } from "@/components/ui/Toast";
import type { ProjectSummary as ProjectData } from "@/lib/data/types";

type ProjectSummary = {
  id: string;
  name: string;
  stage: string;
  totalResidents: number;
  signedCount: number;
  signaturePercentage: number;
};

const stageLabels: Record<string, string> = {
  planning: "תכנון",
  permit: "היתר",
  signing: "חתימות",
};

export function DeveloperProjectsView({ projects: initialProjects }: { projects: ProjectData[] }) {
  // "New project" still only adds a card in the browser; it is saved to the database in PLAN.md §15 step 2.
  const [projects, setProjects] = useState<ProjectSummary[]>(
    initialProjects.map((project) => ({
      id: project.id,
      name: project.name,
      stage: project.progressStage,
      totalResidents: project.totalResidents,
      signedCount: project.signedCount,
      signaturePercentage: project.signaturePercentage,
    })),
  );
  const [isModalOpen, setIsModalOpen] = useState(false);
  const { toast, showToast } = useToast();

  function handleCreateProject(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const name = String(formData.get("name") ?? "").trim();

    setProjects((current) => [
      ...current,
      {
        id: `draft-${current.length + 1}`,
        name,
        stage: stageLabels[String(formData.get("stage"))] ?? "תכנון",
        totalResidents: 0,
        signedCount: 0,
        signaturePercentage: 0,
      },
    ]);
    setIsModalOpen(false);
    showToast(`הפרויקט "${name}" נוצר בהצלחה`);
  }

  return (
    <DeveloperLayout title="פרויקטים" action={<Button onClick={() => setIsModalOpen(true)}>+ פרויקט חדש</Button>}>
      <div className="grid two-col">
        {projects.map((project) => (
          <Card key={project.id} interactive>
            <div style={{ display: "grid", gap: 18, padding: 24 }}>
              <div className="row-between" style={{ alignItems: "flex-start" }}>
                <div>
                  <h2 style={{ margin: 0 }}>{project.name}</h2>
                  <p className="muted" style={{ marginBottom: 0 }}>
                    {project.totalResidents ? `${project.totalResidents} דיירים · ${project.signedCount} חתומים` : "טיוטה — עדיין אין דיירים"}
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
              <Button type="submit">צור</Button>
            </>
          }
        >
          <label className="field-label">
            שם
            <input className="field" name="name" required placeholder="לדוגמה: שכונת הדקל" />
          </label>
          <label className="field-label">
            תיאור
            <textarea className="field" name="description" required rows={4} placeholder="תיאור קצר של הפרויקט" />
          </label>
          <label className="field-label">
            שלב ראשוני
            <select className="field" name="stage" defaultValue="planning">
              <option value="planning">תכנון</option>
              <option value="permit">היתר</option>
              <option value="signing">חתימות</option>
            </select>
          </label>
        </Modal>
      ) : null}
    </DeveloperLayout>
  );
}
