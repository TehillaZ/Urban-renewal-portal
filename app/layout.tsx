import type { Metadata } from "next";
import { DevToolbar } from "@/components/ui/DevToolbar";
import { MockSessionProvider } from "@/lib/mock/session";
import "./globals.css";

export const metadata: Metadata = {
  title: "Renewal | פינוי-בינוי",
  description: "Mock-first UI for a smart renewal resident portal.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="he" dir="rtl">
      <body>
        <MockSessionProvider>
          {children}
          <DevToolbar />
        </MockSessionProvider>
      </body>
    </html>
  );
}
