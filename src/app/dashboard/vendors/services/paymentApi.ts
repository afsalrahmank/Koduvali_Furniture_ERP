import { authenticatedFetch } from '@/lib/auth';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, '') || "";

export interface PaymentOutRequest {
  amount: number;
  paymentMethod: 'upi' | 'card' | 'cash' | 'check' | 'bnpl';
  paymentMethods?: string[];
  paymentBreakdown?: Array<{
    method: string;
    amount: number;
    transactionId?: string;
    checkNumber?: string;
    upiId?: string;
    paymentDate?: string;
  }>;
  paymentDate: string;
  paymentTime: string;
  vendorId: string;
  purchaseInvoiceId?: string;
  vendorName?: string;
  vendorCode?: string;
  vendorPhone?: string;
  partyName?: string;
  partyPhone?: string;
  receiverName?: string;
  receiverPhone?: string;
  givenBy?: string;
  givenByPhone?: string;
  remarks?: string;
  transactionId?: string;
  checkNumber?: string;
  upiId?: string;
}

export interface PaymentOutResponse {
  id: string;
  paymentNumber: string;
  amount: number;
  paymentMethod: string;
  paymentDate: string;
  vendorId: string;
  purchaseInvoiceId?: string;
  isActive: boolean;
  createdAt: string;
  [key: string]: unknown;
}

export async function createPaymentOut(paymentData: PaymentOutRequest): Promise<PaymentOutResponse> {
  const url = `${API_BASE_URL}/payments/payment-out`;

  const response = await authenticatedFetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'accept': 'application/json',
    },
    body: JSON.stringify(paymentData),
  });

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error('Unauthorized. Please sign in again.');
    }
    const data = (await response.json().catch(() => ({}))) as {
      message?: string;
    };
    throw new Error(data?.message || 'Failed to create payment');
  }

  const data = await response.json();
  return data as PaymentOutResponse;
}
