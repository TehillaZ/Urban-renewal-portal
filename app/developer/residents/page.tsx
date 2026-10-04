import { DeveloperLayout } from "@/components/developer/DeveloperLayout";
import { ResidentDirectory } from "@/components/developer/ResidentDirectory";
import { Card } from "@/components/ui/Card";

type DeveloperResidentsPageProps = {
  searchParams: Promise<{ building?: string }>;
};

export default async function DeveloperResidentsPage({ searchParams }: DeveloperResidentsPageProps) {
  const { building } = await searchParams;

  return (
    <DeveloperLayout title="ניהול דיירים">
      <Card>
        <div style={{ padding: 24 }}>
          <ResidentDirectory initialBuilding={building ?? "all"} />
        </div>
      </Card>
    </DeveloperLayout>
  );
}
