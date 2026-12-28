import { authenticatedFetch } from '@/lib/auth';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, '') || "";

export interface ProductApiResponse {
  id: string;
  productCode: string;
  itemName: string;
  barcode: string | null;
  mrp: string;
  salePrice: string;
  purchasePrice: string;
  minQty: string;
  gstRate: string;
  status: string;
  isService: boolean;
  category: {
    id: string;
    categoryCode: string;
    categoryName: string;
  } | null;
  brand: {
    id: string;
    brandCode: string;
    brandName: string;
  } | null;
  unit: {
    id: string;
    unitCode: string;
    unitName: string;
    unitSymbol: string;
  };
  supplier: {
    id: string;
    vendorCode: string;
    vendorName: string;
  } | null;
  stocks: Array<{
    quantity: string;
    availableQuantity: string;
    averageCost: string;
    lastPurchasePrice: string;
  }>;
  createdAt: string;
}

export interface FetchProductsResponse {
  products: ProductApiResponse[];
  total: number;
}

/**
 * Fetches products from the API with optional search and category ID filters
 * @param search - Search query for product name, code, or barcode
 * @param categoryId - Category ID (from categories API)
 * @returns Promise with products array and total count
 */
export async function fetchProducts(
  search?: string,
  categoryId?: string
): Promise<FetchProductsResponse> {
  try {
    const params = new URLSearchParams();
    
    if (search && search.trim()) {
      params.append('search', search.trim());
    }
    
    if (categoryId && categoryId.trim()) {
      params.append('category', categoryId);
    }

    const url = `${API_BASE_URL}/inventory/products?${params.toString()}`;
    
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
      throw new Error(`Failed to fetch products: ${response.statusText}`);
    }

    const data: FetchProductsResponse = await response.json();
    return data;
  } catch (error) {
    console.error('Error fetching products:', error);
    throw error;
  }
}

