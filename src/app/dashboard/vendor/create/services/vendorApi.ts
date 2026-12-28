import { authenticatedFetch } from '@/lib/auth';
import { CreateVendorRequest, VendorApiResponse } from '../types';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, '') || "";

/**
 * Create a new vendor
 * @param vendorData - Vendor data to create
 * @returns Created vendor response
 * @throws Error if creation fails
 */
export async function createVendor(vendorData: CreateVendorRequest): Promise<VendorApiResponse> {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/inventory/vendors`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'accept': 'application/json',
      },
      body: JSON.stringify(vendorData),
    });

    if (!response.ok) {
      // Handle error responses
      const errorData = await response.json().catch(() => null);
      
      if (response.status === 400) {
        // Validation error
        const messages = errorData?.message || ['Validation failed'];
        const errorMessage = Array.isArray(messages) ? messages.join(', ') : messages;
        throw new Error(errorMessage);
      } else if (response.status === 409) {
        // Conflict - vendor code already exists
        throw new Error(errorData?.message || 'Vendor code already exists');
      } else if (response.status === 401) {
        // Unauthorized - handled by authenticatedFetch
        throw new Error('Unauthorized. Please login again.');
      } else {
        // Other errors
        throw new Error(errorData?.message || `Failed to create vendor (${response.status})`);
      }
    }

    const data: VendorApiResponse = await response.json();
    return data;
  } catch (error) {
    // Re-throw the error with more context if needed
    if (error instanceof Error) {
      throw error;
    }
    throw new Error('An unexpected error occurred while creating the vendor');
  }
}

/**
 * Validate required fields before submission
 * @param vendorData - Vendor data to validate
 * @returns Validation result with error message if invalid
 */
export function validateVendorData(vendorData: CreateVendorRequest): { 
  isValid: boolean; 
  errors: string[] 
} {
  const errors: string[] = [];

  // Required fields
  if (!vendorData.vendorCode?.trim()) {
    errors.push('Vendor code is required');
  }
  if (!vendorData.vendorName?.trim()) {
    errors.push('Vendor name is required');
  }
  if (!vendorData.contactNumber?.trim()) {
    errors.push('Contact number is required');
  }

  // Email validation (if provided)
  if (vendorData.email && vendorData.email.trim()) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(vendorData.email)) {
      errors.push('Invalid email format');
    }
  }

  // GSTIN validation (if provided) - should be 15 characters
  if (vendorData.gstin && vendorData.gstin.trim()) {
    if (vendorData.gstin.length !== 15) {
      errors.push('GSTIN must be 15 characters');
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
}

