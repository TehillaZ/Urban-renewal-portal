import type { ReactNode } from "react";
import { ActiveProjectProvider } from "@/components/developer/ActiveProject";
import { findActiveProject, getProjects, getViewedCompany } from "@/lib/data/queries";

// Shares the project list and the active project with the sidebar picker on every developer screen.
export default async function DeveloperAreaLayout({ children }: { children: ReactNode }) {
  const [projects, active, viewedCompany] = await Promise.all([getProjects(), findActiveProject(), getViewedCompany()]);
  return (
    <ActiveProjectProvider value={{ projects: projects.map(({ id, name }) => ({ id, name })), activeProjectId: active?.id ?? "", viewedCompany }}>
      {children}
    </ActiveProjectProvider>
  );
}
