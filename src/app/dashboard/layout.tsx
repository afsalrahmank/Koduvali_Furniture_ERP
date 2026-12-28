import type { Metadata } from "next";
import { DM_Sans } from "next/font/google";
import { DashboardProviders } from "./components/DashboardProviders";
import AuthGuard from "@/components/AuthGuard";

const dmSans = DM_Sans({ subsets: ["latin"], weight: ["400", "500", "600", "700"] });

export const metadata: Metadata = {
  title: "Dashboard | Koduvali Furniture",
  description: "Koduvali Furniture ERP - billing, inventory, sales and accounts",
};

export default function DashboardLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <AuthGuard>
      <section className={`${dmSans.className} min-h-screen bg-gray-50`}>
        <DashboardProviders>
          {children}
        </DashboardProviders>
      </section>
    </AuthGuard>
  );
}