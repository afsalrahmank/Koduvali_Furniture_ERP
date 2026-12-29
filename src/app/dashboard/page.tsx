"use client";

import DashboardLayout from "./components/DashboardLayout";
import DashboardHeader from "./components/DashboardHeader";
import { DashboardProvider } from "./context/DashboardContext";
import GlobalFilters from "./components/GlobalFilters";
import HomeDashboard from "./components/HomeDashboard";
import InstallBanner from "@/components/pwa/InstallBanner";

export default function DashboardPage() {
  return (
    <DashboardProvider>
      <DashboardLayout>
        <DashboardHeader />
        <InstallBanner />

        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-5 gap-4">
          <h2 className="text-xl lg:text-2xl font-bold text-[#0F172A] tracking-[-0.02em]">Sales Activity</h2>
          <GlobalFilters />
        </div>

        <HomeDashboard />
      </DashboardLayout>
    </DashboardProvider>
  );
}
