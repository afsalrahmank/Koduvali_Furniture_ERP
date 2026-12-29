/* eslint-disable @typescript-eslint/no-explicit-any */
import { DEFAULT_VEHICLES } from "../vehicles";
import { computeDoc } from "./calc";

export type Row = Record<string, any>;
export type DemoDb = Record<string, any>;

export const DB_VERSION = 2;
const DAY = 86400000;

export const localDate = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** Small seeded random generator, so every tester starts with the same data. */
const rng = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const CATEGORIES = ["Sofas", "Beds", "Dining", "Wardrobes", "Chairs", "Tables", "Mattresses", "Office"];
const BRANDS = ["Malabar Teak", "HomeLine", "RestWell", "UrbanNest"];
// name, category index, brand index, cost, price, stock wanted, min stock, HSN
const PRODUCTS: [string, number, number, number, number, number, number, string][] = [
  ["Teak Wood 3 Seater Sofa", 0, 0, 24500, 34900, 8, 3, "94016100"],
  ["L Shape Fabric Sofa", 0, 3, 31000, 45500, 5, 2, "94016100"],
  ["Recliner Single Seater", 0, 3, 14200, 21500, 6, 3, "94016100"],
  ["Sofa Cum Bed", 0, 1, 16800, 24900, 2, 3, "94014000"],
  ["King Size Teak Cot", 1, 0, 27500, 39500, 7, 2, "94035010"],
  ["Queen Size Storage Bed", 1, 1, 19800, 28900, 9, 3, "94035010"],
  ["Single Cot Rosewood Finish", 1, 1, 7600, 11500, 14, 4, "94035010"],
  ["6 Seater Dining Set", 2, 0, 28800, 41900, 4, 2, "94036000"],
  ["4 Seater Glass Dining Set", 2, 3, 15600, 22900, 6, 2, "94036000"],
  ["3 Door Wardrobe", 3, 1, 17200, 25500, 7, 2, "94035090"],
  ["Sliding Door Wardrobe", 3, 3, 26400, 37900, 3, 2, "94035090"],
  ["Steel Almirah", 3, 1, 9800, 14500, 10, 3, "94032010"],
  ["Office Revolving Chair", 4, 3, 3900, 6200, 22, 6, "94013100"],
  ["Plastic Arm Chair", 4, 1, 420, 750, 64, 20, "94018000"],
  ["Rocking Chair Teak", 4, 0, 6800, 10500, 0, 2, "94016900"],
  ["Coffee Table Teak", 5, 0, 5200, 8400, 12, 4, "94036000"],
  ["Study Table with Shelf", 5, 1, 4800, 7600, 15, 4, "94036000"],
  ["TV Unit Modern", 5, 3, 8900, 13500, 8, 3, "94036000"],
  ["Orthopaedic Mattress Queen", 6, 2, 9200, 14900, 16, 5, "94042990"],
  ["Coir Mattress Single", 6, 2, 2900, 4600, 28, 8, "94042190"],
  ["Memory Foam Pillow", 6, 2, 480, 950, 3, 15, "94049000"],
  ["Executive Office Desk", 7, 3, 13800, 20500, 5, 2, "94033010"],
  ["File Cabinet 4 Drawer", 7, 1, 7200, 10900, 7, 2, "94031010"],
  ["Shoe Rack Wooden", 5, 1, 2300, 3900, 19, 5, "94036000"],
];
const CUSTOMERS: [string, string][] = [
  ["Rahul Nair", "Koduvally"], ["Fathima Beevi", "Thamarassery"], ["Abdul Kareem", "Kunnamangalam"],
  ["Anjali Menon", "Kozhikode"], ["Suresh Kumar", "Omassery"], ["Shameena K", "Koduvally"],
  ["Green Valley Resort", "Wayanad"], ["Vishnu Prasad", "Balussery"], ["Haris Mohammed", "Mukkam"],
  ["Lakshmi Devi", "Kozhikode"], ["City Dental Clinic", "Kunnamangalam"], ["Jasmine Apartments", "Kozhikode"],
  ["Nisha Joseph", "Thiruvambady"], ["Basheer P", "Koduvally"], ["Sunrise Public School", "Narikkuni"],
  ["Arun Raj", "Elettil"],
];
const VENDORS: [string, string][] = [
  ["Nilambur Timber Works", "Nilambur"], ["Kerala Foam Industries", "Kochi"], ["Classic Steel Furniture", "Coimbatore"],
  ["Southern Upholstery", "Bengaluru"], ["Modern Glass House", "Kozhikode"], ["Trident Office Systems", "Chennai"],
];
const EMPLOYEES: [string, string, string][] = [
  ["Sameer Ali", "Store Manager", "manager"], ["Divya Krishnan", "Sales Executive", "sales_counter"],
  ["Midhun Das", "Sales Executive", "sales_counter"], ["Rasheed K", "Cashier", "cashier"], ["Asha Mathew", "Accountant", "accountant"],
];
const EXPENSE_CATS = ["Rent", "Electricity", "Salaries", "Transport", "Tea & Refreshments", "Repairs", "Bank Charges"];
// Customers that buy as a business (index in CUSTOMERS)
const BUSINESSES = [6, 10, 11, 14];

const ACCOUNTS: [string, string, string, string][] = [
  ["1000", "Cash in Hand", "ASSET", "CASH"], ["1010", "Bank Account", "ASSET", "BANK"],
  ["1100", "Accounts Receivable", "ASSET", "ACCOUNTS_RECEIVABLE"], ["1150", "Vendor Credit Receivable", "ASSET", "CURRENT_ASSET"],
  ["1200", "Inventory", "ASSET", "INVENTORY"], ["1310", "Input CGST", "ASSET", "TAX_ASSET"],
  ["1320", "Input SGST", "ASSET", "TAX_ASSET"], ["1330", "Input IGST", "ASSET", "TAX_ASSET"],
  ["1500", "Furniture & Fixtures", "ASSET", "FIXED_ASSET"],
  ["2000", "Accounts Payable", "LIABILITY", "ACCOUNTS_PAYABLE"], ["2100", "Customer Credit Liability", "LIABILITY", "CURRENT_LIABILITY"],
  ["2210", "Output CGST", "LIABILITY", "TAX_LIABILITY"], ["2220", "Output SGST", "LIABILITY", "TAX_LIABILITY"],
  ["2230", "Output IGST", "LIABILITY", "TAX_LIABILITY"],
  ["3000", "Owner's Capital", "EQUITY", "CAPITAL"],
  ["4000", "Sales", "INCOME", "SALES"], ["4100", "Sales Returns", "INCOME", "SALES_RETURN"],
  ["4200", "Sales Discount", "INCOME", "SALES_DISCOUNT"], ["4900", "Other Income", "INCOME", "OTHER_INCOME"],
  ["5000", "Cost of Goods Sold", "EXPENSE", "COGS"], ["5100", "Purchase Returns", "EXPENSE", "PURCHASE_RETURN"],
  ["6000", "General Expenses", "EXPENSE", "OPERATING_EXPENSE"],
];

export const DEFAULT_MAPPING: Row = {
  cashAccount: "1000", bankAccount: "1010", accountsReceivable: "1100", vendorCreditReceivable: "1150",
  accountsPayable: "2000", customerCreditLiability: "2100", inputCgst: "1310", inputSgst: "1320", inputIgst: "1330",
  outputCgst: "2210", outputSgst: "2220", outputIgst: "2230", salesAccount: "4000", salesReturnAccount: "4100",
  salesDiscountAccount: "4200", cogsAccount: "5000", purchaseReturnAccount: "5100", generalExpensesAccount: "6000",
};

const PERMISSION_GROUPS: Record<string, string[]> = {
  sale: ["invoice", "order", "quotation", "return"], purchase: ["invoice", "order", "return"],
  customer: ["records"], vendor: ["records"], stock: ["review"], payments: ["payment_in", "payment_out"],
  expenses: ["records"], reports: ["sales", "purchase", "accounts"], settings: ["general", "users"],
};
const title = (s: string) => s.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

export const PERMISSIONS: Row[] = Object.entries(PERMISSION_GROUPS).flatMap(([category, subs]) =>
  subs.flatMap((sub) =>
    ["view", "create", "edit", "delete"].map((action) => ({
      id: `perm-${category}-${sub}-${action}`,
      name: `${category}.${sub}.${action}`,
      displayName: `${title(action)} ${title(sub)}`,
      category, subcategory: sub, description: null, isActive: true,
    }))
  )
);

const docSettings = (p: string, extra: Row = {}): Row => ({
  [`${p}EnableType`]: false, [`${p}DefaultType`]: "general", [`${p}CustomTypeNames`]: {},
  [`${p}EnableReference`]: true, [`${p}EnableSalesman`]: true, [`${p}TaxInclusive`]: true,
  [`${p}ShowBeforeTax`]: true, [`${p}EnableBeforeTaxDiscount1`]: true, [`${p}EnableBeforeTaxDiscount2`]: false,
  [`${p}EnableBeforeTaxAdjustment`]: false, [`${p}EnableBeforeTaxAddition`]: false,
  [`${p}ShowGstType`]: true, [`${p}ShowGstPercent`]: true, [`${p}GstType`]: "state", [`${p}GstPercent`]: "0.00",
  [`${p}EstimatePercent`]: "0.00", [`${p}ShowAfterTax`]: true, [`${p}EnableAfterTaxDiscount1`]: true,
  [`${p}EnableAfterTaxDiscount2`]: false, [`${p}EnableAfterTaxAdjustment`]: false, [`${p}EnableAfterTaxAddition`]: false,
  [`${p}EnableFreightAmount`]: true, [`${p}EnableSaleNote`]: true, [`${p}EnableReturnOption`]: true,
  [`${p}EnableInstantPurchase`]: false, [`${p}EnableReturnRef`]: true, [`${p}MarginPercent`]: 0,
  [`${p}Template`]: "template1", [`${p}PrimaryColor`]: "#4F46E5", [`${p}PaperType`]: "regular",
  [`${p}ExtraSpaceTop`]: 0, [`${p}EndingNote`]: "Thank you for shopping with us!",
  ...extra,
});
const paySettings = (p: string): Row => ({
  [`${p}EnableUPI`]: true, [`${p}EnableCard`]: true, [`${p}EnableCash`]: true, [`${p}EnableCheque`]: true,
  [`${p}EnableBNPL`]: false, [`${p}CustomMethods`]: [],
});

function defaultSettings(today: Date): Row {
  const fy = today.getMonth() >= 3 ? today.getFullYear() : today.getFullYear() - 1;
  return {
    id: "demo-settings", storeId: "demo-store",
    financialYearStart: `${fy}-04-01`, financialYearEnd: `${fy + 1}-03-31`,
    currency: "INR", stopSaleOnNegativeStock: false, separateCashCounter: false, bankAccountId: "bank-1",
    printCompanyName: "Koduvali Furniture (Demo)", printCompanyLogo: "", printCompanyAddress: "Main Road, Koduvally, Kerala 673572",
    printCompanyEmail: "demo@example.com", printCompanyPhone: "9000000000", printCompanyGstNumber: "32ABCDE1234F1Z5",
    printPaperSize: "A4", printOrientation: "portrait", printCompanyNameTextSize: "medium", printInvoiceTextSize: "medium",
    printRepeatHeader: true, printRegularPrinterDefault: false, printEnableMultipleCopies: false,
    bankDetails: { name: "Demo Bank", accHolderName: "Koduvali Furniture", accNo: "000000000000", ifscCode: "DEMO0000001" },
    invoiceShowSalesmanName: true, invoiceShowSalesmanCode: true, customTypeNames: {}, showGstType: true, showGstPercent: true,
    ...docSettings("invoice"), ...docSettings("salesOrder"), ...docSettings("salesQuotation"),
    ...docSettings("purchaseInvoice", {
      purchaseInvoiceTaxInclusive: false, purchaseInvoiceEnableDateChange: true, purchaseInvoiceEnableTimeChange: true,
      purchaseInvoiceEnablePurchaseNote: true, purchaseInvoiceEnableUnknownItem: true,
    }),
    ...paySettings("paymentMethod"), ...paySettings("salesOrderPaymentMethod"),
    ...paySettings("salesQuotationPaymentMethod"), ...paySettings("purchaseInvoicePaymentMethod"),
  };
}

export const numberSetting = (id: string, prefix: string, next: number): Row => ({
  id, storeId: "demo-store", prefix, suffix: "", totalLength: 4, startNumber: "1", currentNumber: String(next), padWith: "0", isActive: true,
});

export function createSeed(now = new Date()): DemoDb {
  const rand = rng(20240817);
  const int = (a: number, b: number) => a + Math.floor(rand() * (b - a + 1));
  const pick = <T,>(a: T[]): T => a[Math.floor(rand() * a.length)];
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 9);
  /** ISO timestamp `ago` days back in shop hours; never in the future. */
  const at = (ago: number) => {
    const d = new Date(today.getTime() - ago * DAY);
    d.setHours(int(10, 18), int(0, 59), 0, 0);
    return new Date(Math.min(d.getTime(), now.getTime())).toISOString();
  };
  const base = (id: string, iso: string): Row => ({ id, _s: 1, storeId: "demo-store", createdBy: "demo-user", isActive: true, createdAt: iso, updatedAt: iso });
  const old = at(200);

  const categories: Row[] = CATEGORIES.map((n, i) => ({ ...base(`cat-${i + 1}`, old), categoryCode: `CAT${i + 1}`, categoryName: n, description: n, updatedBy: null }));
  const brands: Row[] = BRANDS.map((n, i) => ({ id: `brand-${i + 1}`, brandCode: `BR${i + 1}`, brandName: n }));
  const vendors: Row[] = VENDORS.map(([n, city], i) => ({
    ...base(`ven-${i + 1}`, old), vendorCode: `VEN${String(i + 1).padStart(3, "0")}`, vendorName: n, tradeName: n,
    contactNumber: `91000000${String(i + 1).padStart(2, "0")}`, email: `vendor${i + 1}@example.com`, gstin: `32DEMOV${1000 + i}F1Z5`,
    address: "Industrial Area", city, state: city === "Bengaluru" ? "Karnataka" : ["Coimbatore", "Chennai"].includes(city) ? "Tamil Nadu" : "Kerala",
    country: "India", pinCode: "673001", categories: [], types: [], departments: [], openingBalanceAmount: 0, openingBalanceType: "credit",
  }));
  const customers: Row[] = CUSTOMERS.map(([n, city], i) => ({
    ...base(`cus-${i + 1}`, at(200 - i * 9)), customerCode: `CUS${String(i + 1).padStart(3, "0")}`, customerName: n,
    phoneNumber: `90000000${String(i + 1).padStart(2, "0")}`, phoneNumber2: i % 3 ? "" : `90000001${String(i + 1).padStart(2, "0")}`, email: `customer${i + 1}@example.com`, gstin: BUSINESSES.includes(i) ? `32DEMOC${1000 + i}F1Z5` : "", address: "Demo Street", city,
    state: "Kerala", country: "India", pinCode: "673572", categories: [], types: [], openingBalanceAmount: 0, openingBalanceType: "debit",
  }));
  const employees: Row[] = EMPLOYEES.map(([n, job], i) => ({
    ...base(`emp-${i + 1}`, old), name: n, employeeCode: `EMP${String(i + 1).padStart(3, "0")}`, employeeId: `EMP${String(i + 1).padStart(3, "0")}`,
    jobTitle: job, phoneNumber1: `92000000${String(i + 1).padStart(2, "0")}`, email: `staff${i + 1}@example.com`,
    gender: [1, 4].includes(i) ? "female" : "male", dateOfJoin: old.slice(0, 10), wageType: "Monthly", remuneration: "18000", place: "Koduvally", state: "Kerala",
  }));
  const roles: Row[] = [["manager", "Manager"], ["sales_counter", "Sales Counter"], ["cashier", "Cashier"], ["accountant", "Accountant"]].map(([type, name], i) => ({
    ...base(`role-${i + 1}`, old), name, type, description: `${name} access`, canCreateSubRoles: type === "manager",
    permissionIds: PERMISSIONS.filter((p) => type === "manager" || (type === "accountant" ? /payments|expenses|reports/ : /sale|customer/).test(p.category)).map((p) => p.id),
  }));
  const users: Row[] = employees.map((e, i) => ({
    ...base(`user-${i + 1}`, old), username: e.name.split(" ")[0].toLowerCase(), employeeId: e.id,
    roleId: roles.find((r) => r.type === EMPLOYEES[i][2])!.id, counterCode: i === 3 ? "C1" : "",
  }));
  const products: Row[] = PRODUCTS.map(([n, c, b, cost, price, stock, min, hsn], i) => ({
    ...base(`prd-${i + 1}`, old), productCode: `KF${String(i + 1).padStart(3, "0")}`, itemName: n, barcode: `890100000${String(i + 1).padStart(4, "0")}`,
    mrp: Math.round((price * 1.15) / 10) * 10, salePrice: price, purchasePrice: cost, minQty: min, gstRate: 18, hsnCode: hsn, status: "active",
    isService: false, isTaxable: true, isReturnable: true, isExchangeable: true, categoryId: `cat-${c + 1}`, brandId: `brand-${b + 1}`,
    supplierId: `ven-${[1, 4, 4, 2, 1, 3, 1, 1, 5, 3, 3, 3, 6, 3, 1, 1, 1, 4, 2, 2, 2, 6, 3, 1][i]}`, stock, openingStock: 0,
  }));

  const salesmen = employees.slice(0, 4);
  const line = (p: Row, qty: number, purchase = false): Row => ({
    productId: p.id, itemName: p.itemName, barcode: p.barcode, hsnCode: p.hsnCode, unit: "Nos", quantity: qty,
    rate: purchase ? p.purchasePrice : p.salePrice, mrp: p.mrp, salePrice: p.salePrice, purchaseRate: p.purchasePrice, costPrice: p.purchasePrice,
    discountAmount: purchase ? 0 : rand() < 0.25 ? Math.round((p.salePrice * 0.05) / 10) * 10 : 0, adjustment: 0, taxPercent: p.gstRate, estimatePercent: 0,
  });
  // Cheaper goods sell more often and in larger quantities
  const sellable = products.filter((p) => p.itemName !== "Rocking Chair Teak" && p.itemName !== "File Cabinet 4 Drawer");
  const items = (n: number) => {
    const chosen = new Map<string, Row>();
    while (chosen.size < n) { const p = pick(sellable); chosen.set(p.id, p); }
    return [...chosen.values()].map((p) => line(p, p.salePrice < 1000 ? int(2, 8) : p.salePrice < 8000 ? int(1, 3) : 1));
  };
  const party = (c: Row) => ({ customerId: c.id, customerCode: c.customerCode, customerName: c.customerName, customerPhone: c.phoneNumber });
  const staff = (s: Row) => ({ salesmanId: s.id, salesmanCode: s.employeeCode, salesmanName: s.name });
  const methods = ["cash", "upi", "upi", "card", "cash", "check"];
  /** Card and cheque money goes to the second bank, UPI to the main one. */
  const split = (method: string, amount: number): Row => ({ method, amount, ...(method === "cash" ? {} : { bankAccountId: method === "upi" ? "bank-1" : "bank-2" }) });
  const pay = (total: number, part: number) => {
    const amount = Math.round(total * part);
    const method = pick(methods);
    return amount > 0 ? { paymentMethods: [method], paymentBreakdown: [split(method, amount)], paidAmount: amount } : { paymentMethods: [], paymentBreakdown: [], paidAmount: 0 };
  };

  // ── Sales: busier in recent weeks, always a few for today ──
  const days: number[] = [];
  for (let d = 180; d > 45; d -= int(2, 4)) days.push(d);
  for (let d = 45; d > 0; d--) for (let k = int(0, 2); k > 0; k--) days.push(d);
  days.push(1, 0, 0, 0);
  const sales = days.map((ago, i) => {
    const iso = at(ago);
    const body: Row = { ...party(pick(customers)), ...staff(pick(salesmen)), items: items(int(1, 3)), isTaxInclusive: true, gstType: "GST" };
    const total = computeDoc(body).totalAmount;
    const paid = pay(total, rand() < 0.72 ? 1 : pick([0, 0.3, 0.5]));
    const gstin = customers.find((c) => c.id === body.customerId)!.gstin;
    Object.assign(body, { billType: gstin ? "b2b" : "b2c", customerGstin: gstin, vehicleNumber: i % 2 ? "" : DEFAULT_VEHICLES[(i / 2) % DEFAULT_VEHICLES.length] });
    return { ...base(`sal-${i + 1}`, iso), invoiceNumber: `INV${String(i + 1).padStart(4, "0")}`, invoiceDate: iso, invoiceTime: iso, status: "confirmed", ...body, ...paid, initialPaid: paid.paidAmount, returnAmountApplied: 0 } as Row;
  });

  // ── Purchases: restock from each vendor every couple of weeks ──
  const purchases: Row[] = [];
  for (let d = 175, v = 0; d >= 2; d -= int(6, 11), v++) {
    const vendor = vendors[v % vendors.length];
    const goods = products.filter((p) => p.supplierId === vendor.id);
    if (!goods.length) continue;
    const iso = at(d);
    const lines = goods.slice(0, 4).map((p) => line(p, p.purchasePrice < 1000 ? int(10, 25) : int(1, 4), true));
    const body: Row = { vendorId: vendor.id, vendorCode: vendor.vendorCode, ...staff(salesmen[0]), items: lines, isTaxInclusive: false, gstType: "GST" };
    const paid = pay(computeDoc(body).totalAmount, rand() < 0.6 ? 1 : pick([0, 0.4]));
    const n = purchases.length + 1;
    purchases.push({ ...base(`pur-${n}`, iso), invoiceNumber: `PUR${String(n).padStart(4, "0")}`, reference: `BILL-${2400 + n}`, invoiceDate: iso, invoiceTime: iso, purchaseDate: new Date(new Date(iso).getTime() - (n % 3) * 2 * DAY).toISOString(), status: "confirmed", ...body, ...paid, initialPaid: paid.paidAmount, returnAmountApplied: 0 });
  }

  // Opening stock is whatever makes today's stock level come out right
  for (const p of products) {
    const qty = (docs: Row[]) => docs.flatMap((d) => d.items as Row[]).filter((i) => i.productId === p.id).reduce((s, i) => s + i.quantity, 0);
    p.openingStock = Math.max(0, p.stock + qty(sales) - qty(purchases));
    p.stock = p.openingStock + qty(purchases) - qty(sales);
  }

  const paymentsIn: Row[] = [];
  const paymentsOut: Row[] = [];
  const settle = (docs: Row[], out: Row[], kind: "in" | "out") => {
    docs.filter((d) => d.paidAmount < computeDoc(d).totalAmount).forEach((d, i) => {
      const age = Math.floor((now.getTime() - new Date(d.invoiceDate).getTime()) / DAY);
      if (i % 2 || age < 8) return;
      const due = computeDoc(d).totalAmount - d.paidAmount;
      const amount = i % 4 ? due : Math.round(due / 2);
      const method = pick(["cash", "upi", "card"]);
      const iso = at(int(1, age - 5));
      const n = out.length + 1;
      out.push({
        ...base(`pay-${kind}-${n}`, iso), paymentNumber: `${kind === "in" ? "PIN" : "POUT"}${String(n).padStart(4, "0")}`, amount, paymentMethod: method,
        paymentMethods: [method], paymentBreakdown: [split(method, amount)], paymentDate: iso.slice(0, 10), paymentTime: iso, remarks: "",
        ...(kind === "in" ? { customerId: d.customerId } : { vendorId: d.vendorId }),
        allocations: [{ id: `alloc-${kind}-${n}`, docId: d.id, allocatedAmount: amount }],
      });
      d.paidAmount += amount;
    });
  };
  settle(sales, paymentsIn, "in");
  settle(purchases, paymentsOut, "out");

  const orderDoc = (prefix: string, i: number, ago: number, dateKey: string, numKey: string, extra: Row): Row => {
    const iso = at(ago);
    return { ...base(`${prefix.toLowerCase()}-${i}`, iso), [numKey]: `${prefix}${String(i).padStart(4, "0")}`, [`${dateKey}Date`]: iso, [`${dateKey}Time`]: iso, isTaxInclusive: true, gstType: "GST", ...extra };
  };
  const salesOrders = [12, 9, 6, 4, 2, 0].map((ago, i) => orderDoc("SO", i + 1, ago, "order", "orderNumber", { ...party(pick(customers)), ...staff(pick(salesmen)), items: items(int(1, 2)), status: i === 5 ? "draft" : "confirmed", types: [] }));
  const quotations = [18, 14, 9, 5, 3, 1].map((ago, i) => orderDoc("QT", i + 1, ago, "quotation", "quotationNumber", { ...party(pick(customers)), ...staff(pick(salesmen)), items: items(int(1, 3)), status: i === 5 ? "draft" : "confirmed", types: [], paymentMethods: [], paymentBreakdown: [], paidAmount: 0 }));
  const purchaseOrders = [16, 8, 3].map((ago, i) => orderDoc("PO", i + 1, ago, "order", "orderNumber", {
    vendorId: vendors[i].id, vendorCode: vendors[i].vendorCode, items: products.filter((p) => p.supplierId === vendors[i].id).slice(0, 3).map((p) => line(p, int(2, 4), true)),
    isTaxInclusive: false, status: "confirmed", paidAmount: 0, paymentMethods: [], paymentBreakdown: [], types: [],
  }));

  const expenseCategories = EXPENSE_CATS.map((n, i) => ({ ...base(`exc-${i + 1}`, old), categoryName: n, description: n, hasBudgetLimit: false, monthlyLimit: "0", budgetPeriod: "monthly", alertThreshold: 80, updatedBy: null }));
  const expenses: Row[] = [];
  const expense = (cat: number, amount: number, ago: number, who: string) => {
    const iso = at(ago); const n = expenses.length + 1;
    const method = pick(["cash", "upi"]);
    expenses.push({ ...base(`exp-${n}`, iso), expenseNumber: `EXP${String(n).padStart(4, "0")}`, amount, categoryId: `exc-${cat}`, paymentMethod: method, paymentMethods: [method], paymentBreakdown: [split(method, amount)], paidAmount: amount, expenseDate: iso.slice(0, 10), expenseTime: iso, recipientName: who, recipientPhone: null, remarks: null, isRecurring: false });
  };
  for (let m = 5; m >= 0; m--) {
    expense(1, 25000, m * 30 + 3, "Building Owner"); expense(2, int(4200, 6800), m * 30 + 5, "KSEB"); expense(3, 42000, m * 30 + 2, "Staff");
    expense(4, int(1500, 4500), m * 30 + 4, "Delivery Van"); expense(5, int(400, 900), m * 30 + 1, "Tea Shop");
  }
  expense(6, 1800, 0, "Carpenter");

  return {
    version: DB_VERSION, seededOn: localDate(now),
    categories, brands, vendors, customers, employees, roles, users, products, sales, purchases, paymentsIn, paymentsOut,
    salesOrders, quotations, purchaseOrders, salesReturns: [], purchaseReturns: [], creditNotes: [], expenseCategories, expenses,
    accounts: ACCOUNTS.map(([code, name, type, subType]) => ({
      // The id equals the code because some screens match on one and some on the other
      ...base(code, old), id: code, code, name, type, subType, isSystem: true, openingBalance: 0,
      openingBalanceType: ["ASSET", "EXPENSE"].includes(type) ? "DEBIT" : "CREDIT", parentId: null, description: null, updatedBy: null,
    })),
    mapping: { ...DEFAULT_MAPPING }, journals: [], sheetEntries: [],
    bankAccounts: [{ id: "bank-1", accountName: "Main Account", bankName: "Demo Bank", accountNumber: "000000000000", accountHolderName: "Koduvali Furniture", accountType: "current", ifscCode: "DEMO0000001", branchName: "Koduvally", openingBalance: 300000, currentBalance: 300000, isActive: true, storeId: "demo-store" },
      { id: "bank-2", accountName: "Second Account", bankName: "Sample Bank", accountNumber: "111111111111", accountHolderName: "Koduvali Furniture", accountType: "current", ifscCode: "DEMO0000002", branchName: "Kozhikode", openingBalance: 200000, currentBalance: 200000, isActive: true, storeId: "demo-store" }],
    openingBalances: [["cash", 300000], ["bank-1", 300000], ["bank-2", 200000]].map(([accountId, amount]) => ({ id: `opb-${accountId}`, accountId, date: localDate(new Date(old)), amount, createdAt: old })),
    transfers: [],
    settings: defaultSettings(now),
    numbers: {
      invoice: numberSetting("num-1", "INV", sales.length + 1), order: numberSetting("num-2", "SO", 7),
      quotation: numberSetting("num-3", "QT", 7), vendorNote: numberSetting("num-4", "VCN", 1),
    },
    barcodeSettings: null, barcodePrint: {}, nextId: 1000,
  };
}

const DATE_KEYS = ["createdAt", "updatedAt", "invoiceDate", "invoiceTime", "purchaseDate", "orderDate", "orderTime", "quotationDate", "quotationTime", "paymentDate", "paymentTime", "expenseDate", "expenseTime"];

/** Move the untouched sample records forward so "today" always has activity. */
export function rollForward(db: DemoDb, now = new Date()): boolean {
  const today = localDate(now);
  const days = Math.round((new Date(`${today}T00:00`).getTime() - new Date(`${db.seededOn}T00:00`).getTime()) / DAY);
  if (!days) return false;
  for (const list of Object.values(db)) {
    if (!Array.isArray(list)) continue;
    for (const row of list) {
      if (!row?._s) continue;
      for (const k of DATE_KEYS) {
        if (typeof row[k] !== "string") continue;
        const moved = new Date(new Date(row[k]).getTime() + days * DAY).toISOString();
        row[k] = row[k].length === 10 ? moved.slice(0, 10) : moved;
      }
    }
  }
  db.seededOn = today;
  return true;
}
