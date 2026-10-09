import { notFound } from "next/navigation";
import { ProjectDetailView } from "@/app/developer/projects/[id]/ProjectDetailView";
import { getBuildingStats, getDocuments, getProjects, getResidentsTable } from "@/lib/data/queries";

export const dynamic = "force-dynamic";

type DeveloperProjectDetailPageProps = {
  params: Promise<{ id: string }>;
};

export default async function DeveloperProjectDetailPage({ params }: DeveloperProjectDetailPageProps) {
  const { id } = await params;
  // Looked up in the visible list (RLS) so an unknown or foreign id is a 404, not a query error.
  const project = (await getProjects()).find((item) => item.id === id);
  if (!project) notFound();

  const [documents, residents, buildings] = await Promise.all([getDocuments(project.id), getResidentsTable(project.id), getBuildingStats(project.id)]);
  return <ProjectDetailView key={project.id} project={project} documents={documents} residents={residents} buildings={buildings} />;
}
