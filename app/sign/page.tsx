import { SignView } from "@/app/sign/SignView";
import { getCurrentResident, getDocuments, getProject } from "@/lib/data/queries";

export const dynamic = "force-dynamic";

export default async function SignPage() {
  const resident = await getCurrentResident();
  const [project, documents] = await Promise.all([getProject(resident.projectId), getDocuments(resident.projectId)]);
  // The text the resident signs is the project's agreement document, written by the developer.
  const agreement = documents.find((document) => document.type === "agreement") ?? null;

  return <SignView resident={resident} projectName={project.name} agreement={agreement} />;
}
