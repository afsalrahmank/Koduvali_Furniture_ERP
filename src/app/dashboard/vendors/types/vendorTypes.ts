export interface VendorRecord {
  id: string;
  vendorCode: string;
  vendorName: string;
  phone?: string;
  transactionCount?: number | string;
  amount?: string;
  balanceDue?: string;
  date?: string;
}

