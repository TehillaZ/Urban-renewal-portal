import { DeveloperProjectsView } from "@/app/developer/projects/DeveloperProjectsView";
import { getAccount } from "@/lib/auth/session";
import { getCompanies, getProjects } from "@/lib/data/queries";

export const dynamic = "force-dynamic";

export default async function DeveloperProjectsPage() {
  const account = await getAccount();
  // An admin creates projects for any company, so the form asks which one.
  const [projects, companies] = await Promise.all([getProjects(), account?.role === "admin" ? getCompanies() : []]);
  return <DeveloperProjectsView projects={projects} companies={companies} />;
}
