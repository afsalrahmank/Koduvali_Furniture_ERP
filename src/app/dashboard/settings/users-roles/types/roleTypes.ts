export type RoleType = "cashier" | "sales_counter" | "purchase_counter" | "sales_purchase_counter" | "stock_reviewer" | "accountant" | "manager" | "custom";

export type Permission = {
  id: string;
  label: string;
};

export type PermissionCategory = {
  id: string;
  name: string;
  icon: string;
  permissions: Permission[];
};

export type RoleFormData = {
  name: string;
  type: RoleType | null;
  description: string;
  canCreateSubRoles: boolean;
  permissionIds: string[];
};

export type RoleFormErrors = {
  [K in keyof RoleFormData]?: string;
};

// Available permission categories based on Figma design
export const permissionCategories: PermissionCategory[] = [
  {
    id: "sale",
    name: "Sale",
    icon: "/SaleIcon.svg",
    permissions: [
      { id: "sale:view", label: "View" },
      { id: "sale:create", label: "Create" },
      { id: "sale:update", label: "Update" },
      { id: "sale:delete", label: "Delete" },
      { id: "sale:extra", label: "Extra" },
    ],
  },
  {
    id: "purchase",
    name: "Purchase",
    icon: "/PurchaseIcon.svg",
    permissions: [
      { id: "purchase:view", label: "View" },
      { id: "purchase:create", label: "Create" },
      { id: "purchase:update", label: "Update" },
      { id: "purchase:delete", label: "Delete" },
      { id: "purchase:extra", label: "Extra" },
    ],
  },
  {
    id: "report",
    name: "Report",
    icon: "/ReportsIcon.svg",
    permissions: [
      { id: "report:view", label: "View" },
      { id: "report:create", label: "Create" },
      { id: "report:update", label: "Update" },
      { id: "report:delete", label: "Delete" },
      { id: "report:extra", label: "Extra" },
    ],
  },
  {
    id: "credit",
    name: "Credit",
    icon: "/CreditIcon.svg",
    permissions: [
      { id: "credit:view", label: "View" },
      { id: "credit:create", label: "Create" },
      { id: "credit:update", label: "Update" },
      { id: "credit:delete", label: "Delete" },
      { id: "credit:extra", label: "Extra" },
    ],
  },
  {
    id: "stock",
    name: "Stock Review",
    icon: "/StockIcon.svg",
    permissions: [
      { id: "stock:view", label: "View" },
      { id: "stock:create", label: "Create" },
      { id: "stock:update", label: "Update" },
      { id: "stock:delete", label: "Delete" },
      { id: "stock:extra", label: "Extra" },
    ],
  },
  {
    id: "tax",
    name: "Tax",
    icon: "/TaxIcon.svg",
    permissions: [
      { id: "tax:view", label: "View" },
      { id: "tax:create", label: "Create" },
      { id: "tax:update", label: "Update" },
      { id: "tax:delete", label: "Delete" },
      { id: "tax:extra", label: "Extra" },
    ],
  },
  {
    id: "expenses",
    name: "Total Expenses",
    icon: "/TotalExpenseIcon.svg",
    permissions: [
      { id: "expenses:view", label: "View" },
      { id: "expenses:create", label: "Create" },
      { id: "expenses:update", label: "Update" },
      { id: "expenses:delete", label: "Delete" },
      { id: "expenses:extra", label: "Extra" },
    ],
  },
];

// Role type options for dropdown
export const roleTypeOptions = [
  { value: "cashier", label: "Cashier" },
  { value: "sales_counter", label: "Sales Counter" },
  { value: "purchase_counter", label: "Purchase Counter" },
  { value: "sales_purchase_counter", label: "Sales and Purchase Counter" },
  { value: "stock_reviewer", label: "Stock Reviewer" },
  { value: "accountant", label: "Accountant" },
  { value: "manager", label: "Manager" },
  { value: "custom", label: "Custom" },
];
