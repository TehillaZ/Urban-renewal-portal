import { DeveloperDocumentsView } from "@/app/developer/documents/DeveloperDocumentsView";
import { getDocuments, getProject } from "@/lib/data/queries";

export const dynamic = "force-dynamic";

export default async function DeveloperDocumentsPage() {
  const project = await getProject();
  return <DeveloperDocumentsView documents={await getDocuments(project.id)} projectName={project.name} />;
}
