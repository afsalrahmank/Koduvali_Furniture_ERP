export interface PrescriptionRow {
  sph: string;
  cyl: string;
  axis: string;
  va: string;
  pdr: string;
}

export interface EyePrescription {
  far: PrescriptionRow;
  near: PrescriptionRow;
}

export interface OpticalPrescription {
  ophthalmologist?: string;
  left: EyePrescription;
  right: EyePrescription;
}

export interface InvoiceTemplateProps {
  // Company Information
  companyName?: string;
  companyAddress?: string;
  companyPhone?: string;
  companyEmail?: string;
  companyGstin?: string;
  companyLogo?: string;

  // Invoice Settings
  primaryColor?: string;
  paperSize?: string;
  orientation?: 'portrait' | 'landscape';
  invoiceTextSize?: string;
  companyNameTextSize?: string;
  companyNamePosition?: string; // 'left' | 'center' | 'right'
  endingNote?: string;
  paperType?: 'regular' | 'thermal';
  thermalPaperSize?: string;
  extraSpaceTop?: number;
  documentTitle?: string; // Custom title like "SALE ORDER", "QUOTATION", defaults to "SALE INVOICE"
  bankDetails?: {
    name?: string;
    accHolderName?: string;
    accNo?: string;
    ifscCode?: string;
  };

  // Table columns visibility
  visibleColumns: string[];
  printTableColumns?: Record<string, boolean>;
  // Sales invoice item column visibility and order from API
  salesInvoiceItemColumnVisibility?: {
    columnOrder?: Record<string, string>; // e.g., { "1": "barcode", "2": "hsnCode", ... }
    columnVisibility?: Record<string, boolean>; // e.g., { "barcode": true, "hsnCode": true, ... }
  };

  // Sample data for preview
  invoiceNumber?: string;
  invoiceDate?: string;
  customerName?: string;
  customerAddress?: string;
  customerPhone?: string;
  customerGstin?: string;
  vehicleNumber?: string;
  shippingAddress?: string;
  shippingCity?: string;
  shippingState?: string;
  shippingCountry?: string;
  shippingPinCode?: string;
  customerShippingAddress?: string; // Pre-formatted
  salesmanName?: string;
  items?: Array<{
    itemName: string;
    quantity: number;
    rate: number;
    amount: number;
    itemCode?: string;
    barcode?: string;
    hsnCode?: string;
    unit?: string;
    sRate?: number;
    mrp?: number;
    estAmount?: number;
    discountPct?: number;
    discountAmount?: number;
    adjustment?: number;
    taxPercent?: number;
  }>;
  subTotal?: number;
  adjustment?: number;
  total?: number;
  paymentMade?: number;
  balanceDue?: number;
  totalInWords?: string;

  // Tax-related fields
  cgstAmount?: number;
  sgstAmount?: number;
  igstAmount?: number;
  gstPercent?: number;
  gstType?: "inState" | "outState";
  isTaxInclusive?: boolean;

  // Before tax discount and adjustment fields
  beforeTaxDiscount1?: number;
  beforeTaxDiscount2?: number;
  beforeTaxAdjustment?: number;
  beforeTaxAddition?: number;

  // After tax discount and adjustment fields
  afterTaxDiscount1?: number;
  afterTaxDiscount2?: number;
  afterTaxAdjustment?: number;
  afterTaxAddition?: number;
  freightAmount?: number;

  // Optical prescription data (for Template2)
  opticalPrescription?: OpticalPrescription;
  bnplTransactionId?: string;
  bnplPaymentDate?: string;
  paymentMode?: string;
  remarks?: string;

  // Return-related fields
  returnNumber?: string;
  originalInvoiceNumber?: string;
  returnAmountApplied?: number;
  returnPaidAmount?: number;      // Amount actually refunded to customer
  returnPaymentMode?: string;     // Payment mode used for refund (cash/upi/card/cheque)
  returnTransactionId?: string;   // Transaction ID or Cheque No for the refund
  returnItems?: Array<{
    itemName: string;
    quantity: number;
    rate: number;
    amount: number;
    itemCode?: string;
    barcode?: string;
    hsnCode?: string;
    unit?: string;
    sRate?: number;
    mrp?: number;
    discountPct?: number;
    discountAmount?: number;
    taxPercent?: number;
  }>;
}

export type TemplateId = 'template0' | 'template1' | 'template2' | 'template3' | 'template4' | 'template5' | 'template6' | 'thermalTemplate1' | 'thermalTemplate2' | 'thermalTemplate3' | 'thermalTemplate4';




