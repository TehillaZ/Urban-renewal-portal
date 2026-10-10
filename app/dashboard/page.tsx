import { DashboardView } from "@/app/dashboard/DashboardView";
import { findApartmentFuture, getCurrentResident, getDocuments, getProject, getProjectUpdates } from "@/lib/data/queries";

// Always render with fresh data (signature % changes live).
export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const resident = await getCurrentResident();
  const [project, apartment, documents, updates] = await Promise.all([
    getProject(resident.projectId),
    findApartmentFuture(resident.id),
    getDocuments(resident.projectId),
    getProjectUpdates(resident),
  ]);

  return <DashboardView resident={resident} project={project} apartment={apartment} documentCount={documents.length} updates={updates} />;
}
