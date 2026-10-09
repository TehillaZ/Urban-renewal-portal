import type { ReactNode } from "react";
import { ProjectPicker } from "@/components/developer/ActiveProject";
import { BrandMark } from "@/components/ui/BrandMark";
import { SidebarLayout } from "@/components/ui/SidebarLayout";
import { mockCompany } from "@/lib/mock/data";

const navItems = [
  { href: "/developer", label: "דשבורד" },
  { href: "/developer/projects", label: "פרויקטים" },
  { href: "/developer/residents", label: "דיירים" },
  { href: "/developer/documents", label: "מסמכים" },
  { href: "/developer/settings", label: "הגדרות", separated: true },
];

type DeveloperLayoutProps = {
  children: ReactNode;
  title: string;
  action?: ReactNode;
};

export function DeveloperLayout({ children, title, action }: DeveloperLayoutProps) {
  return (
    <SidebarLayout
      brand={<BrandMark name={mockCompany.name} logoUrl={mockCompany.logoUrl} />}
      brandHref="/developer"
      navLabel="ניווט יזם"
      navItems={navItems}
      sidebarTop={<ProjectPicker />}
      title={title}
      action={action}
    >
      {children}
    </SidebarLayout>
  );
}
