export interface PurchaseInvoiceRecord {
  id: string;
  date: string;
  time: string;
  billNumber: string; // Purchase Bill number
  vendorName: string;
  vendorPhone: string;
  paymentStatus: 'Paid' | 'Partial' | 'Unpaid';
  total: string; // formatted currency
  balanceDue: string; // formatted currency
  salesmanName: string; // display in Action column and print
  status: string;
}

export interface PurchaseInvoiceSummaryCard {
  label: string;
  value: string;
  icon: string;
  accent: string; // not used yet but kept for parity
  background: string;
}
