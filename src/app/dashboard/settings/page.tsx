"use client";

import DashboardLayout from "../components/DashboardLayout";
import DashboardHeader from "../components/DashboardHeader";
import UserManagementCard from "../components/UserManagementCard";
import ViewCard from "../components/ViewCard";

export default function SettingsPage() {
  return (
    <DashboardLayout>
      <DashboardHeader />

      {/* Page Title */}
      <div className="mb-6">
        <h2
          className="text-xl lg:text-2xl font-bold text-[#1E293B]"
          style={{
            fontFamily: "DM Sans",
            fontWeight: 700,
            letterSpacing: "-2%",
          }}
        >
          Settings
        </h2>
      </div>

      {/* Settings Content */}
      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
        {/* User Management Card */}
        <UserManagementCard />
        <ViewCard />

        {/* Placeholder for additional settings cards */}
        {/* Add more cards here as needed */}
      </div>
    </DashboardLayout>
  );
}
