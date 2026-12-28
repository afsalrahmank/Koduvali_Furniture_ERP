import { authenticatedFetch } from '@/lib/auth';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, '') || '';

export interface VendorCreditNoteNumberSettings {
    id: string;
    storeId: string;
    prefix: string;
    suffix: string;
    totalLength: number;
    startNumber: string;
    currentNumber: string;
    padWith: string;
    isActive: boolean;
}

export interface VendorCreditNoteNumberSettingsRequest {
    startNumber: number;
    prefix: string;
    suffix: string;
    totalLength: number;
    padWith: string;
}

/**
 * GET /purchase/credit-note-number-settings
 * Returns null if 404 (no active settings yet)
 */
export async function getVendorCreditNoteNumberSettings(): Promise<VendorCreditNoteNumberSettings | null> {
    const response = await authenticatedFetch(`${API_BASE_URL}/purchase/credit-note-number-settings`, {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
    });

    if (response.status === 404) return null;

    if (!response.ok) {
        throw new Error(`Failed to fetch vendor credit note number settings: ${response.statusText}`);
    }

    return response.json();
}

/**
 * POST /purchase/credit-note-number-settings
 * Create initial settings (use when GET returns null / 404)
 */
export async function createVendorCreditNoteNumberSettings(
    payload: VendorCreditNoteNumberSettingsRequest
): Promise<VendorCreditNoteNumberSettings> {
    const response = await authenticatedFetch(`${API_BASE_URL}/purchase/credit-note-number-settings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
    });

    if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error(err?.message || `Failed to create vendor credit note number settings: ${response.statusText}`);
    }

    return response.json();
}

/**
 * PUT /purchase/credit-note-number-settings
 * Update existing active settings
 */
export async function updateVendorCreditNoteNumberSettings(
    payload: VendorCreditNoteNumberSettingsRequest
): Promise<VendorCreditNoteNumberSettings> {
    const response = await authenticatedFetch(`${API_BASE_URL}/purchase/credit-note-number-settings`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
    });

    if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error(err?.message || `Failed to update vendor credit note number settings: ${response.statusText}`);
    }

    return response.json();
}
