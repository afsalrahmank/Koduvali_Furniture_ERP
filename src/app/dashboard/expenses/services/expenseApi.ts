import { authenticatedFetch } from '@/lib/auth';

export interface ExpenseCategory {
  id: string;
  categoryName: string;
  description: string;
  isActive: boolean;
  hasBudgetLimit: boolean;
  monthlyLimit: string;
  budgetPeriod: string;
  alertThreshold: number;
  storeId: string;
  createdBy: string;
  updatedBy: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ExpenseCategoryCreatePayload {
  categoryName: string;
  description?: string;
  isActive?: boolean;
  hasBudgetLimit?: boolean;
  monthlyLimit?: number;
  budgetPeriod?: string;
  alertThreshold?: number;
}

export interface PaymentBreakdownItem {
  method: string;
  amount: number;
  transactionId?: string;
  bankAccountId?: string;
}

export interface ExpenseCreatePayload {
  amount: number;
  categoryId: string;
  paymentMethod?: string;
  paymentMethods?: string[];
  paymentBreakdown?: PaymentBreakdownItem[];
  paidAmount?: number;
  expenseDate: string;
  expenseTime?: string;
  recipientName?: string;
  recipientPhone?: string;
  recipientAddress?: string;
  transactionId?: string;
  checkNumber?: string;
  upiId?: string;
  bankAccountNumber?: string;
  bankName?: string;
  ifscCode?: string;
  givenBy?: string;
  givenByPhone?: string;
  counterCode?: string;
  referenceNumber?: string;
  remarks?: string;
  attachments?: string[];
  isRecurring?: boolean;
  recurringFrequency?: string;
  nextDueDate?: string;
}

export interface ExpenseFilters {
  dateFilter?: string;
  startDate?: string;
  endDate?: string;
  categoryId?: string;
  categoryName?: string;
  paymentMethod?: string;
  paymentStatus?: string;
  counterCode?: string;
  search?: string;
  isRecurring?: boolean;
}

export interface Expense {
  id: string;
  expenseNumber: string;
  amount: string;
  categoryId: string;
  categoryName: string;
  paymentMethod: string;
  paymentStatus: 'paid' | 'unpaid' | 'partial';
  paymentMethods: string[];
  paymentBreakdown: PaymentBreakdownItem[];
  isFullyPaid: boolean;
  paidAmount: string;
  balanceAmount: string;
  expenseDate: string;
  expenseTime: string;
  recipientName: string | null;
  recipientPhone: string | null;
  recipientAddress: string | null;
  givenBy: string | null;
  remarks: string | null;
  transactionId: string | null;
  checkNumber: string | null;
  isRecurring: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, '') || "";

/**
 * Fetch all expense categories for the current store
 */
export async function fetchExpenseCategories(): Promise<ExpenseCategory[]> {
  const url = `${API_BASE_URL}/expenses/categories`;

  const response = await authenticatedFetch(url, {
    method: 'GET',
    headers: {
      accept: 'application/json',
    },
  });

  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data?.message || 'Failed to fetch expense categories');
  }

  const text = await response.text();
  return text ? JSON.parse(text) : [];
}

/**
 * Fetch all expenses for the current store with optional filters
 */
export async function fetchExpenses(filters: ExpenseFilters = {}): Promise<Expense[]> {
  const queryParams = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      queryParams.append(key, String(value));
    }
  });

  const queryString = queryParams.toString();
  const url = `${API_BASE_URL}/expenses${queryString ? `?${queryString}` : ''}`;

  const response = await authenticatedFetch(url, {
    method: 'GET',
    headers: {
      accept: 'application/json',
    },
  });

  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data?.message || 'Failed to fetch expenses');
  }

  const text = await response.text();
  return text ? JSON.parse(text) : [];
}

/**
 * Create a new expense
 */
export async function createExpense(payload: ExpenseCreatePayload): Promise<Expense> {
  const url = `${API_BASE_URL}/expenses`;

  const response = await authenticatedFetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      accept: 'application/json',
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data?.message || 'Failed to create expense');
  }

  return await response.json();
}

/**
 * Create a new expense category
 */
export async function createExpenseCategory(payload: ExpenseCategoryCreatePayload): Promise<ExpenseCategory> {
  const url = `${API_BASE_URL}/expenses/categories`;

  const response = await authenticatedFetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      accept: 'application/json',
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data?.message || 'Failed to create expense category');
  }

  // Handle empty bodies
  const text = await response.text();
  return text ? JSON.parse(text) : {} as ExpenseCategory;
}

/**
 * Update an existing expense category
 */
export async function updateExpenseCategory(id: string, payload: ExpenseCategoryCreatePayload): Promise<ExpenseCategory> {
  const url = `${API_BASE_URL}/expenses/categories/${id}`;

  const response = await authenticatedFetch(url, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      accept: 'application/json',
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data?.message || 'Failed to update expense category');
  }

  // Handle empty bodies
  const text = await response.text();
  return text ? JSON.parse(text) : {} as ExpenseCategory;
}

/**
 * Delete an expense category (soft delete)
 */
export async function deleteExpenseCategory(id: string): Promise<{ message: string }> {
  const url = `${API_BASE_URL}/expenses/categories/${id}`;

  const response = await authenticatedFetch(url, {
    method: 'DELETE',
    headers: {
      accept: 'application/json',
    },
  });

  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data?.message || 'Failed to delete expense category');
  }

  // Handle empty bodies (e.g. 204 No Content)
  if (response.status === 204) {
    return { message: 'Category deleted successfully' };
  }

  const text = await response.text();
  return text ? JSON.parse(text) : { message: 'Category deleted successfully' };
}

/**
 * Update an existing expense
 */
export async function updateExpense(id: string, payload: ExpenseCreatePayload): Promise<Expense> {
  const url = `${API_BASE_URL}/expenses/${id}`;

  const response = await authenticatedFetch(url, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      accept: 'application/json',
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data?.message || 'Failed to update expense');
  }

  const text = await response.text();
  return text ? JSON.parse(text) : {} as Expense;
}

/**
 * Delete an expense (soft delete)
 */
export async function deleteExpense(id: string): Promise<{ message: string }> {
  const url = `${API_BASE_URL}/expenses/${id}`;

  const response = await authenticatedFetch(url, {
    method: 'DELETE',
    headers: {
      accept: 'application/json',
    },
  });

  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data?.message || 'Failed to delete expense');
  }

  const text = await response.text();
  return text ? JSON.parse(text) : { message: 'Expense deleted successfully' };
}
