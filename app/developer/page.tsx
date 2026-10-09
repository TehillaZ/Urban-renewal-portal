import { DeveloperDashboardView } from "@/app/developer/DeveloperDashboardView";
import { getActiveProject, getBuildingStats, getDeveloperStats, getRecentEvents } from "@/lib/data/queries";

export const dynamic = "force-dynamic";

export default async function DeveloperDashboardPage() {
  const project = await getActiveProject();
  const [stats, buildings, events] = await Promise.all([getDeveloperStats(project.id), getBuildingStats(project.id), getRecentEvents(project.id)]);

  return <DeveloperDashboardView project={project} stats={stats} buildings={buildings} events={events} />;
}
