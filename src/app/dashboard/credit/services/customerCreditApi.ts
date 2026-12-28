import { authenticatedFetch } from '@/lib/auth';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, '') || '';

export interface CustomerCreditParams {
  dateFilter?: string;
  startDate?: string;
  endDate?: string;
  customerId?: string;
  status?: string;
  direction?: string;
  sourceType?: string;
  search?: string;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: string;
}

export interface CustomerCreditSummary {
  totalSales: number;
  totalCustomers: number;
  paidAmount: number;
  unpaidAmount: number;
  numberOfUnpaidCustomers: number;
  numberOfPaidCustomers: number;
}

export interface CustomerCreditRow {
  customerId: string;
  customerName: string;
  customerCode: string;
  phoneNumber: string;
  totalSaleAmount: number;
  totalPaidAmount: number;
  totalPendingAmount: number;
  totalCredits: number;
  availableCredits: number;
  totalDebts: number;
  availableDebts: number;
  netPosition: number;
  isDebit: boolean;
  isCredit: boolean;
  debitAmount: number;
  creditAmount: number;
  hasCredit: boolean;
}

export interface CustomerCreditResponse {
  dashboard: CustomerCreditSummary;
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
  customers: CustomerCreditRow[];
}

export interface CustomerCreditDetailsResponse {
  customer: {
    customerId: string;
    customerName: string;
    customerCode: string;
    phoneNumber: string;
  };
  creditDetails: {
    salesInvoiceId: string;
    salesBillNumber: string;
    salesDate: string;
    salesEnteredDate: string;
    salesEnteredTime: string;
    totalAmount: number;
    amountPaid: number;
    dueAmount: number;
    isDebit: boolean;
    isCredit: boolean;
    debitAmount: number;
    creditAmount: number;
  }[];
}

export interface CustomerPaymentRequest {
  amount: number;
  paymentMethod?: string; // Optional for split payments
  paymentMethods?: string[];
  paymentBreakdown?: {
    method: string;
    amount: number;
    transactionId?: string;
    upiId?: string;
    checkNumber?: string;
  }[];
  paymentDate: string;
  paymentTime: string;
  customerId: string;
  salesInvoiceId: string;
  customerName: string;
  customerPhone: string;
  receiverName?: string;
  receiverPhone?: string;
  givenBy?: string;
  givenByPhone?: string;
  remarks?: string;
  transactionId?: string;
  checkNumber?: string;
  upiId?: string;
}

/**
 * Fetches customer credit summary report
 */
export async function getCustomerCreditReport(params: CustomerCreditParams): Promise<CustomerCreditResponse> {
  try {
    const queryParams = new URLSearchParams();
    // Default parameters

    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        queryParams.set(key, value.toString());
      }
    });

    const url = `${API_BASE_URL}/sales/customer-credits?${queryParams.toString()}`;

    const response = await authenticatedFetch(url, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      if (response.status === 401) {
        throw new Error('Unauthorized. Please login again.');
      }
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || `Failed to fetch customer credit report: ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    console.error('Error fetching customer credit report:', error);
    throw error;
  }
}

/**
 * Fetches bill-wise credit details for a specific customer
 */
export async function getCustomerCreditDetails(
  customerId: string,
  direction: string = 'customer_owes_you',
  status: string = 'open'
): Promise<CustomerCreditDetailsResponse> {
  try {
    const queryParams = new URLSearchParams({ direction, status });
    const url = `${API_BASE_URL}/sales/customer-credits/customer/${customerId}?${queryParams.toString()}`;

    const response = await authenticatedFetch(url, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      if (response.status === 401) {
        throw new Error('Unauthorized. Please login again.');
      }
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || `Failed to fetch customer credit details: ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    console.error('Error fetching customer credit details:', error);
    throw error;
  }
}

export interface BulkCustomerPaymentRequest {
  customerId: string;
  amount: number;
  paymentMethod?: string;
  paymentMethods?: string[];
  paymentBreakdown?: {
    method: string;
    amount: number;
    transactionId?: string;
    upiId?: string;
    checkNumber?: string;
  }[];
  paymentDate: string;
  paymentTime: string;
  remarks?: string;
  transactionId?: string;
  checkNumber?: string;
  upiId?: string;
  receiverName?: string;
  receiverPhone?: string;
  givenBy?: string;
  givenByPhone?: string;
}

/**
 * Creates a customer payment record (Payment In)
 */
export async function createCustomerPayment(data: CustomerPaymentRequest): Promise<unknown> {
  try {
    const url = `${API_BASE_URL}/payments/payment-in`;

    const response = await authenticatedFetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      if (response.status === 401) {
        throw new Error('Unauthorized. Please login again.');
      }
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || `Failed to create customer payment: ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    console.error('Error creating customer payment:', error);
    throw error;
  }
}

/**
 * Creates a bulk customer payment (FIFO allocation)
 */
export async function createBulkCustomerPayment(data: BulkCustomerPaymentRequest): Promise<unknown> {
  try {
    const url = `${API_BASE_URL}/payments/payment-in/bulk`;

    const response = await authenticatedFetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      if (response.status === 401) {
        throw new Error('Unauthorized. Please login again.');
      }
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || `Failed to create bulk customer payment: ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    console.error('Error creating bulk customer payment:', error);
    throw error;
  }
}
