import { DeveloperLayout } from "@/components/developer/DeveloperLayout";
import { ShowcaseManager } from "@/components/developer/ShowcaseManager";
import { Card } from "@/components/ui/Card";
import { getApartmentTypes, getCompanySettings, getCompletedProjects } from "@/lib/data/queries";

export const dynamic = "force-dynamic";

// The company's completed projects — what residents see under "previous projects" (before/after + example apartment).
export default async function DeveloperShowcasePage() {
  const company = await getCompanySettings();
  if (!company) {
    return (
      <DeveloperLayout title="פרויקטים שהסתיימו">
        <Card>
          <p className="muted" style={{ margin: 0, padding: 24 }}>
            אין עדיין חברה. אדמין: היכנסו לחברה מהדשבורד כדי לנהל את הפרויקטים שלה.
          </p>
        </Card>
      </DeveloperLayout>
    );
  }
  const [projects, types] = await Promise.all([getCompletedProjects(company.id), getApartmentTypes()]);
  return (
    <DeveloperLayout title="פרויקטים שהסתיימו">
      <ShowcaseManager key={company.id} companyId={company.id} projects={projects} types={types} />
    </DeveloperLayout>
  );
}
