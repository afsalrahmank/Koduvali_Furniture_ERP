export type PaymentMethod = 'upi' | 'cash' | 'card' | 'cheque' | 'bnpl' | 'both' | string;
export type Unit = 'NOS' | 'MTR' | 'LTR' | 'KGS' | 'PCS';
export type PurchaseType = 'general' | 'local' | 'type1' | 'type2' | 'type3' | 'type4' | 'type5';

export interface PaymentBreakdown {
  method: PaymentMethod;
  amount: number;
  transactionId?: string;
  checkNumber?: string;
  receivedBy?: string;
  notes?: string;
  paymentDate?: string;
  bankAccountId?: string;
}

export interface PurchaseItem {
  productId: string;
  productCode?: string;
  itemName: string;
  barcode: string;
  hsnCode: string;
  unit: Unit;
  quantity: number;
  freeQuantity: number;
  minQuantity?: number;
  rate: number;
  pRate?: number;
  discountAmount: number;
  discountPercent: number;
  adjustment: number;
  rateAfterDiscAdj?: number;
  taxPercent: number;
  taxAmount?: number;
  estimatePercent: number;
  estimateAmount?: number;
  purchaseCost: number;
  billedCost: number;
  mrp: number;
  salePrice: number;
  pRateProfit?: number;
  profitAmount?: number;
  purchaseAmount: number;
  billedAmount: number;
  saleAmount: number;
  batch?: string;
  manufactureDate?: string;
  expiryDate?: string;
  category: string;
  sequenceNumber: number;
  isNewProduct?: boolean; // Flag to track if this is a newly created product
}

export interface PurchaseFormData {
  vendorId: string;
  vendorCode: string;
  vendorName?: string;
  vendorContact?: string;
  reference: string;
  orderDate: string;
  orderTime: string;
  purchaseDate: string;
  purchaseTime: string;
  salesmanId: string;
  salesmanCode: string;
  salesmanName: string;
  types: PurchaseType[];
  isTaxInclusive: boolean;
  showBeforeTax: boolean;
  showAfterTax: boolean;
  beforeTaxDiscount1Percent: number;
  beforeTaxDiscount1Amount: number;
  beforeTaxDiscount2Percent: number;
  beforeTaxDiscount2Amount: number;
  beforeTaxAdjustment: number;
  beforeTaxAddition: number;
  gstPercent: number;
  estimatePercent: number;
  afterTaxDiscount1Percent: number;
  afterTaxDiscount1Amount: number;
  afterTaxDiscount2Percent: number;
  afterTaxDiscount2Amount: number;
  afterTaxAdjustment: number;
  afterTaxAddition: number;
  freightAmount: number;
  paymentMethods: PaymentMethod[];
  paymentBreakdown: PaymentBreakdown[];
  isFullyPaid: boolean;
  paidAmount: number;
  vendorNote: string;
  items: PurchaseItem[];
  storeId: string;
  createdBy: string;
}
