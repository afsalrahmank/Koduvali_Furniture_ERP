"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ArrowLeft, Download, LogOut, MessageCircle, Phone, Settings, type LucideIcon } from "lucide-react";
import BottomSheet from "@/components/BottomSheet";
import { useAuth } from "@/hooks/useAuth";
import { promptInstall, useInstallMode } from "@/lib/pwa";

/** Screens reached from the tab bar: these show the store name, the rest show a back button. */
const ROOT_SCREENS = ["/dashboard", "/dashboard/sale/invoice", "/dashboard/stock-review"];

const SECTIONS: [prefix: string, label: string][] = [
  ["/dashboard/sale", "Sale"],
  ["/dashboard/customer", "Sale"],
  ["/dashboard/purchase", "Purchase"],
  ["/dashboard/vendor", "Purchase"],
  ["/dashboard/reports", "Reports"],
  ["/dashboard/accounting", "Accounting"],
  ["/dashboard/credit", "Credit"],
  ["/dashboard/expenses", "Expenses"],
  ["/dashboard/settings", "Settings"],
];

/** Forms whose list page is not simply the parent path */
const FORM_LISTS: Record<string, string> = {
  "/dashboard/sale": "/dashboard/sale/invoice",
  "/dashboard/purchase": "/dashboard/purchase/invoice",
  "/dashboard/customer": "/dashboard/customers",
  "/dashboard/vendor": "/dashboard/vendors",
};

/** Top bar for phones and tablets. The desktop header takes over from 1024px. */
export default function MobileAppBar() {
  const router = useRouter();
  const pathname = usePathname();
  const { user, store, logout } = useAuth();
  const installMode = useInstallMode();
  const [accountOpen, setAccountOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const isRoot = ROOT_SCREENS.includes(pathname);
  const section = SECTIONS.find(([prefix]) => pathname.startsWith(prefix))?.[1] ?? "Koduvali Furniture";
  const initial = user?.username?.charAt(0).toUpperCase() || "A";

  // An installed app has no browser back button, so always lead somewhere.
  const goBack = () => {
    const form = pathname.match(/^(.+)\/(?:new|create)$/);
    if (form) {
      // Forms add their own history entry to guard unsaved changes, so "back"
      // would land on the same form. Go to the list, as their own buttons do.
      const returnTo = new URLSearchParams(window.location.search).get("returnTo");
      router.push(returnTo?.startsWith("/dashboard") ? returnTo : FORM_LISTS[form[1]] ?? form[1]);
    } else if (window.history.length > 1) {
      router.back();
    } else {
      router.push("/dashboard");
    }
  };

  const onLogout = async () => {
    setIsLoggingOut(true);
    try {
      await logout();
    } catch (error) {
      console.error("Logout error:", error);
      setIsLoggingOut(false);
    }
  };

  return (
    <div className="-mx-4 flex h-14 items-center gap-2 border-b border-[#EEF0F4] bg-white px-4 sm:-mx-6 sm:px-6 lg:hidden print:hidden">
      {isRoot ? (
        <Link href="/dashboard" className="flex min-w-0 flex-1 items-center gap-2.5">
          <Image src="/Logo.svg" alt="" width={32} height={32} className="h-8 w-8 shrink-0" />
          <span className="truncate text-[16px] font-semibold tracking-[-0.02em] text-[#0F172A]">{store?.storeName || "Koduvali Furniture"}</span>
        </Link>
      ) : (
        <>
          <button type="button" onClick={goBack} aria-label="Go back" className="-ml-2.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[#0F172A] active:bg-[#F1F5F9]">
            <ArrowLeft className="h-[22px] w-[22px]" />
          </button>
          <span className="min-w-0 flex-1 truncate text-[16px] font-semibold tracking-[-0.02em] text-[#0F172A]">{section}</span>
        </>
      )}

      <button type="button" onClick={() => setAccountOpen(true)} aria-label="Account" className="-mr-1.5 flex h-11 w-11 shrink-0 items-center justify-center">
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#4F46E5] text-[13px] font-bold text-white">{initial}</span>
      </button>

      <BottomSheet open={accountOpen} onClose={() => setAccountOpen(false)} title="Account">
        <div className="mb-2 flex items-center gap-3 rounded-2xl bg-[#F8FAFC] p-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#4F46E5] font-bold text-white">{initial}</span>
          <div className="min-w-0">
            <p className="truncate text-[15px] font-semibold text-[#0F172A]">{user?.username || "User"}</p>
            <p className="truncate text-[13px] text-[#64748B]">
              {store?.storeName || "Koduvali Furniture"}
              {store?.storeCode ? ` · ${store.storeCode}` : ""}
            </p>
          </div>
        </div>

        {installMode === "prompt" && (
          <Row
            icon={Download}
            label="Install app"
            onClick={() => {
              setAccountOpen(false);
              promptInstall();
            }}
          />
        )}
        {installMode === "ios" && (
          <div className="flex items-center gap-3 px-3 py-3 text-[15px] text-[#0F172A]">
            <Download className="h-5 w-5 shrink-0 text-[#64748B]" />
            <span>
              Install app
              <span className="block text-[13px] text-[#64748B]">Tap Share in Safari, then “Add to Home Screen”.</span>
            </span>
          </div>
        )}
        <Row
          icon={Settings}
          label="Settings"
          onClick={() => {
            setAccountOpen(false);
            router.push("/dashboard/settings");
          }}
        />
        <a href="tel:+918590000918" className={rowClass}>
          <Phone className="h-5 w-5 text-[#64748B]" /> Call support
        </a>
        <a href="https://wa.me/918590000918" target="_blank" rel="noopener noreferrer" className={rowClass}>
          <MessageCircle className="h-5 w-5 text-[#64748B]" /> WhatsApp support
        </a>
        <button type="button" onClick={onLogout} disabled={isLoggingOut} className={`${rowClass} !text-[#DC2626] disabled:opacity-50`}>
          <LogOut className="h-5 w-5" /> {isLoggingOut ? "Logging out..." : "Logout"}
        </button>
      </BottomSheet>
    </div>
  );
}

const rowClass = "flex min-h-12 w-full items-center gap-3 rounded-xl px-3 text-left text-[15px] font-medium text-[#0F172A] active:bg-[#F1F5F9]";

function Row({ icon: Icon, label, onClick }: { icon: LucideIcon; label: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className={rowClass}>
      <Icon className="h-5 w-5 text-[#64748B]" /> {label}
    </button>
  );
}
