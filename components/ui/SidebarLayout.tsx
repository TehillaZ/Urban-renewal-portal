"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { useState } from "react";
import { AnimatedPage } from "@/components/ui/AnimatedPage";
import { LogoutButton } from "@/components/ui/LogoutButton";

export type SidebarNavItem = {
  href: string;
  label: string;
  separated?: boolean;
};

type SidebarLayoutProps = {
  brand: ReactNode;
  brandHref: string;
  navLabel: string;
  navItems: SidebarNavItem[];
  /** Shown between the brand and the nav, e.g. the developer's project picker. */
  sidebarTop?: ReactNode;
  title: string;
  action?: ReactNode;
  children: ReactNode;
};

// Shared shell for the developer and admin panels: fixed sidebar on desktop, drawer on mobile.
export function SidebarLayout({ brand, brandHref, navLabel, navItems, sidebarTop, title, action, children }: SidebarLayoutProps) {
  const pathname = usePathname();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // The most specific matching href wins, so /developer/projects/1 highlights "projects", not "dashboard".
  const activeHref = navItems
    .map((item) => item.href)
    .filter((href) => pathname === href || pathname.startsWith(`${href}/`))
    .sort((a, b) => b.length - a.length)[0];

  return (
    <div className={`dev-layout ${isSidebarOpen ? "sidebar-open" : ""}`}>
      {isSidebarOpen ? <button className="sidebar-backdrop" type="button" aria-label="סגור ניווט" onClick={() => setIsSidebarOpen(false)} /> : null}
      <aside className="sidebar">
        <Link className="brand" href={brandHref}>
          {brand}
        </Link>
        {sidebarTop}
        <nav className="sidebar-nav" aria-label={navLabel}>
          {navItems.map((item) => (
            <div key={item.href}>
              {item.separated ? <div className="divider" /> : null}
              <Link
                className={item.href === activeHref ? "active" : ""}
                aria-current={item.href === activeHref ? "page" : undefined}
                href={item.href}
                onClick={() => setIsSidebarOpen(false)}
              >
                {item.label}
              </Link>
            </div>
          ))}
          <LogoutButton className="sidebar-logout" onClick={() => setIsSidebarOpen(false)} />
        </nav>
      </aside>
      <main className="dev-content">
        <div className="dev-page-header">
          <div className="dev-title-row">
            <button className="sidebar-toggle" type="button" aria-label="פתח ניווט" onClick={() => setIsSidebarOpen(true)}>
              ☰
            </button>
            <h1 className="section-title">{title}</h1>
          </div>
          {action}
        </div>
        <AnimatedPage>{children}</AnimatedPage>
      </main>
    </div>
  );
}
