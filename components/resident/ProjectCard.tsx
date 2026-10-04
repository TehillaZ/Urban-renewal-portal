import Image from "next/image";
import Link from "next/link";
import { apartmentTotals } from "@/lib/apartment/plan";
import type { CompletedProject } from "@/lib/mock/data";

// Completed-project card: the finished building first, a few facts, one clear action.
export function ProjectCard({ project }: { project: CompletedProject }) {
  const apartment = project.representativeApartment;

  return (
    <Link className="project-card" href={`/completed-projects/${project.id}`}>
      <div className="project-card-media">
        <Image src={project.afterImageUrl} unoptimized={project.afterImageUrl.endsWith(".svg")} alt={`${project.name} — הבניין לאחר הפרויקט`} fill sizes="(max-width: 900px) 100vw, 33vw" />
        <span className="project-card-status">✓ הושלם</span>
      </div>
      <div className="project-card-body">
        <h2>{project.name}</h2>
        <p className="muted">
          {project.category} · {project.units} יח״ד · {project.duration} ביצוע
        </p>
        {apartment ? <p className="project-card-apartment">◰ כולל דירה מייצגת · {apartmentTotals(apartment.rooms).roomCount} חדרים</p> : null}
        <span className="project-card-cta">לצפייה בפרויקט ←</span>
      </div>
    </Link>
  );
}
