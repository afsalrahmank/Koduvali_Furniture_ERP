export interface StockRecord {
  id: string;
  productName: string;
  productCode: string;
  barcode: string;
  vendorName: string;
  vendorPhone: string;
  quantityInHand: string;
  minimumQtyInHand: string;
  profitAmount: string;
  rate: string;
  purchaseRate: string;
  saleRate: string;
  stockValue: string;
  stockSaleValue: string;
}

export interface StockSummaryCard {
  label: string;
  value: string;
  icon: string;
  accent: string;
  background: string;
}

