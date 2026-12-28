// Export all dashboard components
export { default as DashboardHeader } from './DashboardHeader';
export { default as DashboardLayout } from './DashboardLayout';
export { default as GlobalFilters } from './GlobalFilters';
export { default as InventorySummary } from './InventorySummary';
export { default as PaymentGraph } from './PaymentGraph';
export { PaymentModal } from './PaymentModal';
export { default as PlaceholderCard } from './PlaceholderCard';
export { default as PurchaseCostGraph } from './PurchaseCostGraph';
export { default as SalesCostGraph } from './SalesCostGraph';
export { default as ShimmerLoader } from './ShimmerLoader';
export { default as Sidebar } from './Sidebar';
export { default as StatCard } from './StatCard';
export { default as StockGraph } from './StockGraph';
export { default as StockSummary } from './StockSummary';
export { default as SummaryCards } from './SummaryCards';
export { default as TopSellingItems } from './TopSellingItems';
export { default as UserManagementCard } from './UserManagementCard';

// Types for graph components
export type GlobalFilterType = 'Today' | 'Yesterday' | 'This Week' | 'This Month' | 'This Year' | 'Custom';

export interface GraphProps {
  globalFilter?: GlobalFilterType;
  className?: string;
}