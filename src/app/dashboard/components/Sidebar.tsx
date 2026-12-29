"use client";

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  X, PanelLeft, ChevronDown, LayoutGrid, ShoppingCart, PackageOpen, BarChart3, Landmark,
  CreditCard, Boxes, Wallet, Settings, PlayCircle, type LucideIcon,
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { DEMO_MODE } from '@/lib/demo/config';
import { useSidebar } from '../context/SidebarContext';

// RBAC Types
type UserRole = 'admin' | 'manager' | 'staff' | 'viewer';
type UserTier = 'elite' | 'premium';

interface MenuItem {
  id: string;
  label: string;
  iconSrc: string;
  href?: string;
  roles: UserRole[];
  tiers: UserTier[];
  subItems?: SubMenuItem[];
}

interface SubMenuItem {
  id: string;
  label: string;
  href: string;
  roles: UserRole[];
  tiers: UserTier[];
}

interface SidebarProps {
  userRole?: UserRole;
  userTier?: UserTier;
  currentPath?: string;
}

const Sidebar: React.FC<SidebarProps> = ({
  userRole = 'admin',
  userTier = 'premium',
  currentPath: currentPathProp = '/dashboard'
}) => {
  const { isCollapsed, toggleCollapse, setIsCollapsed, isMobileMenuOpen, setIsMobileMenuOpen } = useSidebar();
  const { store } = useAuth();
  const pathname = usePathname();
  const [expandedItems, setExpandedItems] = useState<string[]>([]);
  const [isMobile, setIsMobile] = useState(false);
  const [hoveredItem, setHoveredItem] = useState<{ label: string, top: number } | null>(null);

  // Sync mobile state
  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 1024);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  const currentPath = pathname || currentPathProp;

  // Effective collapsed state: only collapsed if desktop collapsed state is active AND we're on desktop
  const isEffectiveCollapsed = isCollapsed && !isMobile;

  const toggleExpanded = (itemId: string) => {
    setExpandedItems(prev =>
      prev.includes(itemId)
        ? prev.filter(id => id !== itemId)
        : [...prev, itemId]
    );
  };

  const handleMenuItemClick = () => {
    setIsMobileMenuOpen(false);
  };

  const menuItems: MenuItem[] = [
    {
      id: 'dashboard',
      label: 'Dashboard',
      iconSrc: '/DashboardIcon.svg',
      href: '/dashboard',
      roles: ['admin', 'manager', 'staff', 'viewer'],
      tiers: ['elite', 'premium']
    },
    {
      id: 'sale',
      label: 'Sale',
      iconSrc: '/SaleIcon.svg',
      roles: ['admin', 'manager', 'staff'],
      tiers: ['elite', 'premium'],
      subItems: [
        { id: 'invoice', label: 'Invoice', href: '/dashboard/sale/invoice', roles: ['admin', 'manager', 'staff'], tiers: ['elite', 'premium'] },
        { id: 'customers', label: 'Customers', href: '/dashboard/customers', roles: ['admin', 'manager', 'staff'], tiers: ['elite', 'premium'] },
        { id: 'quotation', label: 'Quotation', href: '/dashboard/sale/quotation', roles: ['admin', 'manager', 'staff'], tiers: ['elite', 'premium'] },
        { id: 'sale-order', label: 'Sale Order', href: '/dashboard/sale/order', roles: ['admin', 'manager', 'staff'], tiers: ['elite', 'premium'] },
        { id: 'sale-return', label: 'Sale Return', href: '/dashboard/sale/return', roles: ['admin', 'manager'], tiers: ['premium'] },
        { id: 'payment-in', label: 'Payment - IN', href: '/dashboard/sale/payment-in', roles: ['admin', 'manager', 'staff'], tiers: ['elite', 'premium'] }
      ]
    },
    {
      id: 'purchase',
      label: 'Purchase',
      iconSrc: '/PurchaseIcon.svg',
      roles: ['admin', 'manager', 'staff'],
      tiers: ['elite', 'premium'],
      subItems: [
        { id: 'invoice', label: 'Invoice', href: '/dashboard/purchase/invoice', roles: ['admin', 'manager', 'staff'], tiers: ['elite', 'premium'] },
        { id: 'vendor', label: 'Vendors', href: '/dashboard/vendors', roles: ['admin', 'manager', 'staff'], tiers: ['elite', 'premium'] },
        { id: 'purchase-orders', label: 'Orders', href: '/dashboard/purchase/order', roles: ['admin', 'manager', 'staff'], tiers: ['elite', 'premium'] },
        { id: 'purchase-return', label: 'Purchase Return', href: '/dashboard/purchase/return', roles: ['admin', 'manager', 'staff'], tiers: ['elite', 'premium'] },
        { id: 'payment-out', label: 'Payment - OUT', href: '/dashboard/purchase/payment-out', roles: ['admin', 'manager', 'staff'], tiers: ['elite', 'premium'] }
      ]
    },
    {
      id: 'report',
      label: 'Report',
      iconSrc: '/ReportsIcon.svg',
      roles: ['admin', 'manager', 'staff', 'viewer'],
      tiers: ['elite', 'premium'],
      subItems: [
        { id: 'sales-report', label: 'Sales', href: '/dashboard/reports/sale', roles: ['admin', 'manager', 'staff', 'viewer'], tiers: ['elite', 'premium'] },
        { id: 'purchase-report', label: 'Purchase', href: '/dashboard/reports/purchase', roles: ['admin', 'manager', 'staff', 'viewer'], tiers: ['elite', 'premium'] },
        { id: 'day-book', label: 'Day Book', href: '/dashboard/reports/day-book', roles: ['admin', 'manager', 'staff', 'viewer'], tiers: ['elite', 'premium'] },
        { id: 'all-transaction', label: 'All Transactions', href: '/dashboard/reports/all-transaction', roles: ['admin', 'manager', 'staff', 'viewer'], tiers: ['elite', 'premium'] },
        { id: 'customer-ledger', label: 'Customer Ledger', href: '/dashboard/reports/customer-ledger', roles: ['admin', 'manager', 'staff', 'viewer'], tiers: ['elite', 'premium'] },
        { id: 'vendor-ledger', label: 'Vendor Ledger', href: '/dashboard/reports/vendor-ledger', roles: ['admin', 'manager', 'staff', 'viewer'], tiers: ['elite', 'premium'] },
        { id: 'bill-wise-profit', label: 'Bill-Wise Profit', href: '/dashboard/reports/bill-wise-profit', roles: ['admin', 'manager', 'staff', 'viewer'], tiers: ['elite', 'premium'] },
        { id: 'balance-sheet', label: 'Balance Sheet', href: DEMO_MODE ? '/dashboard/reports/balance-sheet' : '/dashboard/accounting/reports/balance-sheet', roles: ['admin', 'manager', 'staff', 'viewer'], tiers: ['elite', 'premium'] },
        { id: 'profit-loss', label: 'Profit & Loss', href: '/dashboard/reports/profit-loss', roles: ['admin', 'manager', 'staff', 'viewer'], tiers: ['elite', 'premium'] },
        { id: 'sale-product-wise', label: 'Sale Product Wise', href: '/dashboard/reports/product-wise', roles: ['admin', 'manager', 'staff', 'viewer'], tiers: ['elite', 'premium'] },
        { id: 'sale-item-wise', label: 'Sale Item Wise', href: '/dashboard/reports/item-wise', roles: ['admin', 'manager', 'staff', 'viewer'], tiers: ['elite', 'premium'] },
        { id: 'purchase-product-wise', label: 'Purchase Product Wise', href: '/dashboard/reports/purchase-product-wise', roles: ['admin', 'manager', 'staff', 'viewer'], tiers: ['elite', 'premium'] },
        { id: 'purchase-item-wise', label: 'Purchase Item Wise', href: '/dashboard/reports/purchase-item-wise', roles: ['admin', 'manager', 'staff', 'viewer'], tiers: ['elite', 'premium'] }
      ]
    },
    {
      id: 'accounting',
      label: 'Accounting',
      iconSrc: '/TaxIcon.svg',
      roles: ['admin', 'manager'],
      tiers: ['premium'],
      subItems: [
        { id: 'acc-dashboard', label: 'Dashboard', href: '/dashboard/accounting', roles: ['admin', 'manager'], tiers: ['premium'] },
        { id: 'chart-of-accounts', label: 'Chart of Accounts', href: '/dashboard/accounting/chart-of-accounts', roles: ['admin', 'manager'], tiers: ['premium'] },
        { id: 'journals', label: 'Journals', href: '/dashboard/accounting/journals', roles: ['admin', 'manager'], tiers: ['premium'] },
        { id: 'ledger', label: 'Ledger', href: '/dashboard/accounting/ledger', roles: ['admin', 'manager'], tiers: ['premium'] },
        { id: 'acc-reports', label: 'Reports', href: '/dashboard/accounting/reports', roles: ['admin', 'manager'], tiers: ['premium'] },
        { id: 'auto-journal-settings', label: 'Auto Journal Settings', href: '/dashboard/accounting/auto-journal-settings', roles: ['admin', 'manager'], tiers: ['premium'] }
      ]
    },
    {
      id: 'credit',
      label: 'Credit',
      iconSrc: '/CreditIcon.svg',
      href: '/dashboard/credit',
      roles: ['admin', 'manager'],
      tiers: ['premium']
    },
    {
      id: 'stock-review',
      label: 'Stock Review',
      iconSrc: '/StockIcon.svg',
      href: '/dashboard/stock-review',
      roles: ['admin', 'manager', 'staff'],
      tiers: ['elite', 'premium']
    },
    /*
    {
      id: 'intelligence',
      label: 'Intelligence',
      iconSrc: '/PurchasePredictionIcon.svg',
      roles: ['admin', 'manager', 'staff', 'viewer'],
      tiers: ['elite', 'premium'],
      subItems: [
        { id: 'purchase-intelligence', label: 'Purchase Intelligence', href: '/dashboard/intelligence/purchase', roles: ['admin', 'manager', 'staff', 'viewer'], tiers: ['elite', 'premium'] },
        { id: 'sales-intelligence', label: 'Sales Intelligence', href: '/dashboard/intelligence/sales', roles: ['admin', 'manager', 'staff', 'viewer'], tiers: ['elite', 'premium'] },
        { id: 'salesperson-intelligence', label: 'Salesperson Intelligence', href: '/dashboard/intelligence/salesperson', roles: ['admin', 'manager', 'staff', 'viewer'], tiers: ['elite', 'premium'] }
      ]
    },
    */
    {
      id: 'total-expenses',
      label: 'Total Expenses',
      iconSrc: '/TotalExpenseIcon.svg',
      href: '/dashboard/expenses',
      roles: ['admin', 'manager'],
      tiers: ['premium']
    }
  ];

  const bottomMenuItems: MenuItem[] = [
    {
      id: 'settings',
      label: 'Settings',
      iconSrc: '/settingsIcon.svg',
      href: '/dashboard/settings',
      roles: ['admin', 'manager'],
      tiers: ['elite', 'premium']
    },
    {
      id: 'getting-started',
      label: 'Getting Started',
      iconSrc: '/GettingStarted.svg',
      href: '/dashboard/getting-started',
      roles: ['admin', 'manager', 'staff', 'viewer'],
      tiers: ['elite', 'premium']
    }
  ];

  const isActive = (href: string) =>
    href === '/dashboard' ? currentPath === href : currentPath === href || currentPath.startsWith(href + '/');
  const isParentActive = (item: MenuItem) => {
    if (item.href && isActive(item.href)) return true;
    if (item.subItems) {
      return item.subItems.some(subItem => isActive(subItem.href));
    }
    return false;
  };

  // Open the group that contains the current page
  useEffect(() => {
    const activeGroup = menuItems.find(m => m.subItems?.some(si => isActive(si.href)));
    if (activeGroup) {
      setExpandedItems(prev => (prev.includes(activeGroup.id) ? prev : [...prev, activeGroup.id]));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentPath]);

  const ICONS: Record<string, LucideIcon> = {
    dashboard: LayoutGrid,
    sale: ShoppingCart,
    purchase: PackageOpen,
    report: BarChart3,
    accounting: Landmark,
    credit: CreditCard,
    'stock-review': Boxes,
    'total-expenses': Wallet,
    settings: Settings,
    'getting-started': PlayCircle,
  };

  const visible = (x: { roles: UserRole[]; tiers: UserTier[] }) => x.roles.includes(userRole) && x.tiers.includes(userTier);

  const showTooltip = (e: React.MouseEvent<HTMLElement>, label: string) => {
    if (!isEffectiveCollapsed) return;
    const rect = e.currentTarget.getBoundingClientRect();
    setHoveredItem({ label, top: rect.top + rect.height / 2 });
  };

  const rowClass = (active: boolean) =>
    `group/row flex items-center w-full h-10 rounded-xl text-[14px] transition-colors duration-150 ${
      isEffectiveCollapsed ? 'justify-center px-0' : 'px-3 gap-3'
    } ${active ? 'bg-[#EEF2FF] text-[#4F46E5] font-semibold' : 'text-[#475569] font-medium hover:bg-[#F1F5F9] hover:text-[#0F172A]'}`;

  const renderMenuItem = (item: MenuItem) => {
    if (!visible(item)) return null;
    const Icon = ICONS[item.id] ?? LayoutGrid;
    const hasSubItems = !!item.subItems?.length;
    const isExpanded = expandedItems.includes(item.id) && !isEffectiveCollapsed;
    const active = isParentActive(item);
    const label = (
      <span className={`whitespace-nowrap overflow-hidden ${isEffectiveCollapsed ? 'hidden' : 'flex-1 text-left'}`}>{item.label}</span>
    );

    if (!hasSubItems && item.href) {
      return (
        <Link
          key={item.id}
          href={item.href}
          onClick={handleMenuItemClick}
          onMouseEnter={(e) => showTooltip(e, item.label)}
          onMouseLeave={() => setHoveredItem(null)}
          className={rowClass(active)}
        >
          <Icon size={18} strokeWidth={active ? 2.2 : 1.8} className="shrink-0" />
          {label}
        </Link>
      );
    }

    return (
      <div key={item.id} className="flex flex-col">
        <button
          type="button"
          onClick={() => {
            if (isEffectiveCollapsed) setIsCollapsed(false);
            toggleExpanded(item.id);
          }}
          onMouseEnter={(e) => showTooltip(e, item.label)}
          onMouseLeave={() => setHoveredItem(null)}
          className={rowClass(active && !isExpanded)}
        >
          <Icon size={18} strokeWidth={active ? 2.2 : 1.8} className={`shrink-0 ${active ? 'text-[#4F46E5]' : ''}`} />
          {label}
          {!isEffectiveCollapsed && (
            <ChevronDown size={16} className={`shrink-0 text-[#94A3B8] transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`} />
          )}
        </button>
        <div
          className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out ${isExpanded ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}
        >
          <div className="overflow-hidden">
            <div className="ml-[21px] mt-1 mb-1 pl-3 border-l border-[#E2E8F0] flex flex-col gap-0.5">
              {item.subItems?.filter(visible).map((subItem) => {
                const subActive = isActive(subItem.href);
                return (
                  <Link
                    key={subItem.id}
                    href={subItem.href}
                    onClick={handleMenuItemClick}
                    className={`relative h-8 flex items-center px-3 rounded-lg text-[13px] whitespace-nowrap transition-colors duration-150 ${
                      subActive ? 'text-[#4F46E5] font-semibold bg-[#EEF2FF]' : 'text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F5F9]'
                    }`}
                  >
                    {subActive && <span className="absolute -left-[13px] top-1.5 bottom-1.5 w-[2px] rounded-full bg-[#4F46E5]" />}
                    {subItem.label}
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    );
  };

  const initials = (store?.storeName || 'Koduvali Furniture')
    .split(' ')
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <>
      {/* Mobile Overlay */}
      <div
        className={`fixed inset-0 bg-slate-900/30 backdrop-blur-[2px] z-30 lg:hidden transition-opacity duration-300 ${isMobileMenuOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
        onClick={() => setIsMobileMenuOpen(false)}
      />

      {/* Sidebar */}
      <aside
        className={`${isEffectiveCollapsed ? 'lg:w-[76px]' : 'lg:w-[264px]'} w-[264px] bg-white border-r border-[#EEF0F4] h-dvh pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] fixed left-0 top-0 z-40 flex flex-col transition-all duration-300 ease-out ${
          isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full invisible lg:visible lg:translate-x-0'
        }`}
      >
        {/* Brand */}
        <div className={`h-[72px] shrink-0 flex items-center ${isEffectiveCollapsed ? 'justify-center' : 'justify-between px-5'}`}>
          {isEffectiveCollapsed ? (
            <button onClick={toggleCollapse} aria-label="Expand sidebar" className="group/logo relative w-10 h-10">
              <Image src="/Logo.svg" alt="Koduvali Furniture" width={40} height={40} className="w-10 h-10 group-hover/logo:opacity-0 transition-opacity" />
              <PanelLeft size={18} className="absolute inset-0 m-auto text-[#64748B] opacity-0 group-hover/logo:opacity-100 transition-opacity" />
            </button>
          ) : (
            <>
              <Link href="/dashboard" className="flex items-center">
                <Image src="/LogoDashboard.svg" alt="Koduvali Furniture" width={160} height={40} className="h-9 w-auto" priority />
              </Link>
              <button
                onClick={toggleCollapse}
                className="hidden lg:flex w-8 h-8 items-center justify-center rounded-lg text-[#94A3B8] hover:text-[#0F172A] hover:bg-[#F1F5F9] transition-colors"
                aria-label="Collapse sidebar"
              >
                <PanelLeft size={17} />
              </button>
              <button
                onClick={() => setIsMobileMenuOpen(false)}
                className="lg:hidden -mr-2 flex w-11 h-11 items-center justify-center rounded-full text-[#64748B] active:bg-[#F1F5F9]"
                aria-label="Close menu"
              >
                <X size={20} />
              </button>
            </>
          )}
        </div>

        {/* Nav */}
        <nav
          className={`flex-1 overflow-y-auto overflow-x-hidden sidebar-scrollbar ${isEffectiveCollapsed ? 'px-3' : 'px-3'} pt-2`}
          onScroll={() => setHoveredItem(null)}
        >
          {!isEffectiveCollapsed && (
            <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#94A3B8]">Menu</p>
          )}
          <div className="flex flex-col gap-1">{menuItems.map(renderMenuItem)}</div>
        </nav>

        {/* Bottom */}
        <div className="shrink-0 px-3 pt-3 pb-4 border-t border-[#EEF0F4] flex flex-col gap-1">
          {bottomMenuItems.filter(visible).map((item) => {
            const Icon = ICONS[item.id] ?? Settings;
            const active = isParentActive(item);
            return (
              <Link
                key={item.id}
                href={item.href || '#'}
                onClick={handleMenuItemClick}
                onMouseEnter={(e) => showTooltip(e, item.label)}
                onMouseLeave={() => setHoveredItem(null)}
                className={rowClass(active)}
              >
                <Icon size={18} strokeWidth={active ? 2.2 : 1.8} className="shrink-0" />
                <span className={`whitespace-nowrap ${isEffectiveCollapsed ? 'hidden' : ''}`}>{item.label}</span>
              </Link>
            );
          })}

          <div className={`mt-2 flex items-center rounded-xl bg-[#F8FAFC] ${isEffectiveCollapsed ? 'justify-center p-2' : 'gap-3 p-2.5'}`}>
            <div className="w-9 h-9 shrink-0 rounded-lg bg-[#4F46E5] text-white text-[13px] font-semibold flex items-center justify-center">
              {initials}
            </div>
            {!isEffectiveCollapsed && (
              <div className="min-w-0">
                <p className="text-[13px] font-semibold text-[#0F172A] truncate">{store?.storeName || 'Koduvali Furniture'}</p>
                <p className="text-[12px] text-[#64748B] truncate">Administrator</p>
              </div>
            )}
          </div>
        </div>
      </aside>

      {/* Tooltip for collapsed state */}
      {isEffectiveCollapsed && hoveredItem && (
        <div
          className="fixed left-[84px] px-2.5 py-1 bg-[#0F172A] text-white text-[12px] font-medium rounded-md whitespace-nowrap z-[100] shadow-lg pointer-events-none"
          style={{ top: `${hoveredItem.top}px`, transform: 'translateY(-50%)' }}
        >
          {hoveredItem.label}
        </div>
      )}

      <style jsx global>{`
        .sidebar-scrollbar::-webkit-scrollbar {
          width: 0px;
        }
        .sidebar-scrollbar {
          scrollbar-width: none;
          -ms-overflow-style: none;
        }
      `}</style>
    </>
  );
};

export default Sidebar;
