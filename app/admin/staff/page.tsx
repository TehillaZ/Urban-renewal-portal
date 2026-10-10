import { AdminLayout } from "@/components/admin/AdminLayout";
import { StaffManager } from "@/components/admin/StaffManager";
import { requireAccount } from "@/lib/auth/session";
import { dataSource } from "@/lib/data/source";
import { getCompanies, getStaff } from "@/lib/data/queries";

export const dynamic = "force-dynamic";

export default async function AdminStaffPage() {
  const [staff, companies] = await Promise.all([getStaff(), getCompanies()]);
  const currentEmail = dataSource === "supabase" ? (await requireAccount()).email.toLowerCase() : "";
  return (
    <AdminLayout title="צוות והרשאות">
      <StaffManager staff={staff} companies={companies} currentEmail={currentEmail} />
    </AdminLayout>
  );
}
