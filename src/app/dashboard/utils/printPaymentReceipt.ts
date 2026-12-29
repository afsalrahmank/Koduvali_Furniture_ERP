import type { PaymentInRecord } from '../customers/services/paymentApi';
import { getBankAccounts } from '../settings/general/services/bankAccountApi';
import { numberToWords } from '../settings/invoice-options/templates/utils/numberToWords';

export interface ReceiptCompany {
  printCompanyName?: string | null;
  printCompanyLogo?: string | null;
  printCompanyAddress?: string | null;
  printCompanyPhone?: string | null;
  printCompanyGstNumber?: string | null;
  printPaperSize?: string;
}

const esc = (v: unknown) =>
  String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const METHOD: Record<string, string> = { cash: 'Cash', upi: 'UPI', card: 'Card', check: 'Cheque', cheque: 'Cheque', bnpl: 'Pay later' };

/** Prints a one-page receipt (money in) or voucher (money out). */
export async function printPaymentReceipt(p: PaymentInRecord, kind: 'IN' | 'OUT', company?: ReceiptCompany | null) {
  const banks = await getBankAccounts();
  const parts = p.paymentBreakdown?.length ? p.paymentBreakdown : [{ method: p.paymentMethod, amount: p.amount, bankAccountId: undefined }];
  const mode = parts
    .map((b) => {
      const bank = banks.find((a) => a.id === b.bankAccountId);
      return `${METHOD[b.method?.toLowerCase()] ?? b.method}${bank ? ` (${bank.accountName})` : ''}`;
    })
    .join(', ');
  const amount = Number(p.amount) || 0;
  const name = p.customerName || p.vendorName || p.customer?.customerName || p.vendor?.vendorName || p.partyName || '—';
  const phone = p.customerPhone || p.vendorPhone || p.customer?.phoneNumber || p.vendor?.contactNumber || p.partyPhone || '';
  const when = new Date(p.paymentTime || p.paymentDate);
  const bill = p.salesInvoice?.invoiceNumber || p.purchaseInvoice?.invoiceNumber;
  const logo = company?.printCompanyLogo;
  const isVendor = !!(p.vendorId || p.vendor);
  const rows: [string, string][] = [
    [kind === 'IN' ? 'Received from' : 'Paid to', name],
    [isVendor ? 'Vendor ID' : 'Customer ID', p.customer?.customerCode || p.vendor?.vendorCode || ''],
    ['Phone', phone],
    ['Payment type', p.isAdvance ? 'Advance' : ''],
    ['Purpose', p.remarks || ''],
    ['Against bill', bill || ''],
    ['Payment mode', mode],
    ['Reference', p.transactionId || p.checkNumber || ''],
    ['Amount in words', numberToWords(amount)],
  ];
  const title = kind === 'IN' ? 'Payment Receipt' : 'Payment Voucher';
  const paper = company?.printPaperSize || '';
  const isRoll = /^\d+mm$/.test(paper); // receipt printers: 58mm, 80mm, 100mm
  const size = isRoll ? `${paper} auto` : /^A\d$/.test(paper) ? paper : 'A4';

  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${title} ${esc(p.paymentNumber)}</title><style>
    @page { size: ${size}; margin: ${isRoll ? '3mm' : '14mm'}; }
    * { box-sizing: border-box; }
    body { margin: 0; font: 14px/1.5 'DM Sans', system-ui, sans-serif; color: #0f172a; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .box { border: 1px solid #cbd5e1; border-radius: 10px; padding: 24px; }
    header { display: flex; justify-content: space-between; gap: 24px; padding-bottom: 16px; border-bottom: 1px solid #cbd5e1; }
    header img { max-height: 48px; display: block; margin-bottom: 6px; }
    h1 { margin: 0; font-size: 20px; } h2 { margin: 0; font-size: 17px; text-align: right; }
    .muted { color: #64748b; font-size: 12px; } .right { text-align: right; }
    table { width: 100%; margin: 18px 0; border-collapse: collapse; }
    td { padding: 6px 0; vertical-align: top; } td:first-child { width: 150px; color: #64748b; } td:last-child { font-weight: 600; white-space: pre-wrap; }
    .amount { display: inline-block; padding: 10px 18px; border-radius: 8px; background: #eef2ff; font-size: 22px; font-weight: 700; }
    footer { display: flex; justify-content: space-between; align-items: flex-end; margin-top: 12px; }
    .sign { width: 200px; margin-top: 48px; padding-top: 6px; border-top: 1px solid #94a3b8; text-align: center; font-size: 12px; }
    .roll { font-size: 11px; } .roll .muted, .roll .sign { font-size: 10px; } .roll .muted, .roll td:first-child { color: #000; }
    .roll .box { border: 0; padding: 0; } .roll header { display: block; text-align: center; padding-bottom: 8px; } .roll header img { margin: 0 auto 6px; }
    .roll .right, .roll h2 { text-align: center; } .roll .right { margin-top: 8px; } .roll h1, .roll h2 { font-size: 14px; }
    .roll table { margin: 8px 0; } .roll td { padding: 3px 0; overflow-wrap: anywhere; } .roll td:first-child { width: 38%; padding-right: 6px; }
    .roll .amount { padding: 6px 0; background: none; font-size: 16px; } .roll footer { gap: 10px; } .roll .sign { margin-top: 32px; }
  </style></head><body class="${isRoll ? 'roll' : ''}"><div class="box">
    <header><div>
      ${logo ? `<img alt="" src="${esc(logo.startsWith('data:') ? logo : `data:image/png;base64,${logo}`)}">` : ''}
      <h1>${esc(company?.printCompanyName || 'Koduvali Furniture')}</h1>
      <div class="muted">${esc(company?.printCompanyAddress)}</div>
      <div class="muted">${esc(company?.printCompanyPhone)}</div>
      ${company?.printCompanyGstNumber ? `<div class="muted">GSTIN: ${esc(company.printCompanyGstNumber)}</div>` : ''}
    </div><div class="right"><h2>${title}</h2>
      <div>No. <b>${esc(p.paymentNumber)}</b></div>
      <div class="muted">${esc(when.toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }))}</div>
    </div></header>
    <table>${rows.filter(([, v]) => v).map(([k, v]) => `<tr><td>${k}</td><td>${esc(v)}</td></tr>`).join('')}</table>
    <div class="amount">₹ ${amount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
    <footer><div class="sign">${isVendor ? 'Vendor' : 'Customer'} signature</div><div class="sign">Authorised signature</div></footer>
  </div></body></html>`;

  const frame = document.createElement('iframe');
  frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
  frame.onload = () => {
    const win = frame.contentWindow;
    if (!win) return frame.remove();
    win.onafterprint = () => setTimeout(() => frame.remove(), 0);
    win.focus();
    win.print();
  };
  frame.srcdoc = html;
  document.body.appendChild(frame);
}
