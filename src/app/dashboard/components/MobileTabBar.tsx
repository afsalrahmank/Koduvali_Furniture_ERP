"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowDownLeft, ArrowUpRight, BookOpen, Boxes, FileText, LayoutGrid, Menu, PackageOpen, Plus, PlusCircle,
  Receipt, ShoppingCart, Truck, Users, type LucideIcon,
  Wallet,
} from "lucide-react";
import BottomSheet from "@/components/BottomSheet";
import PartyLedgerPicker from "./PartyLedgerPicker";
import { usePaymentModal } from "../context/PaymentModalContext";
import { useSidebar } from "../context/SidebarContext";

const tabClass = (active: boolean) =>
  `flex h-full flex-1 flex-col items-center justify-center gap-1 text-[11px] ${active ? "font-semibold text-[#4F46E5]" : "font-medium text-[#64748B]"}`;

function Tab({ href, icon: Icon, label, active }: { href: string; icon: LucideIcon; label: string; active: boolean }) {
  return (
    <Link href={href} aria-current={active ? "page" : undefined} className={tabClass(active)}>
      <Icon className="h-[22px] w-[22px]" strokeWidth={active ? 2.3 : 1.8} />
      {label}
    </Link>
  );
}

/** Bottom tabs for phones and tablets, with the "create" menu in the middle. */
export default function MobileTabBar() {
  const router = useRouter();
  const pathname = usePathname();
  const { isMobileMenuOpen, setIsMobileMenuOpen } = useSidebar();
  const { openPaymentInModal, openPaymentOutModal, openAddServiceModal, openAddExpenseModal } = usePaymentModal();
  const [createOpen, setCreateOpen] = useState(false);
  const [ledgerPicker, setLedgerPicker] = useState<"customer" | "vendor" | null>(null);

  const go = (href: string) => () => router.push(href);
  const groups: { title: string; items: { label: string; icon: LucideIcon; run: () => void }[] }[] = [
    {
      title: "Create",
      items: [
        { label: "New Sale", icon: ShoppingCart, run: go("/dashboard/sale/new") },
        { label: "New Purchase", icon: PackageOpen, run: go("/dashboard/purchase/new") },
        { label: "Quotation", icon: FileText, run: go("/dashboard/sale/quotation/new") },
        { label: "Payment In", icon: ArrowDownLeft, run: openPaymentInModal },
        { label: "Payment Out", icon: ArrowUpRight, run: openPaymentOutModal },
        { label: "Add Service", icon: PlusCircle, run: openAddServiceModal },
        { label: "Add Expense", icon: Wallet, run: openAddExpenseModal },
      ],
    },
    {
      title: "Books",
      items: [
        { label: "Day Book", icon: BookOpen, run: go("/dashboard/reports/day-book") },
        { label: "Customer Ledger", icon: Users, run: () => setLedgerPicker("customer") },
        { label: "Vendor Ledger", icon: Truck, run: () => setLedgerPicker("vendor") },
      ],
    },
  ];

  return (
    <>
      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-30 border-t border-[#EEF0F4] bg-white pb-[env(safe-area-inset-bottom)] lg:hidden print:hidden">
        <div className="mx-auto flex h-16 max-w-[560px] items-center">
          <Tab href="/dashboard" icon={LayoutGrid} label="Home" active={pathname === "/dashboard"} />
          <Tab href="/dashboard/sale/invoice" icon={Receipt} label="Sales" active={pathname.startsWith("/dashboard/sale")} />
          <div className="flex flex-1 justify-center">
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              aria-label="Create"
              className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#4F46E5] text-white shadow-md shadow-indigo-500/30 transition-transform active:scale-95"
            >
              <Plus className="h-6 w-6" strokeWidth={2.4} />
            </button>
          </div>
          <Tab href="/dashboard/stock-review" icon={Boxes} label="Stock" active={pathname.startsWith("/dashboard/stock-review")} />
          <button type="button" onClick={() => setIsMobileMenuOpen(true)} aria-expanded={isMobileMenuOpen} className={tabClass(false)}>
            <Menu className="h-[22px] w-[22px]" strokeWidth={1.8} />
            More
          </button>
        </div>
      </nav>

      <BottomSheet open={createOpen} onClose={() => setCreateOpen(false)} title="Quick actions">
        {groups.map((group) => (
          <section key={group.title} aria-label={group.title} className="mb-4 last:mb-0">
            <p className="px-1 pb-2 text-[13px] font-medium text-[#64748B]">{group.title}</p>
            <div className="grid grid-cols-3 gap-2">
              {group.items.map(({ label, icon: Icon, run }) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => {
                    setCreateOpen(false);
                    run();
                  }}
                  className="flex min-h-[92px] flex-col items-center justify-center gap-2 rounded-2xl bg-[#F8FAFC] px-1 text-center text-[13px] font-medium leading-tight text-[#0F172A] active:bg-[#EEF2FF]"
                >
                  <Icon className="h-6 w-6 text-[#4F46E5]" strokeWidth={1.8} />
                  {label}
                </button>
              ))}
            </div>
          </section>
        ))}
      </BottomSheet>

      {ledgerPicker && <PartyLedgerPicker kind={ledgerPicker} onClose={() => setLedgerPicker(null)} />}
    </>
  );
}
