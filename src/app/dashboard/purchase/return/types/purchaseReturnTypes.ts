export type ReturnType = 'replacement' | 'refund';

export interface PurchaseReturnRecord {
  id: string; // This is the UUID
  returnNumber: string; // This is the display number like PR25001
  date: string;
  vendorName: string;
  vendorPhone: string;
  invoiceNumber: string;
  amount: number;
  type: ReturnType;
  replacementInvoice?: string;
}


export interface SearchFormData {
  query: string;
  paymentMethod: 'UPI' | 'Cash' | null;
}

export interface BillDetails {
  date: string;
  invoiceNumber: string;
  invoiceId?: string;
  purchaseOrderId?: string; // Original purchase order ID
  purchaseOrderNumber?: string; // Original purchase order number
  vendorId?: string;
  vendorCode?: string;
  vendorName: string;
  vendorPhone: string;
  vendorAddress?: string;
  vendorGstin?: string;
  quantity?: number;
  amount: number;
  category?: string;
  items?: InvoiceItem[];
}

export interface InvoiceItem {
  id: string;
  productId: string;
  productCode: string;
  productName: string;
  barcode: string;
  originalQty: number;
  returnQuantity: number;
  sRate: number;
  rate: number;
  reason: string;
  maxReturnQty?: number;
  purchasePrice?: number;
  gstRate?: number;
}

