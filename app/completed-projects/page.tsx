import { CompletedProjectsView } from "@/app/completed-projects/CompletedProjectsView";
import { getCompletedProjects } from "@/lib/data/queries";

export const dynamic = "force-dynamic";

export default async function CompletedProjectsPage() {
  return <CompletedProjectsView projects={await getCompletedProjects()} />;
}
