import type { ReactNode } from "react";
import { ProjectPicker, ViewedCompanyBanner } from "@/components/developer/ActiveProject";
import { CompanyBrandMark } from "@/components/ui/BrandMark";
import { SidebarLayout } from "@/components/ui/SidebarLayout";

const navItems = [
  { href: "/developer", label: "דשבורד" },
  { href: "/developer/projects", label: "פרויקטים" },
  { href: "/developer/residents", label: "דיירים" },
  { href: "/developer/documents", label: "מסמכים" },
  { href: "/developer/showcase", label: "פרויקטים שהסתיימו" },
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
      brand={<CompanyBrandMark />}
      brandHref="/developer"
      navLabel="ניווט יזם"
      navItems={navItems}
      sidebarTop={
        <>
          <ViewedCompanyBanner />
          <ProjectPicker />
        </>
      }
      title={title}
      action={action}
    >
      {children}
    </SidebarLayout>
  );
}
