export interface CustomerRecord {
  id: string;
  customerId: string;
  customerName: string;
  phone: string;
  purchaseCount: number;
  totalPurchaseAmount: string;
  lastPurchaseAmount: string;
  lastPurchaseDate: string;
}

// API response type
export interface CustomerApiResponse {
  id: string;
  customerCode: string;
  customerName: string;
  phoneNumber: string;
  phoneNumber2?: string;
  email?: string;
  address?: string;
  city?: string;
  state?: string;
  country?: string;
  pinCode?: string;
  categories?: string[];
  types?: string[];
  isActive: boolean;
  createdAt: string;
  numberOfPurchases?: number;
  totalPurchaseAmount?: number;
  lastPurchaseAmount?: number;
  lastPurchaseDate?: string | null;
}

