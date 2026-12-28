// Dummy product data for search suggestions
export interface ProductSearchResult {
  id: string;
  productCode: string;
  itemName: string;
  barcode: string;
  status: string;
  salePrice: number;
  purchasePrice: number;
}

export const dummyProducts: ProductSearchResult[] = [
  {
    id: "uuid-001",
    productCode: "SHIRT001",
    itemName: "Cotton Shirt",
    barcode: "20000000001AI",
    status: "active",
    salePrice: 1799,
    purchasePrice: 1000
  },
  {
    id: "uuid-002",
    productCode: "JEAN002",
    itemName: "Denim Jeans",
    barcode: "20000000002AI",
    status: "active",
    salePrice: 1299,
    purchasePrice: 850
  },
  {
    id: "uuid-003",
    productCode: "SHOE003",
    itemName: "Running Shoes",
    barcode: "20000000003AI",
    status: "active",
    salePrice: 2499,
    purchasePrice: 1600
  },
  {
    id: "uuid-004",
    productCode: "WATCH004",
    itemName: "Digital Watch",
    barcode: "20000000004AI",
    status: "active",
    salePrice: 1599,
    purchasePrice: 1000
  },
  {
    id: "uuid-005",
    productCode: "BAG005",
    itemName: "Leather Bag",
    barcode: "20000000005AI",
    status: "active",
    salePrice: 3499,
    purchasePrice: 2200
  },
  {
    id: "uuid-006",
    productCode: "BELT006",
    itemName: "Leather Belt",
    barcode: "20000000006AI",
    status: "active",
    salePrice: 599,
    purchasePrice: 350
  },
  {
    id: "uuid-007",
    productCode: "WALLET007",
    itemName: "Men's Wallet",
    barcode: "20000000007AI",
    status: "active",
    salePrice: 899,
    purchasePrice: 550
  },
  {
    id: "uuid-008",
    productCode: "SOCKS008",
    itemName: "Cotton Socks Pack",
    barcode: "20000000008AI",
    status: "active",
    salePrice: 299,
    purchasePrice: 180
  },
  {
    id: "uuid-009",
    productCode: "CAP009",
    itemName: "Baseball Cap",
    barcode: "20000000009AI",
    status: "active",
    salePrice: 499,
    purchasePrice: 300
  },
  {
    id: "uuid-010",
    productCode: "GLASS010",
    itemName: "Sunglasses",
    barcode: "20000000010AI",
    status: "active",
    salePrice: 1199,
    purchasePrice: 750
  }
];

// Mock API response
export const searchProducts = (query: string): { products: ProductSearchResult[], total: number } => {
  const filtered = dummyProducts.filter(
    product => 
      product.itemName.toLowerCase().includes(query.toLowerCase()) ||
      product.productCode.toLowerCase().includes(query.toLowerCase()) ||
      product.barcode.includes(query)
  );
  
  return {
    products: filtered,
    total: filtered.length
  };
};
