"use client";

import { SettingsProvider } from "../settings/context/SettingsContext";
import { PaymentModalProvider } from "../context/PaymentModalContext";
import { SidebarProvider } from "../context/SidebarContext";

export function DashboardProviders({ children }: { children: React.ReactNode }) {
  return (
    <SidebarProvider>
      <PaymentModalProvider>
        <SettingsProvider>
          {children}
        </SettingsProvider>
      </PaymentModalProvider>
    </SidebarProvider>
  );
}

