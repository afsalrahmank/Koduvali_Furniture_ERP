export type ReturnType = 'replacement' | 'refund';

export interface SaleReturnRecord {
  id: string; // returnNumber
  uuid: string; // actual database ID
  date: string;
  customerName: string;
  customerPhone: string;
  invoiceNumber: string;
  amount: number;
  type: ReturnType;
  status: string;
  replacementInvoice?: string;
}

// Re-export API types from service
export type {
  SalesReturnApiResponse,
  SalesReturnItem,
} from '../services/salesReturnApi';

export interface SearchFormData {
  query: string;
  paymentMethod: 'UPI' | 'Cash' | null;
}

export interface BillDetails {
  date: string;
  invoiceNumber: string;
  customerName: string;
  customerPhone: string;
  quantity?: number;
  amount: number;
  category?: string;
  items?: InvoiceItem[];
}

export interface InvoiceItem {
  id: string;
  productCode: string;
  productName: string;
  barcode: string;
  originalQty: number;
  returnQuantity: number;
  sRate: number;
  rate: number;
  reason: string;
}
