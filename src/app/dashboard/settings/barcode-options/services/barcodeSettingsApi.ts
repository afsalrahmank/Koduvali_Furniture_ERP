import { authenticatedFetch } from '@/lib/auth';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, '') || "";

export interface BarcodeTitle {
  ifTitle1?: boolean;
  title1?: string;
  size1?: number;
  ifTitle2?: boolean;
  title2?: string;
  size2?: number;
  ifTitle3?: boolean;
  title3?: string;
  size3?: number;
  ifTitle4?: boolean;
  title4?: string;
  size4?: number;
  ifTitle5?: boolean;
  title5?: string;
  size5?: number;
  ifTitle6?: boolean;
  title6?: string;
  size6?: number;
  ifTitle7?: boolean;
  title7?: string;
  size7?: number;
  ifBillCostCode?: boolean;
}

export interface BarcodeSettingsUpdateRequest {
  totalLength: number;
  startNumber?: number; // Optional for PUT request
  prefix: string;
  suffix: string;
  padWith: string;
  charset: string;
  uniquenessGlobal: boolean;
  allowManual: boolean;
  autoChecksum: boolean;
  barcodeTitles?: BarcodeTitle[];
  ifBillCodeCost?: boolean;
  billCodeProperties?: Record<string, string>;
  applicableTo?: "prate" | "cost" | "srate";
}

export interface BarcodeSettingsRequest {
  totalLength: number;
  startNumber: number;
  prefix: string;
  suffix: string;
  padWith: string;
  charset: string;
  uniquenessGlobal: boolean;
  allowManual: boolean;
  autoChecksum: boolean;
  barcodeTitles?: BarcodeTitle[];
  ifBillCodeCost?: boolean;
  billCodeProperties?: Record<string, string>;
  applicableTo?: "prate" | "cost" | "srate";
}

export interface BarcodeSettingsResponse {
  success?: boolean;
  message?: string;
  data?: BarcodeSettingsRequest | BarcodeSettingsUpdateRequest;
  [key: string]: unknown;
}

/**
 * Creates barcode settings (POST request)
 * @param settings - The barcode settings data to save
 * @returns Promise with saved settings response
 */
export async function createBarcodeSettings(
  settings: BarcodeSettingsRequest
): Promise<BarcodeSettingsResponse> {
  const url = `${API_BASE_URL}/inventory/barcodes/settings`;

  try {
    const response = await authenticatedFetch(url, {
      method: 'POST',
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
        // Try to get error message from response
        let errorMessage = 'Invalid barcode settings data';
        try {
          const errorText = await response.text();
          if (errorText) {
            try {
              const errorJson = JSON.parse(errorText);
              errorMessage = errorJson.message || errorJson.error || errorMessage;
            } catch {
              // If not JSON, use the text as error message
              if (errorText.trim()) {
                errorMessage = errorText;
              }
            }
          }
        } catch {
          // If we can't read the response, use default message
        }
        throw new Error(errorMessage);
      }
      if (response.status === 404) {
        throw new Error(
          `Endpoint not found (404): ${url}.\n` +
          `Please verify the endpoint exists on the backend.`
        );
      }
      if (response.status >= 500) {
        throw new Error('Server error. Please try again later.');
      }

      // Try to get error message from response
      let errorMessage = `Failed to save barcode settings: ${response.statusText}`;
      try {
        const errorText = await response.text();
        if (errorText) {
          try {
            const errorJson = JSON.parse(errorText);
            errorMessage = errorJson.message || errorJson.error || errorMessage;
          } catch {
            // If not JSON, use the text as error message
            if (errorText.trim()) {
              errorMessage = errorText;
            }
          }
        }
      } catch {
        // If we can't read the response, use default message
      }
      throw new Error(errorMessage);
    }

    const data: BarcodeSettingsResponse = await response.json();
    return data;
  } catch (error) {
    throw error;
  }
}

/**
 * Updates barcode settings (PUT request)
 * @param settings - The barcode settings data to update
 * @returns Promise with updated settings response
 */
export async function updateBarcodeSettings(
  settings: BarcodeSettingsUpdateRequest
): Promise<BarcodeSettingsResponse> {
  const url = `${API_BASE_URL}/inventory/barcodes/settings/active`;

  try {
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
        let errorMessage = 'Invalid barcode settings data';
        try {
          const errorText = await response.text();
          if (errorText) {
            try {
              const errorJson = JSON.parse(errorText);
              errorMessage = errorJson.message || errorJson.error || errorMessage;
            } catch {
              if (errorText.trim()) {
                errorMessage = errorText;
              }
            }
          }
        } catch {
          // If we can't read the response, use default message
        }
        throw new Error(errorMessage);
      }
      if (response.status === 404) {
        throw new Error(
          `Endpoint not found (404): ${url}.\n` +
          `Please verify the endpoint exists on the backend.`
        );
      }
      if (response.status >= 500) {
        throw new Error('Server error. Please try again later.');
      }

      let errorMessage = `Failed to update barcode settings: ${response.statusText}`;
      try {
        const errorText = await response.text();
        if (errorText) {
          try {
            const errorJson = JSON.parse(errorText);
            errorMessage = errorJson.message || errorJson.error || errorMessage;
          } catch {
            if (errorText.trim()) {
              errorMessage = errorText;
            }
          }
        }
      } catch {
        // If we can't read the response, use default message
      }
      throw new Error(errorMessage);
    }

    const data: BarcodeSettingsResponse = await response.json();
    return data;
  } catch (error) {
    throw error;
  }
}

/**
 * Fetches current active barcode settings
 * @returns Promise with current barcode settings
 */
export async function getBarcodeSettings(): Promise<BarcodeSettingsResponse> {
  try {
    const url = `${API_BASE_URL}/inventory/barcodes/settings/active`;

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
        // Return default settings if not found
        return {
          success: true,
          data: getDefaultBarcodeSettings(),
          fromDefault: true,
        };
      }
      throw new Error(`Failed to fetch barcode settings: ${response.statusText}`);
    }

    // Check if response has content before parsing JSON
    const contentType = response.headers.get('content-type');
    const text = await response.text();

    // If response is empty or not JSON, return default settings
    if (!text || !contentType?.includes('application/json')) {
      return {
        success: true,
        data: getDefaultBarcodeSettings(),
        fromDefault: true,
      };
    }

    try {
      const parsedData = JSON.parse(text);

      // The API returns the settings object directly (not wrapped in {data: ...})
      // So we need to check if it's already wrapped or if it's the raw settings object
      let data: BarcodeSettingsResponse;

      // Check if parsedData has settings properties directly (like prefix, totalLength, etc.)
      if (parsedData.prefix !== undefined || parsedData.totalLength !== undefined) {
        // It's the raw settings object, wrap it
        data = { data: parsedData, fromDefault: false };
      } else if (parsedData.data) {
        // It's already wrapped
        data = { ...parsedData, fromDefault: false };
      } else {
        // Unknown structure, try to use as-is
        data = { data: parsedData, fromDefault: false };
      }

      return data;
    } catch {
      // Return default settings if JSON parsing fails
      return {
        success: true,
        data: getDefaultBarcodeSettings(),
        fromDefault: true,
      };
    }
  } catch (error) {
    throw error;
  }
}

/**
 * Returns default barcode settings
 */
export function getDefaultBarcodeSettings(): BarcodeSettingsRequest {
  return {
    totalLength: 13,
    startNumber: 1,
    prefix: '',
    suffix: '',
    padWith: '0',
    charset: 'digits',
    uniquenessGlobal: true,
    allowManual: true,
    autoChecksum: false,
  };
}


