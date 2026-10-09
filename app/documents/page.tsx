import { DocumentsView } from "@/app/documents/DocumentsView";
import { findApartmentFuture, getCurrentResident, getDocuments } from "@/lib/data/queries";

export const dynamic = "force-dynamic";

export default async function DocumentsPage() {
  const resident = await getCurrentResident();
  const [documents, apartment] = await Promise.all([getDocuments(resident.projectId), findApartmentFuture(resident.id)]);

  return <DocumentsView documents={documents} resident={resident} apartment={apartment} />;
}
