import { SignView } from "@/app/sign/SignView";
import { getCurrentResident, getProject } from "@/lib/data/queries";

export const dynamic = "force-dynamic";

export default async function SignPage() {
  const resident = await getCurrentResident();
  const project = await getProject(resident.projectId);

  return <SignView resident={resident} projectName={project.name} />;
}
