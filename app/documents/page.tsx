import { DocumentsView } from "@/app/documents/DocumentsView";
import { getApartmentFuture, getCurrentResident, getDocuments, getProject } from "@/lib/data/queries";

export const dynamic = "force-dynamic";

export default async function DocumentsPage() {
  const resident = await getCurrentResident();
  const [documents, apartment, project] = await Promise.all([
    getDocuments(resident.projectId),
    getApartmentFuture(resident.id),
    getProject(resident.projectId),
  ]);

  return <DocumentsView documents={documents} resident={resident} apartment={apartment} projectName={project.name} />;
}
