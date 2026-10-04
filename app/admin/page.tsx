import { AdminLayout } from "@/components/admin/AdminLayout";
import { KpiCard } from "@/components/developer/KpiCard";
import { Card } from "@/components/ui/Card";
import { mockCompanies } from "@/lib/mock/data";

export default function AdminPage() {
  const totalProjects = mockCompanies.reduce((sum, company) => sum + company.projects, 0);
  const totalResidents = mockCompanies.reduce((sum, company) => sum + company.residents, 0);

  return (
    <AdminLayout title="מערכת Renewal — אדמין">
      <div style={{ display: "grid", gap: 22 }}>
        <div className="grid three-col">
          <KpiCard label="חברות" value={mockCompanies.length} />
          <KpiCard label="פרויקטים" value={totalProjects} />
          <KpiCard label="דיירים" value={totalResidents.toLocaleString("he-IL")} />
        </div>

        <Card>
          <div style={{ padding: 24 }}>
            <h2 style={{ marginTop: 0 }}>חברות</h2>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>חברה</th>
                    <th>פרויקטים</th>
                    <th>דיירים</th>
                    <th>שיעור חתימות</th>
                    <th>פעולות</th>
                  </tr>
                </thead>
                <tbody>
                  {mockCompanies.map((company) => (
                    <tr key={company.name}>
                      <td>{company.name}</td>
                      <td>{company.projects}</td>
                      <td>{company.residents}</td>
                      <td>{company.signatureRate}%</td>
                      <td>
                        <button className="button ghost" type="button">
                          ···
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </Card>
      </div>
    </AdminLayout>
  );
}
