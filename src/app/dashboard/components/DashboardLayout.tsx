"use client";

import React from "react";
import { usePathname } from "next/navigation";
import Sidebar from "./Sidebar";
import { useSidebar } from "../context/SidebarContext";
import { usePaymentModal } from "../context/PaymentModalContext";
import { PaymentModal } from "./PaymentModal";
import { AddServiceModal } from "./AddServiceModal";
import AddExpenseModal from "../expenses/components/AddExpenseModal";
import DemoBar from "./DemoBar";
import MobileTabBar from "./MobileTabBar";

const DashboardLayoutContent = ({
  children,
  noPadding,
}: {
  children: React.ReactNode;
  noPadding?: boolean;
}) => {
  const pathname = usePathname();
  const { isCollapsed } = useSidebar();
  const { isOpen, modalType, closeModal } = usePaymentModal();

  // Forms use the whole screen on phones: no tabs to tap by accident mid-entry
  const showTabs = !/\/(new|create)$/.test(pathname);

  // TODO: Replace with actual user data from authentication context
  const currentUserTier = "premium"; // Default to premium to show all options
  const currentUserRole = "admin"; // Default role

  return (
    <div className="app-shell flex h-dvh bg-[#F6F7FB] font-sans" data-tabs={showTabs ? "on" : "off"}>
      {showTabs && <MobileTabBar />}
      <Sidebar
        currentPath={pathname}
        userTier={currentUserTier}
        userRole={currentUserRole}
      />
      <main
        className={`app-main flex-1 min-w-0 overflow-auto transition-all duration-300 ease-out relative ${isCollapsed ? "lg:ml-[76px]" : "lg:ml-[264px]"
          }`}
      >
        <DemoBar />
        <div className={`w-full ${noPadding ? "" : "px-4 pb-6 sm:px-6 lg:px-8 lg:pb-8"}`}>{children}</div>

        {/* Payment Modals - Rendered inside main content area */}
        {modalType === 'ADD_SERVICE' ? (
          <AddServiceModal isOpen={isOpen} onClose={closeModal} />
        ) : modalType === 'ADD_EXPENSE' ? (
          <AddExpenseModal isOpen={isOpen} onClose={closeModal} onSuccess={() => window.dispatchEvent(new Event('kf:expense-added'))} />
        ) : modalType && (
          <PaymentModal isOpen={isOpen} onClose={closeModal} type={modalType as 'IN' | 'OUT'} />
        )}
      </main>
    </div>
  );
};

const DashboardLayout = ({ children, noPadding }: { children: React.ReactNode, noPadding?: boolean }) => {
  return <DashboardLayoutContent noPadding={noPadding}>{children}</DashboardLayoutContent>;
};

export const DashboardHeader = ({
  children,
}: {
  children: React.ReactNode;
}) => {
  return (
    <div className="flex flex-col md:flex-row justify-between items-center mb-6 gap-4">
      {children}
    </div>
  );
};

export const FilterButtons = () => {
  return (
    <div className="flex items-center gap-2 flex-wrap justify-center md:justify-start">
      {[
        "Today",
        "Yesterday",
        "This week",
        "This month",
        "This year",
        "Custom",
      ].map((filter, i) => (
        <button
          key={filter}
          className={`px-3 py-1 text-xs font-semibold rounded-full ${i === 0 ? "bg-pink-100 text-pink-700" : "bg-white text-gray-600"
            }`}
        >
          {filter}
        </button>
      ))}
    </div>
  );
};

export const CardGrid = ({ children }: { children: React.ReactNode }) => {
  return (
    <div className="flex flex-col gap-5 pt-0 pb-4 sm:pb-6">{children}</div>
  );
};

export const CardRow = ({ children, className = "" }: { children: React.ReactNode, className?: string }) => {
  return (
    <div className={`flex items-stretch justify-between gap-4 md:gap-6 ${className}`}>
      {children}
    </div>
  );
};

export const CardColumn = ({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) => {
  return <div className={`flex flex-col gap-6 ${className}`}>{children}</div>;
};

export default DashboardLayout;
