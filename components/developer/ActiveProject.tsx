"use client";

import { useRouter } from "next/navigation";
import { createContext, useContext, useTransition, type ReactNode } from "react";
import { exitCompany, setActiveProject } from "@/lib/data/actions";

export type ProjectOption = { id: string; name: string };

type ActiveProjectContextValue = {
  projects: ProjectOption[];
  activeProjectId: string;
  /** The company an admin entered from the admin dashboard; null for developers and for an admin seeing all companies. */
  viewedCompany: { id: string; name: string } | null;
};

// app/developer/layout.tsx loads the project list on the server and shares it with the picker through this context.
const ActiveProjectContext = createContext<ActiveProjectContextValue | null>(null);

export function ActiveProjectProvider({ value, children }: { value: ActiveProjectContextValue; children: ReactNode }) {
  return <ActiveProjectContext.Provider value={value}>{children}</ActiveProjectContext.Provider>;
}

/** Null outside app/developer (e.g. the admin screens, which have no project picker). */
export function useActiveProject() {
  return useContext(ActiveProjectContext);
}

/** Sidebar strip while an admin works inside one company, with the way back to the admin dashboard. */
export function ViewedCompanyBanner() {
  const router = useRouter();
  const context = useActiveProject();
  const [isPending, startTransition] = useTransition();
  if (!context?.viewedCompany) return null;

  function handleExit() {
    startTransition(async () => {
      await exitCompany();
      router.push("/admin");
    });
  }

  return (
    <div className="viewed-company">
      <span className="muted">צופה כאדמין ב-</span>
      <strong>{context.viewedCompany.name}</strong>
      <button className="button ghost" type="button" onClick={handleExit} disabled={isPending}>
        {isPending ? "יוצא..." : "חזרה לאדמין"}
      </button>
    </div>
  );
}

/** Sidebar select for the active project. Hidden when there is only one project to pick. */
export function ProjectPicker() {
  const router = useRouter();
  const context = useActiveProject();
  const [isPending, startTransition] = useTransition();
  if (!context || context.projects.length < 2) return null;

  function handleChange(projectId: string) {
    startTransition(async () => {
      await setActiveProject(projectId);
      router.refresh();
    });
  }

  return (
    <label className="field-label project-picker">
      פרויקט פעיל
      <select
        className="field"
        value={context.activeProjectId}
        disabled={isPending}
        onChange={(event) => handleChange(event.target.value)}
      >
        {context.projects.map((project) => (
          <option key={project.id} value={project.id}>
            {project.name}
          </option>
        ))}
      </select>
    </label>
  );
}
