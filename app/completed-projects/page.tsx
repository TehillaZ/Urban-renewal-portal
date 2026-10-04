"use client";

import Link from "next/link";
import { useState } from "react";
import { ProjectCard } from "@/components/resident/ProjectCard";
import { ResidentLayout } from "@/components/resident/ResidentLayout";
import { FilterChips } from "@/components/ui/FilterChips";
import { mockCompletedProjects } from "@/lib/mock/data";

type Category = "all" | "מגורים" | "מסחרי";

const categoryOptions: { value: Category; label: string }[] = [
  { value: "all", label: "הכל" },
  { value: "מגורים", label: "מגורים" },
  { value: "מסחרי", label: "מסחרי" },
];

export default function CompletedProjectsPage() {
  const [category, setCategory] = useState<Category>("all");
  const projects = mockCompletedProjects.filter((project) => category === "all" || project.category === category);

  return (
    <ResidentLayout active="completed">
      <div style={{ display: "grid", gap: 22 }}>
        <div>
          <Link className="muted back-link" href="/dashboard">
            → חזרה לדשבורד
          </Link>
          <h1 className="section-title" style={{ marginTop: 8 }}>
            פרויקטים שהסתיימו
          </h1>
          <p className="muted" style={{ marginBottom: 0 }}>
            פרויקטים שהחברה כבר השלימה — הבניין שנבנה ודירה מייצגת מכל פרויקט.
          </p>
        </div>

        <FilterChips label="סינון לפי קטגוריה" options={categoryOptions} value={category} onChange={setCategory} />

        <div className="project-grid">
          {projects.map((project) => (
            <ProjectCard key={project.id} project={project} />
          ))}
        </div>
      </div>
    </ResidentLayout>
  );
}
