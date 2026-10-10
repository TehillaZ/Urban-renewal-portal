import type { ReactNode } from "react";
import { SidebarLayout } from "@/components/ui/SidebarLayout";

const navItems = [
  { href: "/admin", label: "דשבורד" },
  { href: "/admin/analytics", label: "אנליטיקות" },
  { href: "/admin/staff", label: "צוות והרשאות" },
];

type AdminLayoutProps = {
  children: ReactNode;
  title: string;
  action?: ReactNode;
};

export function AdminLayout({ children, title, action }: AdminLayoutProps) {
  return (
    <SidebarLayout brand="Renewal Admin" brandHref="/admin" navLabel="ניווט אדמין" navItems={navItems} title={title} action={action}>
      {children}
    </SidebarLayout>
  );
}
