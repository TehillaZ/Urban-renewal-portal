import { DeveloperProjectsView } from "@/app/developer/projects/DeveloperProjectsView";
import { LiveRefresh } from "@/components/ui/LiveRefresh";
import { getAccount } from "@/lib/auth/session";
import { getCompanies, getProjects, getViewedCompany } from "@/lib/data/queries";

export const dynamic = "force-dynamic";

export default async function DeveloperProjectsPage() {
  const account = await getAccount();
  // An admin creates projects for any company, so the form asks which one — or uses the company they entered.
  const viewed = await getViewedCompany();
  const [projects, companies] = await Promise.all([getProjects(), viewed ? [viewed] : account?.role === "admin" ? getCompanies() : []]);
  return (
    <>
      <DeveloperProjectsView projects={projects} companies={companies} />
      <LiveRefresh />
    </>
  );
}
