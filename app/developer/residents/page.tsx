import { DeveloperLayout } from "@/components/developer/DeveloperLayout";
import { ResidentDirectory } from "@/components/developer/ResidentDirectory";
import { Card } from "@/components/ui/Card";
import { LiveRefresh } from "@/components/ui/LiveRefresh";
import { getActiveProject, getBuildingStats, getResidentsTable } from "@/lib/data/queries";

type DeveloperResidentsPageProps = {
  searchParams: Promise<{ building?: string }>;
};

export const dynamic = "force-dynamic";

export default async function DeveloperResidentsPage({ searchParams }: DeveloperResidentsPageProps) {
  const { building } = await searchParams;
  const project = await getActiveProject();
  const [residents, buildings] = await Promise.all([getResidentsTable(project.id), getBuildingStats(project.id)]);

  return (
    <DeveloperLayout title="ניהול דיירים">
      <Card>
        <div style={{ padding: 24 }}>
          <ResidentDirectory projectId={project.id} residents={residents} buildings={buildings} initialBuilding={building ?? "all"} />
        </div>
      </Card>
      <LiveRefresh projectId={project.id} />
    </DeveloperLayout>
  );
}
