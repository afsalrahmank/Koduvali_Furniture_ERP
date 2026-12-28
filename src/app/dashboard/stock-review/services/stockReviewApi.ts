import { authenticatedFetch } from '@/lib/auth';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, '') || "";

export interface StockReviewParams {
  search?: string;
  category?: string;
  subCategory?: string;
  brand?: string;
  supplierId?: string;
  types?: string[];
  lowStockOnly?: boolean;
  outOfStockOnly?: boolean;
  inStockOnly?: boolean;
  status?: string;
  requiresBatch?: boolean;
  expiringWithinDays?: number;
  noMovementSince?: string;
  lastPurchaseAfter?: string;
  lastPurchaseBefore?: string;
  lastSaleAfter?: string;
  lastSaleBefore?: string;
  minStockValue?: number;
  maxStockValue?: number;
  minQuantity?: number;
  maxQuantity?: number;
  sortBy?: string;
  sortOrder?: 'ASC' | 'DESC';
  page?: number;
  limit?: number;
}

export interface StockReviewItem {
  productId: string;
  productCode: string;
  itemName: string;
  barcode: string;
  category: string;
  brand: string;
  unit: string;
  currentStock: number;
  reservedStock: number;
  availableStock: number;
  minQty: number;
  maxQty: number;
  reorderPoint: number;
  purchasePrice: number;
  purchaseRate?: number;
  salePrice: number;
  mrp: number;
  stockValue: number;
  stockSaleValue: number;
  lastPurchaseDate: string | null;
  lastSaleDate: string | null;
  daysInStock: number;
  daysSinceLastSale: number | null;
  isLowStock: boolean;
  isOutOfStock: boolean;
  supplierName: string;
  supplierCode: string;
  status: string;
  requiresBatch: boolean;
  expiringBatches: number;
}

export interface StockReviewDashboard {
  totalProducts: number;
  totalStockValue: number;
  totalStockSaleValue: number;
  lowStockCount: number;
  outOfStockCount: number;
  totalQuantity: number;
  averageStockValue: number;
  categoryBreakdown: unknown[];
  brandBreakdown: unknown[];
  topProductsByValue: unknown[];
  lowStockProducts: unknown[];
}

export interface StockReviewResponse {
  items: StockReviewItem[];
  total: number;
  page: number;
  limit: number;
  dashboard: StockReviewDashboard;
}

/**
 * Fetches the stock review report from the API.
 */
export async function getStockReviewReport(params: StockReviewParams): Promise<StockReviewResponse> {
  const queryParams = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') return;

    if (Array.isArray(value)) {
      value.forEach(v => queryParams.append(key, v));
    } else {
      queryParams.append(key, value.toString());
    }
  });

  const url = `${API_BASE_URL}/stock-review/report?${queryParams.toString()}`;

  const response = await authenticatedFetch(url, {
    method: 'GET',
    headers: {
      'accept': '*/*',
    },
  });

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error('Unauthorized. Please sign in again.');
    }
    const data = await response.json().catch(() => ({}));
    throw new Error(data?.message || 'Failed to fetch stock review report');
  }

  return await response.json();
}

/**
 * Updates an existing product.
 */
export async function updateProduct(id: string, data: Partial<StockReviewItem>): Promise<{ success: boolean; message: string }> {
  const url = `${API_BASE_URL}/inventory/products/${id}`;

  const response = await authenticatedFetch(url, {
    method: 'PUT',
    headers: {
      'accept': '*/*',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error('Unauthorized. Please sign in again.');
    }
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData?.message || 'Failed to update product');
  }

  return await response.json();
}
