import { authenticatedFetch } from '@/lib/auth';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, '') || '';

export interface VendorCreditParams {
  dateFilter?: string;
  startDate?: string;
  endDate?: string;
  vendorId?: string;
  status?: string;
  direction?: string;
  sourceType?: string;
  search?: string;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: string;
}

export interface VendorCreditSummary {
  totalPurchase: number;
  totalVendors: number;
  paidAmount: number;
  unpaidAmount: number;
  numberOfUnpaidVendors: number;
  numberOfPaidVendors: number;
}

export interface VendorCreditRow {
  vendorId: string;
  vendorName: string;
  vendorCode: string;
  phoneNumber: string;
  totalPurchaseAmount: number;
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

export interface VendorCreditResponse {
  dashboard: VendorCreditSummary;
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
  vendors: VendorCreditRow[];
}

export interface VendorCreditDetailsResponse {
  vendor: {
    vendorId: string;
    vendorName: string;
    vendorCode: string;
    phoneNumber: string;
  };
  creditDetails: {
    id: string;
    purchaseInvoiceId: string;
    purchaseBillNumber: string;
    purchaseDate: string;
    purchaseEnteredDate: string;
    purchaseEnteredTime: string;
    totalAmount: number;
    amountPaid: number;
    dueAmount: number;
    isDebit: boolean;
    isCredit: boolean;
    debitAmount: number;
    creditAmount: number;
  }[];
}

export interface VendorPaymentRequest {
  amount: number;
  paymentMethod?: string;
  paymentDate: string;
  paymentTime: string;
  vendorId: string;
  purchaseInvoiceId: string;
  paymentMethods?: string[];
  paymentBreakdown?: {
    method: string;
    amount: number;
    transactionId?: string;
    upiId?: string;
    checkNumber?: string;
  }[];
  vendorName?: string;
  vendorCode?: string;
  vendorPhone?: string;
  receiverName?: string;
  receiverPhone?: string;
  givenBy?: string;
  givenByPhone?: string;
  remarks?: string;
  transactionId?: string;
  checkNumber?: string;
  upiId?: string;
}

export interface BulkVendorPaymentRequest {
  vendorId: string;
  amount: number;
  paymentMethod?: string;
  paymentDate: string;
  paymentTime: string;
  paymentMethods?: string[];
  paymentBreakdown?: {
    method: string;
    amount: number;
    transactionId?: string;
    upiId?: string;
    checkNumber?: string;
  }[];
  transactionId?: string;
  checkNumber?: string;
  upiId?: string;
  remarks?: string;
  receiverName?: string;
  receiverPhone?: string;
  givenBy?: string;
  givenByPhone?: string;
}

/**
 * Fetches vendor credit summary report
 */
export async function getVendorCreditReport(params: VendorCreditParams): Promise<VendorCreditResponse> {
  try {
    const queryParams = new URLSearchParams();
    // Default parameters

    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        queryParams.set(key, value.toString());
      }
    });

    const url = `${API_BASE_URL}/purchase/vendor-credits?${queryParams.toString()}`;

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
      throw new Error(errorData.message || `Failed to fetch vendor credit report: ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    console.error('Error fetching vendor credit report:', error);
    throw error;
  }
}

/**
 * Fetches bill-wise credit details for a specific vendor
 */
export async function getVendorCreditDetails(
  vendorId: string,
  direction: string = 'you_owe_vendor',
  status: string = 'open'
): Promise<VendorCreditDetailsResponse> {
  try {
    const queryParams = new URLSearchParams({ direction, status });
    const url = `${API_BASE_URL}/purchase/vendor-credits/vendor/${vendorId}?${queryParams.toString()}`;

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
      throw new Error(errorData.message || `Failed to fetch vendor credit details: ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    console.error('Error fetching vendor credit details:', error);
    throw error;
  }
}
/**
 * Creates a vendor payment record
 */
export async function createVendorPayment(data: VendorPaymentRequest): Promise<unknown> {
  try {
    const url = `${API_BASE_URL}/payments/payment-out`;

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
      throw new Error(errorData.message || `Failed to create vendor payment: ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    console.error('Error creating vendor payment:', error);
    throw error;
  }
}

/**
 * Creates a bulk vendor payment record (FIFO allocation)
 */
export async function createBulkVendorPayment(data: BulkVendorPaymentRequest): Promise<unknown> {
  try {
    const url = `${API_BASE_URL}/payments/payment-out/bulk`;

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
      throw new Error(errorData.message || `Failed to create bulk vendor payment: ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    console.error('Error creating bulk vendor payment:', error);
    throw error;
  }
}
