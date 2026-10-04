import { ProjectDetailView } from "@/app/developer/projects/[id]/ProjectDetailView";
import { getBuildingStats, getDocuments, getProject, getResidentsTable } from "@/lib/data/queries";

export const dynamic = "force-dynamic";

// One demo project for now: the [id] segment is kept for the URL shape, the data is the company's project.
export default async function DeveloperProjectDetailPage() {
  const project = await getProject();
  const [documents, residents, buildings] = await Promise.all([getDocuments(project.id), getResidentsTable(project.id), getBuildingStats(project.id)]);

  return <ProjectDetailView project={project} documents={documents} residents={residents} buildings={buildings} />;
}
