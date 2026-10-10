import type { Metadata } from "next";
import { CompanyBrandProvider } from "@/components/ui/BrandMark";
import { DevToolbar } from "@/components/ui/DevToolbar";
import { getAccount } from "@/lib/auth/session";
import { getCompanySettings } from "@/lib/data/queries";
import { MockSessionProvider } from "@/lib/mock/session";
import "./globals.css";

export const metadata: Metadata = {
  title: "Renewal | פינוי-בינוי",
  description: "Resident portal for urban-renewal (Pinuy-Binuy) projects.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [account, company] = await Promise.all([getAccount(), getCompanySettings()]);

  return (
    <html lang="he" dir="rtl">
      <body>
        <MockSessionProvider account={account ? { role: account.role, name: account.name, email: account.email } : null}>
          <CompanyBrandProvider value={company ? { name: company.name, logoUrl: company.logoUrl } : null}>
            {children}
            <DevToolbar />
          </CompanyBrandProvider>
        </MockSessionProvider>
      </body>
    </html>
  );
}
