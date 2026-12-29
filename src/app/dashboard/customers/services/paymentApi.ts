import { authenticatedFetch } from "@/lib/auth";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, "") || "";

export interface PaymentBreakdown {
  method: "upi" | "card" | "cash" | "check";
  amount: number;
  bankAccountId?: string;
  transactionId?: string;
  checkNumber?: string;
  upiId?: string;
  paymentDate?: string;
}

export interface CreatePaymentInRequest {
  amount: number;
  paymentMethod: "upi" | "card" | "cash" | "check";
  paymentMethods?: ("upi" | "card" | "cash" | "check")[];
  paymentBreakdown?: PaymentBreakdown[];
  paymentDate: string; // YYYY-MM-DD
  paymentTime: string; // ISO 8601 timestamp
  customerId?: string;
  vendorId?: string;
  salesInvoiceId?: string;
  customerName?: string;
  customerPhone?: string;
  receiverName: string;
  receiverPhone: string;
  givenBy?: string;
  givenByPhone?: string;
  remarks?: string;
  /** Kept aside instead of clearing old bills */
  isAdvance?: boolean;
  transactionId?: string;
  checkNumber?: string;
  upiId?: string;
}

export interface CreatePaymentInResponse {
  id: string;
  amount: number;
  paymentMethod: string;
  paymentDate: string;
  paymentTime: string;
  customerId: string;
  salesInvoiceId?: string;
  [key: string]: unknown;
}

export interface CreatePaymentOutRequest {
  amount: number;
  paymentMethod: "upi" | "card" | "cash" | "check";
  paymentMethods?: ("upi" | "card" | "cash" | "check")[];
  paymentBreakdown?: PaymentBreakdown[];
  paymentDate: string; // YYYY-MM-DD
  paymentTime: string; // ISO 8601 timestamp
  vendorId?: string;
  customerId?: string;
  purchaseInvoiceId?: string;
  vendorName?: string;
  customerName?: string;
  customerPhone?: string;
  vendorCode?: string;
  vendorPhone?: string;
  partyName?: string;
  partyPhone?: string;
  receiverName?: string;
  receiverPhone?: string;
  givenBy?: string;
  givenByPhone?: string;
  remarks?: string;
  /** Kept aside instead of clearing old bills */
  isAdvance?: boolean;
  transactionId?: string;
  checkNumber?: string;
  upiId?: string;
}

export interface CreatePaymentOutResponse {
  id: string;
  paymentNumber: string;
  amount: number;
  paymentMethod: string;
  paymentDate: string;
  paymentTime: string;
  vendorId: string;
  purchaseInvoiceId?: string;
  [key: string]: unknown;
}

/**
 * Creates a new payment-in record
 * @param paymentData - The payment data to create
 * @returns Promise with created payment response
 */
export async function createPaymentIn(
  paymentData: CreatePaymentInRequest
): Promise<CreatePaymentInResponse> {
  try {
    const isVendorPaymentIn = Boolean(paymentData.vendorId);
    const url = isVendorPaymentIn
      ? `${API_BASE_URL}/payments/payment-in/vendor/on-account`
      : `${API_BASE_URL}/payments/payment-in/bulk`;
    const requestBody = isVendorPaymentIn
      ? (() => {
          // eslint-disable-next-line @typescript-eslint/no-unused-vars
          const { customerId, customerName, customerPhone, salesInvoiceId, ...rest } = paymentData;
          return rest;
        })()
      : (() => {
          // eslint-disable-next-line @typescript-eslint/no-unused-vars
          const { vendorId, customerName, customerPhone, ...rest } = paymentData;
          return rest;
        })();

    console.log("Creating payment-in request:", {
      url,
      amount: paymentData.amount,
      paymentMethod: paymentData.paymentMethod,
      salesInvoiceId: paymentData.salesInvoiceId,
    });

    const response = await authenticatedFetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(requestBody),
    });

    console.log(
      "Payment-in response status:",
      response.status,
      response.statusText
    );

    if (!response.ok) {
      if (response.status === 401) {
        throw new Error("Unauthorized. Please login again.");
      }
      if (response.status === 400) {
        const error = await response.json().catch(() => ({}));
        const message = Array.isArray(error.message)
          ? error.message.join(", ")
          : error.message || "Invalid payment data";
        throw new Error(message);
      }
      if (response.status === 404) {
        throw new Error("Customer or invoice not found.");
      }
      if (response.status === 500) {
        const error = await response.json().catch(() => ({}));
        const message = error.message || "Internal server error. Please try again later.";
        throw new Error(`Server error: ${message}`);
      }

      let errorMessage = `Failed to create payment: ${response.statusText}`;
      try {
        const error = await response.json();
        console.error("Payment-in error response:", error);
        if (error.message) {
          errorMessage = Array.isArray(error.message)
            ? error.message.join(", ")
            : error.message;
        } else if (error.error) {
          errorMessage = Array.isArray(error.error)
            ? error.error.join(", ")
            : error.error;
        }
      } catch {
        const text = await response.text().catch(() => "");
        if (text) {
          errorMessage = `Failed to create payment: ${text}`;
        }
      }

      throw new Error(errorMessage);
    }

    const data: CreatePaymentInResponse = await response.json();
    return data;
  } catch (error) {
    console.error("Error creating payment-in:", error);
    throw error;
  }
}

export interface GetPaymentInsParams {
  startDate?: string;
  endDate?: string;
  paymentMethod?: string;
  customerId?: string;
  vendorId?: string;
  search?: string;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface PaymentInRecord {
  id: string;
  paymentNumber: string;
  amount: number;
  paymentMethod: string;
  paymentMethods: string[];
  paymentBreakdown: Array<{
    method: string;
    amount: number;
    bankAccountId?: string;
    transactionId?: string;
    upiId?: string;
    checkNumber?: string;
    paymentDate?: string;
  }>;
  paymentDate: string;
  paymentTime: string;
  customerId?: string;
  customer?: {
    customerName?: string;
    contactNumber?: string;
    customerCode?: string;
    address?: string;
    phoneNumber?: string;
  };
  customerName?: string;
  customerPhone?: string;
  vendorId?: string;
  vendor?: {
    vendorName?: string;
    contactNumber?: string;
    vendorCode?: string;
    address?: string;
    phoneNumber?: string;
  };
  vendorName?: string;
  vendorPhone?: string;
  resolvedPartyName?: string;
  resolvedPartyNumber?: string;
  salesInvoiceId?: string;
  salesInvoice?: {
    id: string;
    invoiceNumber: string;
    totalAmount: number;
    balanceAmount: number;
    status: string;
    paymentStatus: string;
    invoiceDate: string;
  };
  purchaseInvoiceId?: string;
  purchaseInvoice?: {
    id: string;
    invoiceNumber: string;
    totalAmount: number;
    balanceAmount: number;
    status: string;
    paymentStatus: string;
    invoiceDate: string;
  };
  allocations?: Array<{
    id: string;
    paymentInId: string;
    salesInvoiceId?: string;
    purchaseInvoiceId?: string;
    allocatedAmount: number;
  }>;
  receiverName?: string;
  receiverPhone?: string;
  givenBy?: string;
  givenByPhone?: string;
  remarks?: string;
  /** Kept aside instead of clearing old bills */
  isAdvance?: boolean;
  transactionId?: string;
  checkNumber?: string;
  upiId?: string;
  partyName?: string;
  partyPhone?: string;
  partyCode?: string;
  resolvedPartyCode?: string;
  partyType?: 'customer' | 'vendor';
  discount?: number | string | null;
  adjustment?: number | string | null;
  grandTotal?: number | string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface GetPaymentInsResponse {
  data: PaymentInRecord[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
}

/**
 * Fetches payment-in records with optional filters
 */
export async function getPaymentIns(params?: GetPaymentInsParams): Promise<GetPaymentInsResponse> {
  try {
    const queryParams = new URLSearchParams();

    if (params) {
      if (params.startDate) queryParams.append('startDate', params.startDate);
      if (params.endDate) queryParams.append('endDate', params.endDate);
      if (params.paymentMethod && params.paymentMethod !== 'all') queryParams.append('paymentMethod', params.paymentMethod);
      if (params.customerId) queryParams.append('customerId', params.customerId);
      if (params.vendorId) queryParams.append('vendorId', params.vendorId);
      if (params.search) queryParams.append('search', params.search);
      if (params.page) queryParams.append('page', params.page.toString());
      if (params.limit) queryParams.append('limit', params.limit.toString());
      if (params.sortBy) queryParams.append('sortBy', params.sortBy);
      if (params.sortOrder) queryParams.append('sortOrder', params.sortOrder);
    }

    const queryString = queryParams.toString();
    const url = `${API_BASE_URL}/payments/payment-in${queryString ? `?${queryString}` : ''}`;

    const response = await authenticatedFetch(url, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch payment-in records: ${response.statusText}`);
    }

    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Error fetching payment-in records:', error);
    throw error;
  }
}

/**
 * Fetches a single payment-in record by ID
 */
export async function getPaymentInById(id: string): Promise<PaymentInRecord> {
  try {
    const url = `${API_BASE_URL}/payments/payment-in/${id}`;

    const response = await authenticatedFetch(url, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
      },
    });

    if (!response.ok) {
      if (response.status === 404) {
        throw new Error('Payment record not found');
      }
      throw new Error(`Failed to fetch payment record: ${response.statusText}`);
    }

    const data = await response.json();
    return data;
  } catch (error) {
    console.error(`Error fetching payment-in record ${id}:`, error);
    throw error;
  }
}

/**
 * Fetches all payment-in records (for export)
 */
export async function getAllPaymentIns(params?: Omit<GetPaymentInsParams, 'page' | 'limit'>): Promise<PaymentInRecord[]> {
  try {
    const queryParams = new URLSearchParams();

    if (params) {
      if (params.startDate) queryParams.append('startDate', params.startDate);
      if (params.endDate) queryParams.append('endDate', params.endDate);
      if (params.paymentMethod && params.paymentMethod !== 'all') queryParams.append('paymentMethod', params.paymentMethod);
      if (params.customerId) queryParams.append('customerId', params.customerId);
      if (params.vendorId) queryParams.append('vendorId', params.vendorId);
      if (params.search) queryParams.append('search', params.search);
      if (params.sortBy) queryParams.append('sortBy', params.sortBy);
      if (params.sortOrder) queryParams.append('sortOrder', params.sortOrder);
    }

    // Set a high limit for export to get all records
    queryParams.append('page', '1');
    queryParams.append('limit', '10000');

    const queryString = queryParams.toString();
    const url = `${API_BASE_URL}/payments/payment-in${queryString ? `?${queryString}` : ''}`;

    const response = await authenticatedFetch(url, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch all payment-in records: ${response.statusText}`);
    }

    const result = await response.json();
    return result.data;
  } catch (error) {
    console.error('Error fetching all payment-in records:', error);
    throw error;
  }
}

/**
 * Fetches payment-out records with optional filters
 */
export async function getPaymentOuts(params?: GetPaymentInsParams): Promise<GetPaymentInsResponse> {
  try {
    const queryParams = new URLSearchParams();

    if (params) {
      if (params.startDate) queryParams.append('startDate', params.startDate);
      if (params.endDate) queryParams.append('endDate', params.endDate);
      if (params.paymentMethod && params.paymentMethod !== 'all') queryParams.append('paymentMethod', params.paymentMethod);
      if (params.customerId) queryParams.append('customerId', params.customerId);
      if (params.vendorId) queryParams.append('vendorId', params.vendorId);
      if (params.search) queryParams.append('search', params.search);
      if (params.page) queryParams.append('page', params.page.toString());
      if (params.limit) queryParams.append('limit', params.limit.toString());
      if (params.sortBy) queryParams.append('sortBy', params.sortBy);
      if (params.sortOrder) queryParams.append('sortOrder', params.sortOrder);
      // @ts-expect-error - dateFilter might be present in response from older versions
      if (params.dateFilter) queryParams.append('dateFilter', params.dateFilter);
    }

    const queryString = queryParams.toString();
    const url = `${API_BASE_URL}/payments/payment-out${queryString ? `?${queryString}` : ''}`;

    const response = await authenticatedFetch(url, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch payment-out records: ${response.statusText}`);
    }

    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Error fetching payment-out records:', error);
    throw error;
  }
}

/**
 * Fetches a single payment-out record by ID
 */
export async function getPaymentOutById(id: string): Promise<PaymentInRecord> {
  try {
    const url = `${API_BASE_URL}/payments/payment-out/${id}`;

    const response = await authenticatedFetch(url, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
      },
    });

    if (!response.ok) {
      if (response.status === 404) {
        throw new Error('Payment record not found');
      }
      throw new Error(`Failed to fetch payment record: ${response.statusText}`);
    }

    const data = await response.json();
    return data;
  } catch (error) {
    console.error(`Error fetching payment-out record ${id}:`, error);
    throw error;
  }
}

/**
 * Fetches all payment-out records (for export)
 */
export async function getAllPaymentOuts(params?: Omit<GetPaymentInsParams, 'page' | 'limit'>): Promise<PaymentInRecord[]> {
  try {
    const queryParams = new URLSearchParams();

    if (params) {
      if (params.startDate) queryParams.append('startDate', params.startDate);
      if (params.endDate) queryParams.append('endDate', params.endDate);
      if (params.paymentMethod && params.paymentMethod !== 'all') queryParams.append('paymentMethod', params.paymentMethod);
      if (params.customerId) queryParams.append('customerId', params.customerId);
      if (params.vendorId) queryParams.append('vendorId', params.vendorId);
      if (params.search) queryParams.append('search', params.search);
      if (params.sortBy) queryParams.append('sortBy', params.sortBy);
      if (params.sortOrder) queryParams.append('sortOrder', params.sortOrder);
    }

    // Set a high limit for export to get all records
    queryParams.append('page', '1');
    queryParams.append('limit', '10000');

    const queryString = queryParams.toString();
    const url = `${API_BASE_URL}/payments/payment-out${queryString ? `?${queryString}` : ''}`;

    const response = await authenticatedFetch(url, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch all payment-out records: ${response.statusText}`);
    }

    const result = await response.json();
    return result.data;
  } catch (error) {
    console.error('Error fetching all payment-out records:', error);
    throw error;
  }
}

/**
 * Creates a new payment-out record
 * @param paymentData - The payment data to create
 * @returns Promise with created payment response
 */
export async function createPaymentOut(
  paymentData: CreatePaymentOutRequest
): Promise<CreatePaymentOutResponse> {
  try {
    const isCustomerPaymentOut = Boolean(paymentData.customerId);
    const url = isCustomerPaymentOut
      ? `${API_BASE_URL}/payments/payment-out/customer`
      : `${API_BASE_URL}/payments/payment-out/bulk`;

    const requestBody = isCustomerPaymentOut
      ? (() => {
          // eslint-disable-next-line @typescript-eslint/no-unused-vars
          const { vendorId, vendorName, vendorCode, vendorPhone, partyName, partyPhone, purchaseInvoiceId, ...rest } = paymentData;
          return rest;
        })()
      : (() => {
          // eslint-disable-next-line @typescript-eslint/no-unused-vars
          const { customerId, customerName, customerPhone, vendorName, vendorPhone, partyName, partyPhone, ...rest } = paymentData;
          return rest;
        })();

    const response = await authenticatedFetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(requestBody),
    });

    if (!response.ok) {
      if (response.status === 401) {
        throw new Error("Unauthorized. Please login again.");
      }
      if (response.status === 400) {
        const error = await response.json().catch(() => ({}));
        const message = Array.isArray(error.message)
          ? error.message.join(", ")
          : error.message || "Invalid payment data";
        throw new Error(message);
      }
      if (response.status === 404) {
        throw new Error("Vendor or purchase invoice not found.");
      }
      if (response.status === 500) {
        const error = await response.json().catch(() => ({}));
        const message = error.message || "Internal server error. Please try again later.";
        throw new Error(`Server error: ${message}`);
      }

      let errorMessage = `Failed to create payment: ${response.statusText}`;
      try {
        const error = await response.json();
        if (error.message) {
          errorMessage = Array.isArray(error.message)
            ? error.message.join(", ")
            : error.message;
        }
      } catch {
        // Fallback to response status text
      }

      throw new Error(errorMessage);
    }

    const data: CreatePaymentOutResponse = await response.json();
    return data;
  } catch (error) {
    console.error("Error creating payment-out:", error);
    throw error;
  }
}

/**
 * Updates an existing payment-in record
 * @param id - The payment-in ID to update
 * @param paymentData - The payment data to update
 * @returns Promise with updated payment response
 */
export async function updatePaymentIn(
  id: string,
  paymentData: CreatePaymentInRequest
): Promise<CreatePaymentInResponse> {
  try {
    const url = `${API_BASE_URL}/payments/payment-in/${id}`;

    console.log("Updating payment-in request:", {
      url,
      amount: paymentData.amount,
      paymentMethod: paymentData.paymentMethod,
    });

    const response = await authenticatedFetch(url, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(paymentData),
    });

    console.log(
      "Payment-in update response status:",
      response.status,
      response.statusText
    );

    if (!response.ok) {
      if (response.status === 401) {
        throw new Error("Unauthorized. Please login again.");
      }
      if (response.status === 400) {
        const error = await response.json().catch(() => ({}));
        const message = Array.isArray(error.message)
          ? error.message.join(", ")
          : error.message || "Invalid payment data";
        throw new Error(message);
      }
      if (response.status === 404) {
        throw new Error("Payment record not found.");
      }
      if (response.status === 500) {
        const error = await response.json().catch(() => ({}));
        const message = error.message || "Internal server error. Please try again later.";
        throw new Error(`Server error: ${message}`);
      }

      let errorMessage = `Failed to update payment: ${response.statusText}`;
      try {
        const error = await response.json();
        console.error("Payment-in update error response:", error);
        if (error.message) {
          errorMessage = Array.isArray(error.message)
            ? error.message.join(", ")
            : error.message;
        } else if (error.error) {
          errorMessage = Array.isArray(error.error)
            ? error.error.join(", ")
            : error.error;
        }
      } catch {
        const text = await response.text().catch(() => "");
        if (text) {
          errorMessage = `Failed to update payment: ${text}`;
        }
      }

      throw new Error(errorMessage);
    }

    const data: CreatePaymentInResponse = await response.json();
    return data;
  } catch (error) {
    console.error("Error updating payment-in:", error);
    throw error;
  }
}

/**
 * Updates an existing payment-out record
 * @param id - The payment-out ID to update
 * @param paymentData - The payment data to update
 * @returns Promise with updated payment response
 */
export async function updatePaymentOut(
  id: string,
  paymentData: CreatePaymentOutRequest
): Promise<CreatePaymentOutResponse> {
  try {
    const url = `${API_BASE_URL}/payments/payment-out/${id}`;

    console.log("Updating payment-out request:", {
      url,
      amount: paymentData.amount,
      paymentMethod: paymentData.paymentMethod,
    });

    const response = await authenticatedFetch(url, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(paymentData),
    });

    console.log(
      "Payment-out update response status:",
      response.status,
      response.statusText
    );

    if (!response.ok) {
      if (response.status === 401) {
        throw new Error("Unauthorized. Please login again.");
      }
      if (response.status === 400) {
        const error = await response.json().catch(() => ({}));
        const message = Array.isArray(error.message)
          ? error.message.join(", ")
          : error.message || "Invalid payment data";
        throw new Error(message);
      }
      if (response.status === 404) {
        throw new Error("Payment record not found.");
      }
      if (response.status === 500) {
        const error = await response.json().catch(() => ({}));
        const message = error.message || "Internal server error. Please try again later.";
        throw new Error(`Server error: ${message}`);
      }

      let errorMessage = `Failed to update payment: ${response.statusText}`;
      try {
        const error = await response.json();
        console.error("Payment-out update error response:", error);
        if (error.message) {
          errorMessage = Array.isArray(error.message)
            ? error.message.join(", ")
            : error.message;
        } else if (error.error) {
          errorMessage = Array.isArray(error.error)
            ? error.error.join(", ")
            : error.error;
        }
      } catch {
        const text = await response.text().catch(() => "");
        if (text) {
          errorMessage = `Failed to update payment: ${text}`;
        }
      }

      throw new Error(errorMessage);
    }

    const data: CreatePaymentOutResponse = await response.json();
    return data;
  } catch (error) {
    console.error("Error updating payment-out:", error);
    throw error;
  }
}
