export interface Variant {
  name: string;
  profitContribution: number;
  soldQty: number;
}

export interface Size {
  name: string;
  sold: number;
  rec: string;
}

export interface Color {
  name: string;
  sold: number;
  revenue: number;
  profit: number;
  hex: string;
}

export interface Vendor {
  name: string;
  purchased: number;
  cost: number;
  sales: number;
  profit: number;
  roi: number;
  margin: number;
  lastPurchase: string;
  isBest: boolean;
}

export interface PurchaseRecord {
  date: string;
  vendor: string;
  qty: number;
  cost: number;
  value: number;
  invoice: string;
}

export interface SaleRecord {
  date: string;
  qty: number;
  revenue: number;
  profit: number;
}

export interface Product {
  id: number;
  name: string;
  brand: string;
  barcode: string;
  sku: string;
  hsn: string;
  category: string;
  image: string;
  stockQty: number;
  avgDailySale: number;
  confidenceScore: number;
  velocity: string;
  lastPurchaseDate: string;
  lastSaleDate: string;
  variants: Variant[];
  sizes: Size[];
  colors: Color[];
  vendors: Vendor[];
  purchaseHistory: PurchaseRecord[];
  salesHistory: SaleRecord[];
  insights: string[];
}

export const mockProducts: Product[] = [
  {
    id: 1,
    name: "US Polo Black Polo T-Shirt XL",
    brand: "US Polo",
    barcode: "890123456789",
    sku: "USP-BLK-XL",
    hsn: "610910",
    category: "Garments / Apparel",
    image: "shirt",
    stockQty: 120,
    avgDailySale: 4.0,
    confidenceScore: 85,
    velocity: "Fast Moving",
    lastPurchaseDate: "2026-05-24",
    lastSaleDate: "2026-06-07",
    variants: [
      { name: "Black XL", profitContribution: 42, soldQty: 140 },
      { name: "White L", profitContribution: 30, soldQty: 320 },
      { name: "Blue M", profitContribution: 20, soldQty: 280 },
      { name: "Grey XXL", profitContribution: 8, soldQty: 15 }
    ],
    sizes: [
      { name: "L", sold: 320, rec: "More" },
      { name: "M", sold: 280, rec: "More" },
      { name: "XL", sold: 140, rec: "More" },
      { name: "XXL", sold: 15, rec: "Less" }
    ],
    colors: [
      { name: "Black", sold: 290, revenue: 232000, profit: 104400, hex: "#0f172a" },
      { name: "White", sold: 220, revenue: 176000, profit: 79200, hex: "#e2e8f0" },
      { name: "Navy Blue", sold: 130, revenue: 104000, profit: 46800, hex: "#1e3a8a" }
    ],
    vendors: [
      { name: "Landmark Apparels", purchased: 500, cost: 200000, sales: 400000, profit: 200000, roi: 100, margin: 50, lastPurchase: "2026-05-24", isBest: true },
      { name: "Vogue Fabrications", purchased: 260, cost: 117000, sales: 218400, profit: 101400, roi: 86.6, margin: 46, lastPurchase: "2026-05-10", isBest: false }
    ],
    purchaseHistory: [
      { date: "2026-05-24", vendor: "Landmark Apparels", qty: 150, cost: 400, value: 60000, invoice: "INV-2026-891" },
      { date: "2026-05-02", vendor: "Vogue Fabrications", qty: 120, cost: 450, value: 54000, invoice: "INV-2026-778" },
      { date: "2026-04-12", vendor: "Landmark Apparels", qty: 200, cost: 400, value: 80000, invoice: "INV-2026-503" },
      { date: "2026-03-15", vendor: "Vogue Fabrications", qty: 140, cost: 450, value: 63000, invoice: "INV-2026-241" }
    ],
    salesHistory: [
      { date: "2026-06-07", qty: 12, revenue: 9600, profit: 4320 },
      { date: "2026-06-06", qty: 15, revenue: 12000, profit: 5400 },
      { date: "2026-06-05", qty: 8, revenue: 6400, profit: 2880 },
      { date: "2026-06-04", qty: 22, revenue: 17600, profit: 7920 },
      { date: "2026-06-03", qty: 14, revenue: 11200, profit: 5040 },
      { date: "2026-06-02", qty: 18, revenue: 14400, profit: 6480 },
      { date: "2026-06-01", qty: 10, revenue: 8000, profit: 3600 }
    ],
    insights: [
      "Black Polo T-Shirt generated 42% of brand profit this month.",
      "Current stock will last only 30 days based on average daily sales.",
      "Demand increased 23% compared to last month.",
      "Landmark Apparels provides the highest profit margin (50%).",
      "Size L contributes 38% of sales.",
      "Recommend purchasing 150 units within the next 7 days."
    ]
  },
  {
    id: 2,
    name: "Zara Linen Slim Fit Shirt M",
    brand: "Zara",
    barcode: "843402511223",
    sku: "ZRA-LNN-M",
    hsn: "620520",
    category: "Garments / Apparel",
    image: "shirt",
    stockQty: 45,
    avgDailySale: 2.5,
    confidenceScore: 78,
    velocity: "Medium Moving",
    lastPurchaseDate: "2026-05-28",
    lastSaleDate: "2026-06-08",
    variants: [
      { name: "White M", profitContribution: 45, soldQty: 200 },
      { name: "Blue L", profitContribution: 35, soldQty: 120 },
      { name: "Olive XL", profitContribution: 20, soldQty: 60 }
    ],
    sizes: [
      { name: "M", sold: 200, rec: "More" },
      { name: "L", sold: 120, rec: "More" },
      { name: "XL", sold: 60, rec: "Less" },
      { name: "S", sold: 20, rec: "Less" }
    ],
    colors: [
      { name: "White", sold: 180, revenue: 324000, profit: 129600, hex: "#f8fafc" },
      { name: "Blue", sold: 120, revenue: 216000, profit: 86400, hex: "#60a5fa" },
      { name: "Olive", sold: 80, revenue: 144000, profit: 57600, hex: "#84cc16" }
    ],
    vendors: [
      { name: "Inditex Sourcing", purchased: 400, cost: 320000, sales: 684000, profit: 364000, roi: 113.7, margin: 53.2, lastPurchase: "2026-05-28", isBest: true },
      { name: "Apex Textiles", purchased: 100, cost: 90000, sales: 162000, profit: 72000, roi: 80, margin: 44.4, lastPurchase: "2026-05-15", isBest: false }
    ],
    purchaseHistory: [
      { date: "2026-05-28", vendor: "Inditex Sourcing", qty: 80, cost: 800, value: 64000, invoice: "INV-IND-882" },
      { date: "2026-04-20", vendor: "Apex Textiles", qty: 100, cost: 900, value: 90000, invoice: "INV-APX-410" }
    ],
    salesHistory: [
      { date: "2026-06-08", qty: 4, revenue: 7200, profit: 2880 },
      { date: "2026-06-07", qty: 3, revenue: 5400, profit: 2160 },
      { date: "2026-06-06", qty: 5, revenue: 9000, profit: 3600 },
      { date: "2026-06-05", qty: 2, revenue: 3600, profit: 1440 }
    ],
    insights: [
      "White M variant accounts for 45% of profitability.",
      "Stock remaining will deplete in 18 days at current run-rate.",
      "Inditex Sourcing yields a higher ROI (113.7%) than Apex Textiles.",
      "Recommend ordering 80 units of size M and L combined."
    ]
  },
  {
    id: 3,
    name: "Nike Air Max Running Shoes 10",
    brand: "Nike",
    barcode: "191887766554",
    sku: "NKE-AM-10",
    hsn: "640411",
    category: "Footwear / Shoes",
    image: "package",
    stockQty: 18,
    avgDailySale: 1.2,
    confidenceScore: 92,
    velocity: "Slow Moving",
    lastPurchaseDate: "2026-04-10",
    lastSaleDate: "2026-06-06",
    variants: [
      { name: "Black 10", profitContribution: 55, soldQty: 150 },
      { name: "Grey 9", profitContribution: 30, soldQty: 110 },
      { name: "Blue 11", profitContribution: 15, soldQty: 30 }
    ],
    sizes: [
      { name: "10", sold: 150, rec: "More" },
      { name: "9", sold: 110, rec: "More" },
      { name: "11", sold: 30, rec: "Less" },
      { name: "8", sold: 40, rec: "Less" }
    ],
    colors: [
      { name: "Black", sold: 150, revenue: 1200000, profit: 600000, hex: "#0f172a" },
      { name: "Grey", sold: 110, revenue: 880000, profit: 440000, hex: "#64748b" },
      { name: "Blue", sold: 70, revenue: 560000, profit: 280000, hex: "#3b82f6" }
    ],
    vendors: [
      { name: "Nike Sports Distributor", purchased: 300, cost: 1200000, sales: 2400000, profit: 1200000, roi: 100, margin: 50, lastPurchase: "2026-04-10", isBest: true }
    ],
    purchaseHistory: [
      { date: "2026-04-10", vendor: "Nike Sports Distributor", qty: 50, cost: 4000, value: 200000, invoice: "INV-NKE-104" }
    ],
    salesHistory: [
      { date: "2026-06-06", qty: 1, revenue: 8000, profit: 4000 },
      { date: "2026-06-02", qty: 2, revenue: 16000, profit: 8000 }
    ],
    insights: [
      "Extremely low stock remaining (18 Units). Expected stock-out in 15 days.",
      "High profit margin per unit (50%), generating significant ROI.",
      "Size 10 sells 3.7x faster than other footwear sizes.",
      "Critical reorder needed immediately."
    ]
  },
  {
    id: 4,
    name: "Bayer Aspirin 81mg Heart Therapy 100 Tab",
    brand: "Bayer",
    barcode: "300450621401",
    sku: "BYR-ASP-100",
    hsn: "300490",
    category: "Pharmaceuticals / Pharmacy",
    image: "package",
    stockQty: 850,
    avgDailySale: 28.5,
    confidenceScore: 96,
    velocity: "Fast Moving",
    lastPurchaseDate: "2026-06-01",
    lastSaleDate: "2026-06-08",
    variants: [
      { name: "100 Tab Pack", profitContribution: 75, soldQty: 450 },
      { name: "200 Tab Pack", profitContribution: 25, soldQty: 120 }
    ],
    sizes: [
      { name: "100 Tab", sold: 450, rec: "More" },
      { name: "200 Tab", sold: 120, rec: "More" }
    ],
    colors: [
      { name: "White Tablets", sold: 570, revenue: 171000, profit: 85500, hex: "#ffffff" }
    ],
    vendors: [
      { name: "Bayer Pharma India", purchased: 1000, cost: 100000, sales: 200000, profit: 100000, roi: 100, margin: 50, lastPurchase: "2026-06-01", isBest: true }
    ],
    purchaseHistory: [
      { date: "2026-06-01", vendor: "Bayer Pharma India", qty: 500, cost: 100, value: 50000, invoice: "INV-BYR-210" }
    ],
    salesHistory: [
      { date: "2026-06-08", qty: 32, revenue: 9600, profit: 4800 },
      { date: "2026-06-07", qty: 28, revenue: 8400, profit: 4200 },
      { date: "2026-06-06", qty: 35, revenue: 10500, profit: 5250 }
    ],
    insights: [
      "Fast moving medicine with stable daily demand of 28.5 packs.",
      "Days remaining is 30 days. Recommend setting up auto-purchase at 200 packs.",
      "Vendor performance is perfect with 100% on-time delivery.",
      "Size 100 Tab yields 75% of profitability."
    ]
  },
  {
    id: 5,
    name: "Levis 511 Slim Fit Jeans 32",
    brand: "Levis",
    barcode: "052177341256",
    sku: "LEV-511-32",
    hsn: "620342",
    category: "Garments / Apparel",
    image: "shirt",
    stockQty: 220,
    avgDailySale: 0.2,
    confidenceScore: 42,
    velocity: "Slow Moving",
    lastPurchaseDate: "2026-03-01",
    lastSaleDate: "2026-05-01",
    variants: [
      { name: "Blue 32", profitContribution: 70, soldQty: 22 },
      { name: "Black 30", profitContribution: 30, soldQty: 10 }
    ],
    sizes: [
      { name: "32", sold: 22, rec: "Less" },
      { name: "30", sold: 10, rec: "Less" }
    ],
    colors: [
      { name: "Blue", sold: 22, revenue: 66000, profit: 26400, hex: "#1d4ed8" },
      { name: "Black", sold: 10, revenue: 30000, profit: 12000, hex: "#111827" }
    ],
    vendors: [
      { name: "Levis Strauss Corp", purchased: 300, cost: 450000, sales: 96000, profit: -354000, roi: -78.6, margin: 40, lastPurchase: "2026-03-01", isBest: false }
    ],
    purchaseHistory: [
      { date: "2026-03-01", vendor: "Levis Strauss Corp", qty: 300, cost: 1500, value: 450000, invoice: "INV-LEV-990" }
    ],
    salesHistory: [
      { date: "2026-05-01", qty: 1, revenue: 3000, profit: 1200 }
    ],
    insights: [
      "Extremely slow movement (0.2 units/day). Stock will last over 1000 days.",
      "High storage footprint warning. High capital locked (₹2,70,000).",
      "Do NOT purchase again. Stock liquidation suggested."
    ]
  },
  {
    id: 6,
    name: "Reebok Retro Classic Sneakers 9",
    brand: "Reebok",
    barcode: "887766554433",
    sku: "RBK-RET-9",
    hsn: "640411",
    category: "Footwear / Shoes",
    image: "package",
    stockQty: 85,
    avgDailySale: 0.0,
    confidenceScore: 12,
    velocity: "Slow Moving",
    lastPurchaseDate: "2026-01-10",
    lastSaleDate: "2026-02-15",
    variants: [
      { name: "White 9", profitContribution: 100, soldQty: 5 }
    ],
    sizes: [
      { name: "9", sold: 5, rec: "Less" }
    ],
    colors: [
      { name: "White", sold: 5, revenue: 45000, profit: 18000, hex: "#f3f4f6" }
    ],
    vendors: [
      { name: "Reebok Sourcing India", purchased: 90, cost: 450000, sales: 45000, profit: -405000, roi: -90, margin: 40, lastPurchase: "2026-01-10", isBest: false }
    ],
    purchaseHistory: [
      { date: "2026-01-10", vendor: "Reebok Sourcing India", qty: 90, cost: 5000, value: 450000, invoice: "INV-RBK-001" }
    ],
    salesHistory: [
      { date: "2026-02-15", qty: 2, revenue: 18000, profit: 7200 }
    ],
    insights: [
      "Detected as DEAD STOCK. Zero sales in the last 113 days.",
      "Recommend immediate heavy discounts (30-50%) to free up shelf space.",
      "Do not reorder under any circumstances."
    ]
  }
];

export interface VendorDetail {
  name: string;
  category: string;
  purchasedQty: number;
  cost: number;
  sales: number;
  profit: number;
  roi: number;
  margin: number;
  returnedQty: number;
  returnTimes: number;
  outstandingPayment: number;
  agingStatus: string;
  dueDate: string;
  classification: string;
  monthlyPurchases: number[];
  monthlyProfits: number[];
}

export const mockVendorsDetail: VendorDetail[] = [
  {
    name: "Landmark Apparels",
    category: "Garments / Apparel",
    purchasedQty: 1200,
    cost: 480000,
    sales: 960000,
    profit: 480000,
    roi: 100.0,
    margin: 50.0,
    returnedQty: 15,
    returnTimes: 2,
    outstandingPayment: 50000,
    agingStatus: "Within Term",
    dueDate: "2026-06-24",
    classification: "Quality Supplier",
    monthlyPurchases: [100000, 120000, 130000, 130000],
    monthlyProfits: [50000, 60000, 65000, 65000]
  },
  {
    name: "Vogue Fabrications",
    category: "Garments / Apparel",
    purchasedQty: 1600,
    cost: 640000,
    sales: 1020000,
    profit: 380000,
    roi: 59.4,
    margin: 37.3,
    returnedQty: 136,
    returnTimes: 12,
    outstandingPayment: 120000,
    agingStatus: "Overdue 15d",
    dueDate: "2026-05-28",
    classification: "Quantity Supplier",
    monthlyPurchases: [120000, 160000, 180000, 180000],
    monthlyProfits: [45000, 95000, 120000, 120000]
  },
  {
    name: "Inditex Sourcing",
    category: "Garments / Apparel",
    purchasedQty: 600,
    cost: 480000,
    sales: 1020000,
    profit: 540000,
    roi: 112.5,
    margin: 52.9,
    returnedQty: 5,
    returnTimes: 1,
    outstandingPayment: 0,
    agingStatus: "Paid",
    dueDate: "-",
    classification: "Quality Supplier",
    monthlyPurchases: [80000, 110000, 140000, 150000],
    monthlyProfits: [42000, 58000, 74000, 80000]
  },
  {
    name: "Apex Textiles",
    category: "Garments / Apparel",
    purchasedQty: 900,
    cost: 360000,
    sales: 580000,
    profit: 220000,
    roi: 61.1,
    margin: 37.9,
    returnedQty: 56,
    returnTimes: 8,
    outstandingPayment: 45000,
    agingStatus: "Due Today",
    dueDate: "2026-06-12",
    classification: "Quantity Supplier",
    monthlyPurchases: [70000, 90000, 100000, 100000],
    monthlyProfits: [26000, 34000, 38000, 38000]
  },
  {
    name: "Nike Sports Distributor",
    category: "Footwear / Shoes",
    purchasedQty: 450,
    cost: 1800000,
    sales: 3600000,
    profit: 1800000,
    roi: 100.0,
    margin: 50.0,
    returnedQty: 9,
    returnTimes: 2,
    outstandingPayment: 200000,
    agingStatus: "Overdue 30d",
    dueDate: "2026-05-13",
    classification: "Quality Supplier",
    monthlyPurchases: [400000, 420000, 480000, 500000],
    monthlyProfits: [200000, 210000, 240000, 250000]
  },
  {
    name: "Bayer Pharma India",
    category: "Pharmaceuticals / Pharmacy",
    purchasedQty: 3000,
    cost: 300000,
    sales: 600000,
    profit: 300000,
    roi: 100.0,
    margin: 50.0,
    returnedQty: 3,
    returnTimes: 1,
    outstandingPayment: 20000,
    agingStatus: "Within Term",
    dueDate: "2026-06-20",
    classification: "Quality Supplier",
    monthlyPurchases: [60000, 70000, 80000, 90000],
    monthlyProfits: [30000, 35000, 40000, 45000]
  },
  {
    name: "Levis Strauss Corp",
    category: "Garments / Apparel",
    purchasedQty: 500,
    cost: 750000,
    sales: 900000,
    profit: 150000,
    roi: 20.0,
    margin: 16.7,
    returnedQty: 47,
    returnTimes: 7,
    outstandingPayment: 0,
    agingStatus: "Paid",
    dueDate: "-",
    classification: "Quantity Supplier",
    monthlyPurchases: [150000, 180000, 200000, 220000],
    monthlyProfits: [25000, 30000, 33000, 36000]
  }
];

export interface CustomerDetail {
  name: string;
  tier: string;
  ordersDone: number;
  totalQty: number;
  totalSpent: number;
  avgTicketSize: number;
  returnsCount: number;
  timesReturned: number;
  status: string;
  monthlySpent: number[];
}

export const mockCustomersDetail: CustomerDetail[] = [
  {
    name: "Rahul Sharma",
    tier: "VIP",
    ordersDone: 42,
    totalQty: 120,
    totalSpent: 182000,
    avgTicketSize: 4333,
    returnsCount: 2,
    timesReturned: 2,
    status: "Active",
    monthlySpent: [30000, 40000, 50000, 62000]
  },
  {
    name: "Anita Desai",
    tier: "Gold",
    ordersDone: 28,
    totalQty: 85,
    totalSpent: 98000,
    avgTicketSize: 3500,
    returnsCount: 1,
    timesReturned: 1,
    status: "Active",
    monthlySpent: [15000, 22000, 28000, 33000]
  },
  {
    name: "Vikram Malhotra",
    tier: "Gold",
    ordersDone: 25,
    totalQty: 150,
    totalSpent: 112000,
    avgTicketSize: 4480,
    returnsCount: 6,
    timesReturned: 4,
    status: "Active",
    monthlySpent: [20000, 25000, 32000, 35000]
  },
  {
    name: "Priya Patel",
    tier: "Regular",
    ordersDone: 12,
    totalQty: 30,
    totalSpent: 35000,
    avgTicketSize: 2916,
    returnsCount: 0,
    timesReturned: 0,
    status: "Active",
    monthlySpent: [5000, 8000, 10000, 12000]
  },
  {
    name: "Amit Kumar",
    tier: "Regular",
    ordersDone: 18,
    totalQty: 90,
    totalSpent: 54000,
    avgTicketSize: 3000,
    returnsCount: 8,
    timesReturned: 5,
    status: "Active",
    monthlySpent: [10000, 12000, 15000, 17000]
  },
  {
    name: "Rajesh Varma",
    tier: "Silver",
    ordersDone: 9,
    totalQty: 45,
    totalSpent: 38000,
    avgTicketSize: 4222,
    returnsCount: 1,
    timesReturned: 1,
    status: "Active",
    monthlySpent: [6000, 9000, 11000, 12000]
  },
  {
    name: "Sangeeta Shah",
    tier: "VIP",
    ordersDone: 35,
    totalQty: 110,
    totalSpent: 142000,
    avgTicketSize: 4057,
    returnsCount: 3,
    timesReturned: 3,
    status: "Active",
    monthlySpent: [25000, 32000, 40000, 45000]
  },
  {
    name: "John Doe",
    tier: "Regular",
    ordersDone: 5,
    totalQty: 80,
    totalSpent: 24000,
    avgTicketSize: 4800,
    returnsCount: 12,
    timesReturned: 3,
    status: "At Risk",
    monthlySpent: [4000, 5000, 7000, 8000]
  }
];

export interface EmployeeDetail {
  name: string;
  role: string;
  attendanceRate: number;
  daysPresent: number;
  lateDays: number;
  overtimeHours: number;
  invoicesGenerated: number;
  salesRevenueBrought: number;
  profitBrought: number;
  monthlySales: number[];
}

export const mockEmployeesDetail: EmployeeDetail[] = [
  {
    name: "Vikram Singh",
    role: "Sales Representative",
    attendanceRate: 98.4,
    daysPresent: 25,
    lateDays: 0,
    overtimeHours: 12,
    invoicesGenerated: 118,
    salesRevenueBrought: 340000,
    profitBrought: 153000,
    monthlySales: [65000, 80000, 90000, 105000]
  },
  {
    name: "Priya Patel",
    role: "Sales Executive",
    attendanceRate: 96.0,
    daysPresent: 24,
    lateDays: 1,
    overtimeHours: 8,
    invoicesGenerated: 95,
    salesRevenueBrought: 260000,
    profitBrought: 117000,
    monthlySales: [50000, 62000, 70000, 78000]
  },
  {
    name: "Amit Kumar",
    role: "Sales Associate",
    attendanceRate: 92.0,
    daysPresent: 23,
    lateDays: 3,
    overtimeHours: 2,
    invoicesGenerated: 74,
    salesRevenueBrought: 180000,
    profitBrought: 81000,
    monthlySales: [35000, 42000, 48000, 55000]
  },
  {
    name: "Neha Sharma",
    role: "Cashier / Sales",
    attendanceRate: 95.2,
    daysPresent: 24,
    lateDays: 2,
    overtimeHours: 0,
    invoicesGenerated: 125,
    salesRevenueBrought: 125000,
    profitBrought: 56250,
    monthlySales: [25000, 28000, 32000, 40000]
  },
  {
    name: "Rajesh Iyer",
    role: "Customer Success",
    attendanceRate: 94.4,
    daysPresent: 24,
    lateDays: 1,
    overtimeHours: 4,
    invoicesGenerated: 42,
    salesRevenueBrought: 85000,
    profitBrought: 38250,
    monthlySales: [15000, 20000, 22000, 28000]
  },
  {
    name: "Anil Kapoor",
    role: "Delivery & Sales",
    attendanceRate: 90.4,
    daysPresent: 22,
    lateDays: 4,
    overtimeHours: 15,
    invoicesGenerated: 38,
    salesRevenueBrought: 75000,
    profitBrought: 33750,
    monthlySales: [12000, 15000, 20000, 28000]
  },
  {
    name: "Sunita Rao",
    role: "Sales Trainee",
    attendanceRate: 97.6,
    daysPresent: 25,
    lateDays: 0,
    overtimeHours: 1,
    invoicesGenerated: 32,
    salesRevenueBrought: 62000,
    profitBrought: 27900,
    monthlySales: [10000, 12000, 18000, 22000]
  },
  {
    name: "Rohan Joshi",
    role: "Inventory / Sales",
    attendanceRate: 88.0,
    daysPresent: 22,
    lateDays: 5,
    overtimeHours: 6,
    invoicesGenerated: 20,
    salesRevenueBrought: 45000,
    profitBrought: 20250,
    monthlySales: [8000, 10000, 12000, 15000]
  }
];
