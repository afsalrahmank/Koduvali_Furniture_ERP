import { authenticatedFetch } from '@/lib/auth';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, '') || '';

export interface PrintSettingsRequest {
  printCompanyName: string;
  printCompanyLogo: string;
  printCompanyAddress: string;
  printCompanyEmail: string;
  printCompanyPhone: string;
  printCompanyGstNumber: string;
  printPaperSize: 'A4' | 'A5' | 'Letter' | string;
  printOrientation: 'portrait' | 'landscape';
  printCompanyNameTextSize: 'very_small' | 'small' | 'medium' | 'large' | 'very_large';
  printInvoiceTextSize: 'very_small' | 'small' | 'medium' | 'large' | 'very_large';
  printRepeatHeader: boolean;
  printRegularPrinterDefault: boolean;
  bankDetails?: {
    name?: string;
    accHolderName?: string;
    accNo?: string;
    ifscCode?: string;
  };
}

export interface PrintSettingsResponse {
  success: boolean;
  message?: string;
  data?: PrintSettingsRequest;
  [key: string]: unknown;
}

/**
 * Maps UI text size to API format
 */
export function mapTextSizeToApi(size: string): 'very_small' | 'small' | 'medium' | 'large' | 'very_large' {
  const sizeMap: Record<string, 'very_small' | 'small' | 'medium' | 'large' | 'very_large'> = {
    'verySmall': 'very_small',
    'small': 'small',
    'medium': 'medium',
    'large': 'large',
    'veryLarge': 'very_large',
    'xlarge': 'very_large', // Map xlarge to very_large
  };
  return sizeMap[size] || 'medium';
}

/**
 * Converts File to base64 string
 */
export function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      const result = reader.result as string;
      // Remove data:image/...;base64, prefix if present
      const base64 = result.includes(',') ? result.split(',')[1] : result;
      resolve(base64);
    };
    reader.onerror = (error) => reject(error);
  });
}

/**
 * Saves print settings
 * @param settings - The print settings data to save
 * @returns Promise with saved settings response
 */
export async function savePrintSettings(
  settings: PrintSettingsRequest
): Promise<PrintSettingsResponse> {
  try {
    const url = `${API_BASE_URL}/settings/print`;

    const response = await authenticatedFetch(url, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(settings),
    });

    if (!response.ok) {
      if (response.status === 401) {
        throw new Error('Unauthorized. Please login again.');
      }
      if (response.status === 400) {
        const error = await response.json();
        throw new Error(Array.isArray(error.message) ? error.message.join(', ') : error.message);
      }
      throw new Error(`Failed to save print settings: ${response.statusText}`);
    }

    const text = await response.text();
    const data: PrintSettingsResponse = text ? JSON.parse(text) : { success: true };

    return data;
  } catch (error) {
    console.error('Error saving print settings:', error);
    throw error;
  }
}

/**
 * Fetches current print settings from the store settings endpoint
 * @returns Promise with current print settings
 */
export async function getPrintSettings(): Promise<PrintSettingsResponse> {
  try {
    const url = `${API_BASE_URL}/settings`;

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
      if (response.status === 404) {
        return {
          success: true,
          data: getDefaultPrintSettings(),
        };
      }
      throw new Error(`Failed to fetch print settings: ${response.statusText}`);
    }

    const text = await response.text();
    const rawData = text ? JSON.parse(text) : {};
    
    // Map StoreSettings print fields into PrintSettingsRequest format
    const printData: PrintSettingsRequest = {
      printCompanyName: rawData.printCompanyName ?? '',
      printCompanyLogo: rawData.printCompanyLogo ?? '',
      printCompanyAddress: rawData.printCompanyAddress ?? '',
      printCompanyEmail: rawData.printCompanyEmail ?? '',
      printCompanyPhone: rawData.printCompanyPhone ?? '',
      printCompanyGstNumber: rawData.printCompanyGstNumber ?? '',
      printPaperSize: rawData.printPaperSize ?? 'A4',
      printOrientation: rawData.printOrientation ?? 'portrait',
      printCompanyNameTextSize: rawData.printCompanyNameTextSize ?? 'medium',
      printInvoiceTextSize: rawData.printInvoiceTextSize ?? 'medium',
      printRepeatHeader: rawData.printRepeatHeader ?? true,
      printRegularPrinterDefault: rawData.printRegularPrinterDefault ?? false,
      bankDetails: rawData.bankDetails ?? {
        name: '',
        accHolderName: '',
        accNo: '',
        ifscCode: '',
        branch: '',
      },
    };

    return {
      success: true,
      data: printData,
    };
  } catch (error) {
    console.error('Error fetching print settings:', error);
    throw error;
  }
}

/**
 * Returns default print settings
 */
export function getDefaultPrintSettings(): PrintSettingsRequest {
  return {
    printCompanyName: '',
    printCompanyLogo: '',
    printCompanyAddress: '',
    printCompanyEmail: '',
    printCompanyPhone: '',
    printCompanyGstNumber: '',
    printPaperSize: 'A4',
    printOrientation: 'portrait',
    printCompanyNameTextSize: 'medium',
    printInvoiceTextSize: 'medium',
    printRepeatHeader: true,
    printRegularPrinterDefault: false,
    bankDetails: {
      name: '',
      accHolderName: '',
      accNo: '',
      ifscCode: '',
    },
  };
}

