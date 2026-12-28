export interface StockSummaryCard {
  label: string;
  value: string;
  icon: string;
  accent: string; // circle bg color behind icon
  background?: string; // card background
}

export interface StockItem {
  id: string;
  productName: string; // Shirt 32 Size
  productCode: string; // ITC-039NYE832
  barcode: string; // 202002030
  vendorName: string; // Test Name
  vendorPhone: string; // +91 98427 82472
  quantityInHand: string; // 1,229
  minQtyInHand: string; // 50
  profitAmount: string; // 76
  rate: string; // ₹ 2,223.00
  purchaseRate: string; // ₹ 2,200.00
  saleRate: string; // ₹ 3,000.00
  stockValue: string; // ₹ 3,332.00
  stockSaleValue: string; // ₹ 23,22,232.00
}

export interface StockColumn {
  key: keyof StockItem;
  label: string;
  sortable?: boolean;
}
