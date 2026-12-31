import { authenticatedFetch } from '@/lib/auth';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, '') || "";
const ENDPOINT = `${API_BASE_URL}/inventory/barcodes/print-settings`;

/**
 * The fields our UI stores for barcode print settings.
 * Sent/received as the `settings` JSON field.
 */
export interface BarcodePrintSettings {
    labelWidth?: number;       // sticker width in mm
    labelHeight?: number;      // sticker height in mm
    stickersPerRow?: number;   // stickers per row
    pageWidth?: number;        // roll/page width in mm
    fontSize?: number;         // base font size in px
    fontSizeMin?: number;      // min font size in px (dynamic mode)
    fontSizeMode?: 'dynamic' | 'fixed';
    barcodeNumberSize?: number; // printed barcode number in px; 0 = automatic
    marginTop?: number;        // top margin in mm
    marginBottom?: number;     // bottom margin in mm
    marginLeft?: number;       // left margin in mm
    marginRight?: number;      // right margin in mm
    horizontalGap?: number;    // horizontal gap between stickers in mm
    verticalGap?: number;      // vertical gap between sticker rows in mm
    orientation?: 'single' | 'double';
    leftMarginTop?: number;
    leftMarginBottom?: number;
    leftMarginLeft?: number;
    leftMarginRight?: number;
    rightMarginTop?: number;
    rightMarginBottom?: number;
    rightMarginLeft?: number;
    rightMarginRight?: number;
}

export interface BarcodePrintSettingsResponse {
    [key: string]: unknown;
}

/** GET /inventory/barcodes/print-settings — returns {} if never set */
export async function getPrintSettings(): Promise<BarcodePrintSettings> {
    const response = await authenticatedFetch(ENDPOINT, { method: 'GET' });
    if (!response.ok) {
        throw new Error(`Failed to fetch print settings: ${response.statusText}`);
    }
    const text = await response.text();
    if (!text || text.trim() === '{}' || text.trim() === '') return {};
    try {
        return JSON.parse(text) as BarcodePrintSettings;
    } catch {
        return {};
    }
}

/** POST /inventory/barcodes/print-settings — full replace (first save) */
export async function createPrintSettings(
    settings: BarcodePrintSettings
): Promise<BarcodePrintSettings> {
    const response = await authenticatedFetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ settings }),
    });
    if (!response.ok) {
        throw new Error(`Failed to save print settings: ${response.statusText}`);
    }
    const text = await response.text();
    try {
        return text ? JSON.parse(text) : {};
    } catch {
        return {};
    }
}

/** PATCH /inventory/barcodes/print-settings — partial update (subsequent saves) */
export async function updatePrintSettings(
    settings: Partial<BarcodePrintSettings>
): Promise<BarcodePrintSettings> {
    const response = await authenticatedFetch(ENDPOINT, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ settings }),
    });
    if (!response.ok) {
        throw new Error(`Failed to update print settings: ${response.statusText}`);
    }
    const text = await response.text();
    try {
        return text ? JSON.parse(text) : {};
    } catch {
        return {};
    }
}
