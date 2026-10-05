import type { Metadata } from "next";
import { DevToolbar } from "@/components/ui/DevToolbar";
import { getAccount } from "@/lib/auth/session";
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
  const account = await getAccount();

  return (
    <html lang="he" dir="rtl">
      <body>
        <MockSessionProvider account={account ? { role: account.role, name: account.name, email: account.email } : null}>
          {children}
          <DevToolbar />
        </MockSessionProvider>
      </body>
    </html>
  );
}
