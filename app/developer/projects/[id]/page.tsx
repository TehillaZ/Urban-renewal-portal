import { notFound } from "next/navigation";
import { ProjectDetailView, type Tab } from "@/app/developer/projects/[id]/ProjectDetailView";
import { LiveRefresh } from "@/components/ui/LiveRefresh";
import { getBuildingStats, getDocuments, getProjects, getResidentsTable } from "@/lib/data/queries";

export const dynamic = "force-dynamic";

type DeveloperProjectDetailPageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string }>;
};

const TABS: Tab[] = ["residents", "buildings", "documents", "settings", "timeline"];

export default async function DeveloperProjectDetailPage({ params, searchParams }: DeveloperProjectDetailPageProps) {
  const [{ id }, { tab }] = await Promise.all([params, searchParams]);
  // Looked up in the visible list (RLS) so an unknown or foreign id is a 404, not a query error.
  const project = (await getProjects()).find((item) => item.id === id);
  if (!project) notFound();

  const [documents, residents, buildings] = await Promise.all([getDocuments(project.id), getResidentsTable(project.id), getBuildingStats(project.id)]);
  // ?tab=buildings etc. opens that tab (links from the dashboard and the resident form).
  const initialTab = TABS.find((item) => item === tab);
  return (
    <>
      <ProjectDetailView key={project.id} project={project} documents={documents} residents={residents} buildings={buildings} initialTab={initialTab} />
      <LiveRefresh projectId={project.id} />
    </>
  );
}
