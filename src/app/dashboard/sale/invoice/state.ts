// In-memory state store for Sale Invoice filters
// This survives SPA navigation but is reset on hard refresh.

export interface SaleInvoiceFiltersType {
  startDate?: string;
  endDate?: string;
  status?: string;
  customer?: string;
  paymentMethod?: string;
}

export interface SaleInvoiceState {
  searchQuery: string;
  filters: SaleInvoiceFiltersType;
  selectedPeriod: string;
  startDate: string;
  endDate: string;
  currentPage: number;
  itemsPerPage: number;
}

let invoiceListState: SaleInvoiceState | null = null;

export const setInvoiceListState = (state: SaleInvoiceState | null) => {
  invoiceListState = state;
};

export const getInvoiceListState = () => {
  return invoiceListState;
};

export const clearInvoiceListState = () => {
  invoiceListState = null;
};
