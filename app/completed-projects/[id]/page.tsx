import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ProjectDetails } from "@/components/resident/ProjectDetails";
import { getCompletedProjects } from "@/lib/data/queries";

type ProjectPageProps = {
  params: Promise<{ id: string }>;
};

export const dynamic = "force-dynamic";

export default async function CompletedProjectPage({ params }: ProjectPageProps) {
  const { id } = await params;
  const projects = await getCompletedProjects();
  const project = projects.find((item) => item.id === id);

  if (!project) {
    notFound();
  }

  return (
    // The representative apartment's 3D tour reads ?tour=1 (useSearchParams).
    <Suspense fallback={null}>
      <ProjectDetails project={project} otherProjects={projects.filter((item) => item.id !== id)} />
    </Suspense>
  );
}
