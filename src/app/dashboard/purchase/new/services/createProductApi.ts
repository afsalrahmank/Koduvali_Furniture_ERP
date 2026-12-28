import { authenticatedFetch } from '@/lib/auth';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, '') || '';

export interface CreateProductRequest {
  productCode: string;
  itemName: string;
  mrp: number | null;
  salePrice: number;
  purchasePrice: number;
  status: string;
  isService: boolean;
  isTaxable: boolean;
  isReturnable: boolean;
  isExchangeable: boolean;
  qty: number;
  minQty: number;
  supplierId?: string;
  categoryId?: string;
  unitId?: string;
}

export interface CreateProductResponse {
  id: string;
  productCode: string;
  itemName: string;
  barcode: string;
  mrp: number;
  salePrice: number;
  purchasePrice: number;
  qty: number;
  minQty: number;
  status: string;
  isService: boolean;
  category: {
    categoryCode: string;
    categoryName: string;
  };
  unit: {
    unitCode: string;
    unitName: string;
    unitSymbol: string;
  };
  supplier?: {
    id: string;
    vendorName: string;
  };
  storeId: string;
  createdAt: string;
}

/**
 * Creates a new product or service
 * @param productData - The product data to create
 * @returns Promise with created product response
 */
export async function createProduct(productData: CreateProductRequest): Promise<CreateProductResponse> {
  try {
    const url = `${API_BASE_URL}/inventory/products`;

    const requestBody = JSON.stringify(productData);

    // Log the exact request body for debugging
    console.log('=== CREATE PRODUCT REQUEST ===');
    console.log('URL:', url);
    console.log('Method: POST');
    console.log('Request Body:', requestBody);
    console.log('Parsed Request Body:', JSON.parse(requestBody));
    console.log('============================');

    const response = await authenticatedFetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: requestBody,
    });

    if (!response.ok) {
      if (response.status === 401) {
        throw new Error('Unauthorized. Please login again.');
      }
      if (response.status === 409) {
        throw new Error('Product code or barcode already exists.');
      }
      if (response.status === 400) {
        const error = await response.json().catch(() => ({}));
        const message = Array.isArray(error.message)
          ? error.message.join(', ')
          : error.message || 'Invalid product data';
        throw new Error(message);
      }
      if (response.status === 500) {
        const error = await response.json().catch(() => ({}));
        const message = error.message || 'Internal server error. Please try again later.';
        throw new Error(`Server error: ${message}`);
      }
      const error = await response.json().catch(() => ({}));
      const message = error.message || response.statusText || 'Unknown error';
      throw new Error(`Failed to create product: ${message}`);
    }

    const data: CreateProductResponse = await response.json();
    return data;
  } catch (error) {
    console.error('Error creating product:', error);
    throw error;
  }
}
