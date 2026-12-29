import type { PaymentInRecord } from "../customers/services/paymentApi";
import type { useSettingsContext } from "../settings/context/SettingsContext";
import { numberToWords } from "../settings/invoice-options/templates/utils/numberToWords";

type Settings = Pick<
  ReturnType<typeof useSettingsContext>,
  "invoiceSettings" | "printSettings"
>;

/** The parts of a payment that appear on the slip. */
export type PaymentSlipRecord = Partial<Omit<PaymentInRecord, "amount">> & {
  amount: number | string;
};

const escapeHtml = (value: unknown) =>
  String(value ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ]!
  );

const money = (value: number) =>
  `₹ ${value.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const methodLabel = (method: string) => {
  const names: Record<string, string> = {
    check: "Cheque",
    cheque: "Cheque",
    upi: "UPI",
    bnpl: "BNPL",
  };
  return (
    names[method.toLowerCase()] ||
    method.charAt(0).toUpperCase() + method.slice(1)
  );
};

const formatDateTime = (payment: PaymentSlipRecord) => {
  const time = payment.paymentTime ? new Date(payment.paymentTime) : null;
  const hasTime = !!time && !Number.isNaN(time.getTime());
  const date = hasTime ? time : new Date(payment.paymentDate || "");
  if (Number.isNaN(date.getTime())) return payment.paymentDate || "";
  const day = date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
  return hasTime
    ? `${day}, ${date.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}`
    : day;
};

const getCompany = ({ invoiceSettings: inv, printSettings: print }: Settings) => {
  const pick = (
    show: boolean | undefined,
    ...values: (string | null | undefined)[]
  ) => (show === false ? "" : values.find(Boolean) || "");
  const logo = pick(
    inv?.saleInvoiceShowCompanyLogo,
    inv?.saleInvoicePrintCompanyLogo,
    print?.printCompanyLogo
  );
  return {
    name:
      inv?.saleInvoicePrintCompanyName ||
      print?.printCompanyName ||
      "Koduvali Furniture",
    logo: !logo || /^(data:|https?:)/.test(logo) ? logo : `data:image/png;base64,${logo}`,
    address: pick(
      inv?.saleInvoiceShowCompanyAddress,
      inv?.saleInvoicePrintCompanyAddress,
      print?.printCompanyAddress
    ),
    phone: pick(
      inv?.saleInvoiceShowCompanyPhone,
      inv?.saleInvoicePrintCompanyPhone,
      print?.printCompanyPhone
    ),
    email: pick(
      inv?.saleInvoiceShowCompanyEmail,
      inv?.saleInvoicePrintCompanyEmail,
      print?.printCompanyEmail
    ),
    gstin: pick(
      inv?.saleInvoiceShowCompanyGstNumber,
      inv?.saleInvoicePrintCompanyGstNumber,
      print?.printCompanyGstNumber
    ),
  };
};

export function buildPaymentSlipHtml(
  type: "IN" | "OUT",
  payment: PaymentSlipRecord,
  settings: Settings
): string {
  const isIn = type === "IN";
  const { customer, vendor } = payment;
  const amount = Number(payment.amount) || 0;
  const company = getCompany(settings);
  const isVendor = !!(payment.vendorId || vendor);

  const partyName =
    payment.resolvedPartyName ||
    payment.customerName ||
    payment.vendorName ||
    customer?.customerName ||
    vendor?.vendorName ||
    payment.partyName ||
    "—";
  const partyPhone =
    payment.resolvedPartyNumber ||
    payment.customerPhone ||
    payment.vendorPhone ||
    customer?.phoneNumber ||
    customer?.contactNumber ||
    vendor?.contactNumber ||
    payment.partyPhone;
  const partyCode =
    customer?.customerCode ||
    vendor?.vendorCode ||
    payment.resolvedPartyCode ||
    payment.partyCode;
  const handledBy = payment.givenBy || payment.receiverName;

  const breakdown = payment.paymentBreakdown?.length
    ? payment.paymentBreakdown
    : [{ method: payment.paymentMethod || "cash", amount }];
  const methods = breakdown
    .map((b) =>
      breakdown.length > 1
        ? `${methodLabel(b.method)} (${money(Number(b.amount) || 0)})`
        : methodLabel(b.method)
    )
    .join(", ");
  const reference =
    payment.transactionId ||
    payment.checkNumber ||
    payment.upiId ||
    breakdown
      .map((b) =>
        "transactionId" in b || "checkNumber" in b || "upiId" in b
          ? b.transactionId || b.checkNumber || b.upiId
          : ""
      )
      .filter(Boolean)
      .join(", ");

  const rows: [string, string | undefined][] = [
    [isIn ? "Received from" : "Paid to", partyName],
    [isVendor ? "Vendor ID" : "Customer ID", partyCode],
    ["Phone", partyPhone],
    ["Address", customer?.address || vendor?.address],
    [
      isIn ? "Handed over by" : "Collected by",
      handledBy && handledBy !== partyName ? handledBy : "",
    ],
    ["Payment method", methods],
    ["Reference no.", reference],
    [
      "Against invoice",
      payment.salesInvoice?.invoiceNumber ||
        payment.purchaseInvoice?.invoiceNumber,
    ],
    ["Remarks", payment.remarks],
  ];

  const size = settings.printSettings?.printPaperSize || "A4";
  const isThermal =
    settings.invoiceSettings?.invoicePaperType === "thermal" ||
    /^\d+mm$/.test(size);
  const width = /^\d+mm$/.test(size) ? size : "80mm";
  const pageSize = isThermal
    ? `${width} auto`
    : `${/^(A4|A5|Letter)$/i.test(size) ? size : "A4"} ${settings.printSettings?.printOrientation || "portrait"}`;

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8" />
<title>${isIn ? "Payment Receipt" : "Payment Voucher"} ${escapeHtml(payment.paymentNumber)}</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  @page { size: ${pageSize}; margin: ${isThermal ? "3mm" : "12mm"}; }
  body { font-family: 'DM Sans', Arial, sans-serif; font-size: 13px; line-height: 1.5; color: #0F172A; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .slip { max-width: 720px; margin: 0 auto; border: 1px solid #CBD5E1; border-radius: 10px; padding: 24px; }
  .head { display: flex; justify-content: space-between; gap: 24px; padding-bottom: 16px; border-bottom: 1px solid #CBD5E1; }
  .logo { display: block; max-height: 48px; max-width: 180px; margin-bottom: 8px; }
  .company { font-size: 18px; font-weight: 700; }
  .muted { color: #475569; font-size: 12px; }
  .doc { text-align: right; flex-shrink: 0; }
  .title { font-size: 18px; font-weight: 700; }
  table { width: 100%; border-collapse: collapse; margin: 14px 0; }
  td { padding: 5px 0; vertical-align: top; overflow-wrap: anywhere; white-space: pre-line; }
  td:first-child { width: 150px; color: #475569; }
  td:last-child { font-weight: 600; }
  .amount { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 12px 16px; border: 1px solid #0F172A; border-radius: 8px; font-weight: 700; }
  .amount b { font-size: 20px; white-space: nowrap; }
  .words { margin-top: 8px; }
  .signs { display: flex; justify-content: space-between; gap: 24px; margin-top: 56px; }
  .signs div { flex: 1; max-width: 200px; border-top: 1px solid #0F172A; padding-top: 6px; text-align: center; font-size: 12px; }
  .thermal { font-size: 11px; }
  .thermal .slip { border: 0; padding: 0; }
  .thermal .head { display: block; text-align: center; padding-bottom: 8px; }
  .thermal .logo { margin: 0 auto 6px; }
  .thermal .doc { text-align: center; margin-top: 8px; }
  .thermal .company, .thermal .title { font-size: 14px; }
  .thermal .muted { font-size: 10px; color: #000; }
  .thermal td:first-child { width: 38%; color: #000; padding-right: 6px; }
  .thermal .amount { padding: 6px 8px; }
  .thermal .amount b { font-size: 14px; }
  .thermal .signs { gap: 10px; margin-top: 40px; }
  .thermal .signs div { font-size: 10px; }
</style>
</head>
<body class="${isThermal ? "thermal" : ""}">
<div class="slip">
  <div class="head">
    <div>
      ${company.logo ? `<img class="logo" src="${escapeHtml(company.logo)}" alt="" />` : ""}
      <div class="company">${escapeHtml(company.name)}</div>
      ${[
        company.address,
        company.phone && `Phone: ${company.phone}`,
        company.email,
        company.gstin && `GSTIN: ${company.gstin}`,
      ]
        .filter(Boolean)
        .map((line) => `<div class="muted">${escapeHtml(line)}</div>`)
        .join("")}
    </div>
    <div class="doc">
      <div class="title">${isIn ? "PAYMENT RECEIPT" : "PAYMENT VOUCHER"}</div>
      ${payment.paymentNumber ? `<div>No: <b>${escapeHtml(payment.paymentNumber)}</b></div>` : ""}
      <div>${escapeHtml(formatDateTime(payment))}</div>
    </div>
  </div>
  <table>
    ${rows
      .filter(([, value]) => value)
      .map(
        ([label, value]) =>
          `<tr><td>${label}</td><td>${escapeHtml(value)}</td></tr>`
      )
      .join("")}
  </table>
  <div class="amount"><span>${isIn ? "Amount received" : "Amount paid"}</span><b>${money(amount)}</b></div>
  <div class="words">${escapeHtml(numberToWords(amount))}</div>
  <div class="signs">
    <div>${isVendor ? "Vendor" : "Customer"} signature</div>
    <div>Authorised signature</div>
  </div>
</div>
</body>
</html>`;
}

/** Opens the print dialog with a receipt (payment in) or voucher (payment out). */
export function printPaymentSlip(
  type: "IN" | "OUT",
  payment: PaymentSlipRecord,
  settings: Settings
): void {
  const frameId = "payment-slip-frame";
  document.getElementById(frameId)?.remove();

  const iframe = document.createElement("iframe");
  iframe.id = frameId;
  iframe.style.cssText =
    "position:fixed;right:0;bottom:0;width:0;height:0;border:0;";
  iframe.srcdoc = buildPaymentSlipHtml(type, payment, settings);
  iframe.onload = () => {
    const frame = iframe.contentWindow;
    if (!frame) return;
    // Removing the frame earlier can blank the preview in some browsers.
    frame.onafterprint = () => setTimeout(() => iframe.remove(), 0);
    frame.focus();
    frame.print();
  };
  document.body.appendChild(iframe);
}
