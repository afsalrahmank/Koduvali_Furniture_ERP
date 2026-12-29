export type CustomerFormState = {
  customerId: string;
  customerCode: string;
  customerName: string;
  phoneNumber: string;
  phoneNumber2: string;
  email: string;
  gstin: string;
  tradeName: string;
  buildingNumber: string;
  placeArea: string;
  street: string;
  city: string;
  country: string;
  state: string;
  pinCode: string;
  shippingAddress: string;
  shippingCity: string;
  shippingState: string;
  shippingCountry: string;
  shippingPinCode: string;
  
  // Categories and Types
  categories: string[];
  types: string[];
  
  // Opening Balance
  openingBalanceAmount: string;
  openingBalanceType: 'debit' | 'credit';
  openingBalanceDate: string;
  openingBalanceNote: string;
  
  // Bank Account Details
  accountNumber: string;
  bankName: string;
  branch: string;
  ifscCode: string;
  upiId: string;
  accountPhoneNumber: string;
  
  // Status
  isActive: boolean;
};

export type CreateCustomerRequest = {
  customerCode: string;
  customerName: string;
  phoneNumber: string;
  phoneNumber2?: string;
  email?: string;
  gstin?: string;
  tradeName?: string;
  address?: string;
  city?: string;
  state?: string;
  country?: string;
  pinCode?: string;
  shippingAddress?: string | null;
  shippingCity?: string | null;
  shippingState?: string | null;
  shippingCountry?: string | null;
  shippingPinCode?: string | null;
  categories?: string[] | null;
  types?: string[];
  openingBalanceAmount?: number;
  openingBalanceType?: 'debit' | 'credit';
  openingBalanceDate?: string;
  openingBalanceNote?: string;
  accountNumber?: string;
  bankName?: string;
  branch?: string;
  ifscCode?: string;
  upiId?: string;
  accountPhoneNumber?: string;
  isActive?: boolean;
};

export type FieldErrors = Partial<Record<keyof CustomerFormState, string>>;

