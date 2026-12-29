/**
 * Free WhatsApp sharing: opens WhatsApp with the message already typed, and
 * the staff member presses send. Text only; wa.me cannot attach a file.
 * The wording is stored in the browser (per device).
 */
const KEY = 'kf.whatsappInvoiceMessage';

export const DEFAULT_INVOICE_MESSAGE = `Dear {customer},

Thank you for shopping with {store}.

Invoice: {invoice}
Date: {date}
Items:
{items}

Total: {total}
Paid: {paid}
Balance: {balance}`;

export const MESSAGE_FIELDS = ['customer', 'store', 'invoice', 'date', 'items', 'total', 'paid', 'balance'] as const;
export type MessageValues = Record<(typeof MESSAGE_FIELDS)[number], string>;

export function getInvoiceMessage(): string {
  if (typeof window === 'undefined') return DEFAULT_INVOICE_MESSAGE;
  return window.localStorage.getItem(KEY) || DEFAULT_INVOICE_MESSAGE;
}

export function setInvoiceMessage(value: string) {
  window.localStorage.setItem(KEY, value);
}

export const fillMessage = (template: string, values: MessageValues) =>
  template.replace(/\{(\w+)\}/g, (all, key) => (key in values ? values[key as keyof MessageValues] : all));

/** Opens the chat. Returns false when the number cannot be used. */
export function openWhatsApp(phone: string | undefined, message: string): boolean {
  let digits = (phone || '').replace(/\D/g, '').replace(/^0+/, '');
  if (digits.length === 10) digits = `91${digits}`;
  if (digits.length < 11 || digits.length > 15) return false;
  window.open(`https://wa.me/${digits}?text=${encodeURIComponent(message)}`, '_blank', 'noopener,noreferrer');
  return true;
}
