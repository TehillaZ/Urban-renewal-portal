import { DeveloperProjectsView } from "@/app/developer/projects/DeveloperProjectsView";
import { getProjects } from "@/lib/data/queries";

export const dynamic = "force-dynamic";

export default async function DeveloperProjectsPage() {
  return <DeveloperProjectsView projects={await getProjects()} />;
}
