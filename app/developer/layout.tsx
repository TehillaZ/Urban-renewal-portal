import type { ReactNode } from "react";
import { ActiveProjectProvider } from "@/components/developer/ActiveProject";
import { findActiveProject, getProjects } from "@/lib/data/queries";

// Shares the project list and the active project with the sidebar picker on every developer screen.
export default async function DeveloperAreaLayout({ children }: { children: ReactNode }) {
  const [projects, active] = await Promise.all([getProjects(), findActiveProject()]);
  return (
    <ActiveProjectProvider value={{ projects: projects.map(({ id, name }) => ({ id, name })), activeProjectId: active?.id ?? "" }}>
      {children}
    </ActiveProjectProvider>
  );
}
