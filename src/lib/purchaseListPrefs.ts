/**
 * Which date the Purchase Invoice list is based on.
 *  - 'purchase': the bill / purchase date entered on the invoice (default)
 *  - 'entry':    the date the invoice was entered into the ERP (createdAt)
 *
 * The backend settings schema has no field for this, so it is stored in the
 * browser (per device).
 */
export type PurchaseListDateBasis = 'purchase' | 'entry';

const KEY = 'kf.purchaseInvoiceListDateBasis';

export function getPurchaseListDateBasis(): PurchaseListDateBasis {
  if (typeof window === 'undefined') return 'purchase';
  return window.localStorage.getItem(KEY) === 'entry' ? 'entry' : 'purchase';
}

export function setPurchaseListDateBasis(value: PurchaseListDateBasis) {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(KEY, value);
}
