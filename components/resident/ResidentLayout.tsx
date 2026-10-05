"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { AnimatedPage } from "@/components/ui/AnimatedPage";
import { BrandMark } from "@/components/ui/BrandMark";
import { ErrorState } from "@/components/ui/ErrorState";
import { LoadingSkeleton } from "@/components/ui/LoadingSkeleton";
import { LogoutButton } from "@/components/ui/LogoutButton";
import { mockCompany } from "@/lib/mock/data";
import { useMockSession } from "@/lib/mock/session";

type NavKey = "dashboard" | "apartment" | "documents" | "sign" | "completed";

const navItems: { key: NavKey; href: string; label: string; icon: string; desktopOnly?: boolean }[] = [
  { key: "dashboard", href: "/dashboard", label: "דשבורד", icon: "⌂" },
  { key: "apartment", href: "/apartment", label: "דירה", icon: "◰" },
  { key: "documents", href: "/documents", label: "מסמכים", icon: "▤" },
  { key: "sign", href: "/sign", label: "חתימה", icon: "✍" },
  { key: "completed", href: "/completed-projects", label: "פרויקטים קודמים", icon: "★", desktopOnly: true },
];

type ResidentLayoutProps = {
  children: ReactNode;
  active: NavKey;
};

export function ResidentLayout({ children, active }: ResidentLayoutProps) {
  const { account, resident, variant, setVariant } = useMockSession();
  const firstName = (account?.name ?? resident.name).split(" ")[0];

  let content = children;

  if (variant === "loading") {
    content = <LoadingSkeleton />;
  } else if (variant === "error") {
    content = <ErrorState onRetry={() => setVariant("unsigned")} />;
  }

  return (
    <div className="page-shell">
      <header className="header">
        <div className="container header-inner">
          <Link className="brand" href="/dashboard">
            <BrandMark name={mockCompany.name} logoUrl={mockCompany.logoUrl} />
          </Link>
          <nav className="top-nav" aria-label="ניווט דייר">
            {navItems.map((item) => (
              <Link key={item.key} className={active === item.key ? "active" : ""} href={item.href} aria-current={active === item.key ? "page" : undefined}>
                {item.label}
              </Link>
            ))}
          </nav>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <span className="muted">שלום, {firstName}</span>
            <LogoutButton className="button ghost" />
          </div>
        </div>
      </header>
      <main className="container resident-main">
        <AnimatedPage>{content}</AnimatedPage>
      </main>
      <nav className="bottom-nav" aria-label="ניווט דייר">
        {navItems
          .filter((item) => !item.desktopOnly)
          .map((item) => (
            <Link key={item.key} className={active === item.key ? "active" : ""} href={item.href} aria-current={active === item.key ? "page" : undefined}>
              <span aria-hidden="true" className="bottom-nav-icon">
                {item.icon}
              </span>
              {item.label}
            </Link>
          ))}
      </nav>
    </div>
  );
}
