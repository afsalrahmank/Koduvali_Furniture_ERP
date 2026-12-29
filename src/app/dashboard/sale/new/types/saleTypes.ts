export type PaymentMethod = 'upi' | 'cash' | 'card' | 'cheque' | 'bnpl' | 'both' | string;
export type Unit = 'NOS' | 'MTR' | 'LTR' | 'KGS' | 'PCS';
export type SaleType = 'general' | 'local';

export interface PaymentBreakdown {
  method: PaymentMethod;
  amount: number;
  transactionId?: string;
  checkNumber?: string;
  bnplTransactionId?: string;
  bnplPaymentDate?: string;
  receivedBy?: string;
  notes?: string;
  paymentDate?: string;
  bankAccountId?: string;
}

export interface SaleItem {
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
  sRate?: number;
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
  availableStock?: number; // Available stock at the time of selection
}

export interface EyePrescriptionRow {
  sph: string;
  cyl: string;
  axis: string;
  va: string;
  pdr: string;
}

export interface EyePrescription {
  far: EyePrescriptionRow;
  near: EyePrescriptionRow;
}

export interface OpticalPrescriptionData {
  left: EyePrescription;
  right: EyePrescription;
}

export interface SaleFormData {
  customerId: string;
  customerCode: string;
  customerName?: string;
  customerPhone?: string;
  billType?: "b2b" | "b2c";
  customerGstin?: string;
  vehicleNumber?: string;
  reference: string;
  orderDate: string;
  orderTime: string;
  purchaseDate: string;
  purchaseTime: string;
  salesmanId: string;
  salesmanCode: string;
  salesmanName: string;
  types: SaleType[];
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
  customerNote: string;
  items: SaleItem[];
  storeId: string;
  createdBy: string;
  doctorsName?: string;
  opticalPrescription?: OpticalPrescriptionData;
}
