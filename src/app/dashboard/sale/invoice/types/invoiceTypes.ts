export interface InvoiceRecord {
  id: string;
  date: string;
  time: string;
  invoiceNumber: string;
  customerName: string;
  customerPhone: string;
  paymentStatus: 'Paid' | 'Partial' | 'Unpaid';
  total: string;
  balanceDue: string;
  status?: string;
}

export interface InvoiceSummaryCard {
  label: string;
  value: string;
  icon: string;
  accent: string;
  background: string;
}

