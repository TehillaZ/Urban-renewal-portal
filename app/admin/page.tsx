import { AdminLayout } from "@/components/admin/AdminLayout";
import { CompanyManager } from "@/components/admin/CompanyManager";
import { KpiCard } from "@/components/developer/KpiCard";
import { LiveRefresh } from "@/components/ui/LiveRefresh";
import { getCompanyStats } from "@/lib/data/queries";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const companies = await getCompanyStats();
  const totalProjects = companies.reduce((sum, company) => sum + company.projects, 0);
  const totalResidents = companies.reduce((sum, company) => sum + company.residents, 0);

  return (
    <AdminLayout title="מערכת Renewal — אדמין">
      <div style={{ display: "grid", gap: 22 }}>
        <div className="grid three-col">
          <KpiCard label="חברות" value={companies.length} />
          <KpiCard label="פרויקטים" value={totalProjects} />
          <KpiCard label="דיירים" value={totalResidents.toLocaleString("he-IL")} />
        </div>
        <CompanyManager companies={companies} />
      </div>
      <LiveRefresh />
    </AdminLayout>
  );
}
