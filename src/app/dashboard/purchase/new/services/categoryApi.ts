import { authenticatedFetch } from '@/lib/auth';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, '') || '';

export interface CategoryResponse {
  id: string;
  categoryCode: string;
  categoryName: string;
  description: string;
  isActive: boolean;
  storeId: string;
  createdBy: string;
  updatedBy: string | null;
  createdAt: string;
  updatedAt: string;
}

/**
 * Fetches all categories from the API
 * @returns Promise with array of category objects
 */
export async function fetchCategories(): Promise<CategoryResponse[]> {
  try {
    const url = `${API_BASE_URL}/inventory/categories`;
    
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
      throw new Error(`Failed to fetch categories: ${response.statusText}`);
    }

    const data: CategoryResponse[] = await response.json();
    return data;
  } catch (error) {
    console.error('Error fetching categories:', error);
    throw error;
  }
}

/**
 * Maps a category name to its ID
 * @param categoryName - The category name (e.g., 'GENERAL', 'LOCAL')
 * @param categories - Array of category objects
 * @returns The category ID or empty string if not found
 */
export function getCategoryIdByName(categoryName: string, categories: CategoryResponse[]): string {
  const normalized = categoryName.toLowerCase();
  const category = categories.find(
    cat => cat.categoryCode.toLowerCase() === normalized || 
           cat.categoryName.toLowerCase() === normalized
  );
  return category?.id || '';
}
