"use client";

import Image from "next/image";
import { createContext, useContext, useState, type ReactNode } from "react";
import type { CompanyBrand } from "@/lib/data/types";

/** Shown where no company is known yet (the login screen). */
export const APP_NAME = "Renewal";

type BrandMarkProps = {
  name: string;
  logoUrl?: string | null;
};

export function BrandMark({ name, logoUrl }: BrandMarkProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);

  if (!logoUrl || failedUrl === logoUrl) {
    return <span>{name}</span>;
  }

  return <Image className="brand-logo" src={logoUrl} unoptimized={logoUrl.endsWith(".svg")} alt={name} width={160} height={45} priority onError={() => setFailedUrl(logoUrl)} />;
}

// app/layout.tsx loads the logged-in user's company on the server and shares it with the portal headers.
const CompanyBrandContext = createContext<CompanyBrand | null>(null);

export function CompanyBrandProvider({ value, children }: { value: CompanyBrand | null; children: ReactNode }) {
  return <CompanyBrandContext.Provider value={value}>{children}</CompanyBrandContext.Provider>;
}

/** The logged-in user's company, or null (logged out, or an admin with no projects yet). */
export function useCompanyBrand() {
  return useContext(CompanyBrandContext);
}

/** The company's logo (or name) for the portal headers; the app name when there is no company. */
export function CompanyBrandMark() {
  const company = useCompanyBrand();
  return <BrandMark name={company?.name ?? APP_NAME} logoUrl={company?.logoUrl} />;
}
