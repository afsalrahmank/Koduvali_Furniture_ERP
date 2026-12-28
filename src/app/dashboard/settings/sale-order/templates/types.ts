export interface InvoiceTemplateProps {
  // Company Information
  companyName?: string;
  companyAddress?: string;
  companyPhone?: string;
  companyEmail?: string;
  companyGstin?: string;
  companyLogo?: string;
  
  // Invoice Settings
  primaryColor: string;
  paperSize: string;
  orientation: 'portrait' | 'landscape';
  invoiceTextSize: string;
  endingNote?: string;
  
  // Table columns visibility
  visibleColumns: string[];
  
  // Sample data for preview
  invoiceNumber?: string;
  invoiceDate?: string;
  customerName?: string;
  customerAddress?: string;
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
    profitAmount?: number;
    estimatePercent?: number;
    manufactureDate?: string;
    expiryDate?: string;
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
}

export type TemplateId = 'template1' | 'template2' | 'template3' | 'template4' | 'template5' | 'template6';

