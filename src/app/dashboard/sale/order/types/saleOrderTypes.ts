'use client';

export interface SaleOrderRecord {
  id: string;
  date: string;
  time: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  totalAmount: string;
  status?: string;
}

export type SaleOrderStatus = 'draft' | 'converted' | 'cancelled';

