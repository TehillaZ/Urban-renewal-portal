import { DeveloperDocumentsView } from "@/app/developer/documents/DeveloperDocumentsView";
import { getActiveProject, getDocuments } from "@/lib/data/queries";

export const dynamic = "force-dynamic";

export default async function DeveloperDocumentsPage() {
  const project = await getActiveProject();
  return <DeveloperDocumentsView key={project.id} projectId={project.id} projectName={project.name} documents={await getDocuments(project.id)} />;
}
