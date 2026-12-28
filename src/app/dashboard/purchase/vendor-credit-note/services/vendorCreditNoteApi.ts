import { authenticatedFetch } from '@/lib/auth';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, '') || '';

export interface VendorCreditNoteItemRequest {
    productId?: string;
    itemName: string;
    barcode?: string;
    hsnCode?: string;
    unit?: string;
    quantity: number;
    rate: number;
    discountAmount?: number;
    discountPercent?: number;
    taxPercent: number;
    taxAmount: number;
    totalAmount: number;
    reason?: string;
    sequenceNumber: number;
}

export interface VendorCreditApplication {
    id: string;
    creditNoteId: string;
    type: string;
    purchaseInvoiceId: string | null;
    purchaseInvoiceNumber: string | null;
    appliedAmount: string | number;
    paymentMethod: string | null;
    paymentMethods: string[] | null;
    appliedDate: string;
    transactionId: string | null;
    checkNumber: string | null;
    notes: string | null;
    isActive: boolean;
    storeId: string;
    createdBy: string;
    createdAt: string;
    updatedAt: string;
}

export interface PaymentBreakdownItem {
    method: string;
    amount: number;
    transactionId?: string;
    checkNumber?: string;
    checkDate?: string;
    [key: string]: unknown;
}

export interface CreateVendorCreditNoteRequest {
    vendorId: string;
    sourceType: 'manual' | 'purchase_return';
    totalAmount: number;
    creditNoteDate: string;
    creditNoteTime: string;
    immediateAction?: {
        type: string;
        paymentMethods: string[];
        appliedAmount: number;
        appliedDate: string;
        transactionId?: string;
        checkNumber?: string;
        notes?: string;
    };
    // Redundant or optional fields made optional/available for compatibility
    vendorCreditNoteNumber?: string;
    purchaseInvoiceId?: string;
    purchaseInvoiceNumber?: string;
    sourceId?: string;
    reason?: string;
    isTaxInclusive?: boolean;
    gstPercent?: number;
    cgstAmount?: number;
    sgstAmount?: number;
    igstAmount?: number;
    saveAsDraft?: boolean;
    items?: VendorCreditNoteItemRequest[];
}

export interface VendorCreditNoteResponse {
    id: string;
    creditNoteNumber: string;
    vendorCreditNoteNumber: string;
    storeId: string;
    vendorId: string;
    vendor: unknown;
    vendorCode: string;
    vendorName: string;
    vendorPhone: string;
    purchaseInvoiceId: string;
    purchaseInvoiceNumber: string;
    status: string;
    sourceType: string;
    sourceId: string;
    reason: string;
    creditNoteDate: string;
    creditNoteTime: string;
    isTaxInclusive: boolean;
    gstPercent: number;
    cgstAmount: number;
    sgstAmount: number;
    igstAmount: number;
    totalAmount: number;
    appliedAmount: number;
    availableAmount: number;
    isActive: boolean;
    createdBy: string;
    updatedBy: string;
    items?: unknown[];
    applications?: VendorCreditApplication[];
}

export interface VendorCreditNoteListItem {
    id: string;
    creditNoteNumber: string;
    vendorCreditNoteNumber: string;
    vendorId: string;
    vendorName: string;
    vendorPhone: string;
    purchaseInvoiceId: string;
    purchaseInvoiceNumber: string;
    status: string;
    creditNoteDate: string;
    totalAmount: number;
    appliedAmount: number;
    availableAmount: number;
    createdAt: string;
    applications?: VendorCreditApplication[];
}

export interface FetchVendorCreditNotesResponse {
    data: VendorCreditNoteListItem[];
    total?: number;
}

export const fetchVendorCreditNotes = async (params?: {
    startDate?: string;
    endDate?: string;
    status?: string;
}): Promise<FetchVendorCreditNotesResponse> => {
    const queryParams = new URLSearchParams();
    if (params?.startDate) queryParams.append('startDate', params.startDate);
    if (params?.endDate) queryParams.append('endDate', params.endDate);
    if (params?.status) queryParams.append('status', params.status);

    const url = `${API_BASE_URL}/purchase/credit-notes${queryParams.toString() ? `?${queryParams}` : ''}`;
    const response = await authenticatedFetch(url, { method: 'GET' });

    if (!response.ok) {
        throw new Error(`Failed to fetch vendor credit notes: ${response.statusText}`);
    }

    const text = await response.text();
    return text ? JSON.parse(text) : { data: [] };
};

export interface VendorCreditDetailItem {
    id: string;
    itemName: string;
    barcode?: string;
    hsnCode?: string;
    unit?: string;
    quantity: string | number;
    rate: string | number;
    discountAmount?: string | number;
    discountPercent?: string | number;
    taxPercent?: string | number;
    taxAmount?: string | number;
    totalAmount: string | number;
    reason?: string;
}

export interface VendorCreditDetailResponse {
    id: string;
    creditNoteNumber?: string;
    vendorCreditNoteNumber?: string;
    storeId: string;
    vendorId: string;
    vendor: unknown;
    vendorName?: string;
    vendorPhone?: string;
    vendorCode?: string;
    purchaseInvoiceId?: string;
    purchaseInvoiceNumber?: string;
    status: string;
    sourceType?: string;
    reason?: string;
    creditNoteDate?: string;
    isTaxInclusive?: boolean;
    gstPercent?: string | number;
    cgstAmount?: string | number;
    sgstAmount?: string | number;
    igstAmount?: string | number;
    totalAmount: string | number;
    appliedAmount: string | number;
    availableAmount: string | number;
    createdAt: string;
    updatedAt: string;
    items?: VendorCreditDetailItem[];
    applications?: VendorCreditApplication[];
}

export const fetchVendorCreditById = async (id: string): Promise<VendorCreditDetailResponse> => {
    const url = `${API_BASE_URL}/purchase/credit-notes/${id}`;
    const response = await authenticatedFetch(url, { method: 'GET' });

    if (!response.ok) {
        throw new Error(`Failed to fetch vendor credit note: ${response.statusText}`);
    }

    const text = await response.text();
    if (!text) throw new Error('Empty response from server');
    const result = JSON.parse(text);
    return result;
};

export const createVendorCreditNote = async (data: CreateVendorCreditNoteRequest): Promise<VendorCreditNoteResponse> => {
    const url = `${API_BASE_URL}/purchase/credit-notes`;
    const response = await authenticatedFetch(url, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
    });

    if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        const errorMessage = errorData.message || errorData.error || errorData.detail ||
            (errorData.errors ? JSON.stringify(errorData.errors) : null) ||
            `Failed to create vendor credit note: ${response.statusText}`;
        throw new Error(errorMessage);
    }

    return await response.json();
};
