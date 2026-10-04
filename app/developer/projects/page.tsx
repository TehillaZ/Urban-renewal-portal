import { DeveloperProjectsView } from "@/app/developer/projects/DeveloperProjectsView";
import { getProject } from "@/lib/data/queries";

export const dynamic = "force-dynamic";

export default async function DeveloperProjectsPage() {
  return <DeveloperProjectsView project={await getProject()} />;
}
