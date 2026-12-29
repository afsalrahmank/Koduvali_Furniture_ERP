import { CreateCustomerRequest } from '../types';
import { authenticatedFetch } from '@/lib/auth';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, '') || "";

/**
 * Response type for customer creation
 */
export interface CreateCustomerResponse {
  id?: string;
  customerCode?: string;
  customerName?: string;
  [key: string]: unknown;
}

/**
 * Creates a new customer by posting to the /customers endpoint
 */
export async function createCustomer(data: CreateCustomerRequest): Promise<CreateCustomerResponse> {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/customers`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'accept': 'application/json',
      },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      // Handle specific error cases
      if (response.status === 409) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || 'Customer code or phone number already exists');
      }
      
      if (response.status === 401) {
        throw new Error('Unauthorized. Please login again.');
      }

      if (response.status === 400) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || 'Invalid customer data provided');
      }

      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData?.message || `Failed to create customer: ${response.statusText}`);
    }

    // The backend returns an empty object {} on success
    const result = await response.json().catch(() => ({}));
    return result;
  } catch (error) {
    console.error('Error creating customer:', error);
    throw error;
  }
}

/**
 * Updates an existing customer by putting to the /customer/{id} endpoint
 */
export async function updateCustomer(id: string, data: Partial<CreateCustomerRequest>): Promise<CreateCustomerResponse> {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/customers/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'accept': 'application/json',
      },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      if (response.status === 401) {
        throw new Error('Unauthorized. Please login again.');
      }

      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData?.message || `Failed to update customer: ${response.statusText}`);
    }

    const result = await response.json().catch(() => ({}));
    return result;
  } catch (error) {
    console.error('Error updating customer:', error);
    throw error;
  }
}

import { CustomerFormState, FieldErrors } from '../types';

/**
 * Validates a single field value
 */
export function validateField(field: keyof CustomerFormState, value: string | string[]): string {
  const stringValue = Array.isArray(value) ? value.join('') : value;
  const trimmedValue = stringValue?.trim() || '';

  switch (field) {
    case 'customerId':
      if (!trimmedValue) {
        return 'Customer ID is required';
      }
      return '';

    case 'customerName':
      if (!trimmedValue) {
        return 'Customer name is required';
      }
      if (trimmedValue.length < 2) {
        return 'Customer name must be at least 2 characters';
      }
      return '';

    case 'phoneNumber':
      if (!trimmedValue) {
        return 'Phone number is required';
      }
      // Remove all non-digit characters for validation
      const digitsOnly = trimmedValue.replace(/\D/g, '');
      if (digitsOnly.length !== 10) {
        return 'Phone number must be exactly 10 digits';
      }
      return '';

    case 'email':
      if (trimmedValue) {
        const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
        if (!emailRegex.test(trimmedValue)) {
          return 'Invalid email format (e.g. name@example.com)';
        }
      }
      return '';

    case 'gstin':
      if (trimmedValue) {
        const gstinRegex = /^[A-Z0-9]{15}$/;
        if (!gstinRegex.test(trimmedValue.toUpperCase())) {
          return 'GSTIN must be 15 alphanumeric characters';
        }
      }
      return '';

    case 'pinCode':
      if (trimmedValue) {
        const pinRegex = /^\d{6}$/;
        if (!pinRegex.test(trimmedValue)) {
          return 'PIN code must be 6 digits';
        }
      }
      return '';

    case 'ifscCode':
      if (trimmedValue) {
        const ifscRegex = /^[A-Z0-9]{11}$/;
        if (!ifscRegex.test(trimmedValue.toUpperCase())) {
          return 'IFSC code must be 11 alphanumeric characters';
        }
      }
      return '';

    case 'upiId':
      if (trimmedValue) {
        // UPI ID can be email-like or phone-like
        const upiEmailRegex = /^[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
        const upiPhoneRegex = /^[0-9]+@[a-zA-Z]+$/;
        if (!upiEmailRegex.test(trimmedValue) && !upiPhoneRegex.test(trimmedValue)) {
          return 'Invalid UPI ID format';
        }
      }
      return '';

    case 'openingBalanceAmount':
      if (trimmedValue) {
        const numValue = parseFloat(trimmedValue);
        if (isNaN(numValue)) {
          return 'Opening balance must be a valid number';
        }
        if (numValue < 0) {
          return 'Opening balance amount cannot be negative';
        }
      }
      return '';

    case 'accountNumber':
      if (trimmedValue) {
        const accountRegex = /^\d+$/;
        if (!accountRegex.test(trimmedValue)) {
          return 'Account number must contain only digits';
        }
      }
      return '';

    case 'phoneNumber2':
    case 'accountPhoneNumber':
      if (trimmedValue) {
        const digitsOnly = trimmedValue.replace(/\D/g, '');
        if (digitsOnly.length !== 10) {
          return 'Phone number must be exactly 10 digits';
        }
      }
      return '';

    case 'openingBalanceDate':
      if (trimmedValue) {
        const date = new Date(trimmedValue);
        if (isNaN(date.getTime())) {
          return 'Invalid date format';
        }
      }
      return '';

    default:
      return '';
  }
}

/**
 * Validates all fields in the form state
 */
export function validateAllFields(formData: CustomerFormState): FieldErrors {
  const errors: FieldErrors = {};

  // Validate all fields
  const fieldsToValidate: (keyof CustomerFormState)[] = [
    'customerId',
    'customerName',
    'phoneNumber',
    'phoneNumber2',
    'email',
    'gstin',
    'pinCode',
    'ifscCode',
    'upiId',
    'openingBalanceAmount',
    'accountNumber',
    'accountPhoneNumber',
    'openingBalanceDate',
  ];

  fieldsToValidate.forEach((field) => {
    const fieldValue = formData[field];
    // Only validate if the field is a string or array (skip boolean fields)
    if (typeof fieldValue === 'string' || Array.isArray(fieldValue)) {
      const error = validateField(field, fieldValue);
      if (error) {
        errors[field] = error;
      }
    }
  });

  return errors;
}

/**
 * Validates customer data before submission
 */
export function validateCustomerData(data: CreateCustomerRequest): { isValid: boolean; errors: string[] } {
  const errors: string[] = [];

  // Required fields validation
  if (!data.customerCode?.trim()) {
    errors.push('Customer code is required');
  }

  if (!data.customerName?.trim()) {
    errors.push('Customer name is required');
  }

  if (!data.phoneNumber?.trim()) {
    errors.push('Phone number is required');
  } else {
    // Validate phone number format (exactly 10 digits)
    const digitsOnly = data.phoneNumber.replace(/\D/g, '');
    if (digitsOnly.length !== 10) {
      errors.push('Phone number must be exactly 10 digits');
    }
  }

  // Email validation (if provided)
  if (data.email && data.email.trim()) {
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    if (!emailRegex.test(data.email.trim())) {
      errors.push('Invalid email format (e.g. name@example.com)');
    }
  }

  // Opening balance validation
  if (data.openingBalanceAmount !== undefined && data.openingBalanceAmount < 0) {
    errors.push('Opening balance amount cannot be negative');
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
}

