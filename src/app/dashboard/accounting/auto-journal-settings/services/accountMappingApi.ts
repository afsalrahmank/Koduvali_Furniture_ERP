import { authenticatedFetch } from '@/lib/auth';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, '') || '';

export interface AccountMapping {
  cashAccount: string | null;
  bankAccount: string | null;
  accountsReceivable: string | null;
  vendorCreditReceivable: string | null;
  accountsPayable: string | null;
  customerCreditLiability: string | null;
  inputCgst: string | null;
  inputSgst: string | null;
  inputIgst: string | null;
  outputCgst: string | null;
  outputSgst: string | null;
  outputIgst: string | null;
  salesAccount: string | null;
  salesReturnAccount: string | null;
  salesDiscountAccount: string | null;
  cogsAccount: string | null;
  purchaseReturnAccount: string | null;
  generalExpensesAccount: string | null;
}

export async function getAccountMapping(): Promise<AccountMapping> {
  try {
    const url = `${API_BASE_URL}/accounting/account-mapping`;
    const response = await authenticatedFetch(url, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
    });

    if (!response.ok) {
      if (response.status === 401) throw new Error('Unauthorized. Please login again.');
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || `Failed to fetch account mapping: ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    console.error('Error fetching account mapping:', error);
    throw error;
  }
}

export async function updateAccountMapping(payload: Partial<AccountMapping>): Promise<AccountMapping> {
  try {
    const url = `${API_BASE_URL}/accounting/account-mapping`;
    const allowedKeys: (keyof AccountMapping)[] = [
      'cashAccount', 'bankAccount', 'accountsReceivable', 'vendorCreditReceivable',
      'accountsPayable', 'customerCreditLiability', 'inputCgst', 'inputSgst',
      'inputIgst', 'outputCgst', 'outputSgst', 'outputIgst', 'salesAccount',
      'salesReturnAccount', 'salesDiscountAccount', 'cogsAccount',
      'purchaseReturnAccount', 'generalExpensesAccount'
    ];

    const cleanPayload: Partial<AccountMapping> = {};
    for (const key of allowedKeys) {
      if (key in payload) {
        cleanPayload[key] = payload[key] ?? null;
      }
    }

    const response = await authenticatedFetch(url, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(cleanPayload),
    });

    if (!response.ok) {
      if (response.status === 401) throw new Error('Unauthorized. Please login again.');
      const errorData = await response.json().catch(() => ({}));
      const rawMessage = errorData.message;
      const message = Array.isArray(rawMessage) ? rawMessage.join(', ') : rawMessage;
      throw new Error(message || `Failed to update account mapping: ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    console.error('Error updating account mapping:', error);
    throw error;
  }
}

export async function resetAccountMapping(): Promise<AccountMapping> {
  try {
    const url = `${API_BASE_URL}/accounting/account-mapping/reset`;
    const response = await authenticatedFetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    });

    if (!response.ok) {
      if (response.status === 401) throw new Error('Unauthorized. Please login again.');
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || `Failed to reset account mapping: ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    console.error('Error resetting account mapping:', error);
    throw error;
  }
}
