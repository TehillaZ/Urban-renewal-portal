import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ProjectDetails } from "@/components/resident/ProjectDetails";
import { mockCompletedProjects } from "@/lib/mock/data";

type ProjectPageProps = {
  params: Promise<{ id: string }>;
};

export function generateStaticParams() {
  return mockCompletedProjects.map((project) => ({ id: project.id }));
}

export default async function CompletedProjectPage({ params }: ProjectPageProps) {
  const { id } = await params;
  const project = mockCompletedProjects.find((item) => item.id === id);

  if (!project) {
    notFound();
  }

  return (
    // The representative apartment's 3D tour reads ?tour=1 (useSearchParams).
    <Suspense fallback={null}>
      <ProjectDetails project={project} otherProjects={mockCompletedProjects.filter((item) => item.id !== id)} />
    </Suspense>
  );
}
