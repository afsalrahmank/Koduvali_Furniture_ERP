export interface VendorCreditNotePrintProps {
  creditNoteNumber: string;
  creditNoteDate: string;

  // Company / Store info
  companyName?: string;
  companyAddress?: string;
  companyCity?: string;
  companyCountry?: string;
  companyPhone?: string;
  companyEmail?: string;
  companyGstin?: string;
  companyLogo?: string;

  // Vendor info
  vendorName: string;
  vendorPhone?: string;
  vendorAddress?: string;
  vendorGstin?: string;

  // Linked purchase invoice
  purchaseInvoiceNumber?: string;

  // Subject / reason
  reason?: string;

  // Items
  items: {
    itemName: string;
    hsnCode?: string;
    unit?: string;
    quantity: number;
    rate: number;
    discountAmount?: number;
    taxPercent?: number;
    taxAmount?: number;
    amount: number;
  }[];

  // Totals
  subTotal: number;
  discountAmount?: number;
  cgstAmount?: number;
  sgstAmount?: number;
  igstAmount?: number;
  totalAmount: number;
  totalInWords?: string;
}

function fmt(n: number): string {
  return n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function buildVendorCreditNoteHtml(p: VendorCreditNotePrintProps): string {
  const cgst = p.cgstAmount ?? 0;
  const sgst = p.sgstAmount ?? 0;
  const igst = p.igstAmount ?? 0;
  const discAmt = p.discountAmount ?? 0;

  // Infer GST % from items for label display
  const gstPct = p.items.length > 0 ? (p.items[0].taxPercent ?? 0) : 0;
  const halfGst = gstPct / 2;

  const itemRows = p.items
    .map(
      (item, i) => `
      <tr>
        <td style="padding:9px 10px; text-align:center; color:#333; border-bottom:1px solid #eee;">${i + 1}</td>
        <td style="padding:9px 10px; color:#111; border-bottom:1px solid #eee;">
          ${item.itemName}
          ${item.hsnCode ? `<div style="font-size:11px;color:#888;">HSN: ${item.hsnCode}</div>` : ''}
        </td>
        <td style="padding:9px 10px; text-align:right; color:#333; border-bottom:1px solid #eee;">${Number(item.quantity).toFixed(2)}</td>
        <td style="padding:9px 10px; text-align:right; color:#333; border-bottom:1px solid #eee;">${fmt(Number(item.rate))}</td>
        <td style="padding:9px 10px; text-align:right; color:#111; font-weight:500; border-bottom:1px solid #eee;">${fmt(Number(item.amount))}</td>
      </tr>`
    )
    .join('');

  const dateStr = (() => {
    try {
      return new Date(p.creditNoteDate).toLocaleDateString('en-IN', {
        day: '2-digit', month: '2-digit', year: 'numeric'
      });
    } catch {
      return p.creditNoteDate;
    }
  })();

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8" />
  <title>Vendor Credit Note ${p.creditNoteNumber}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&display=swap" rel="stylesheet">
  <style>
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: 'DM Sans', Arial, sans-serif;
      background: #fff;
      color: #111;
      font-size: 13px;
      line-height: 1.55;
    }
    @page { size: A4 portrait; margin: 14mm 14mm 18mm 14mm; }
    @media print {
      body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
      .page-num::after { content: counter(page); }
    }

    .page {
      max-width: 740px;
      margin: 0 auto;
      padding: 28px 0 60px;
    }

    /* ── Top header ── */
    .top-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      margin-bottom: 28px;
    }
    .company-block .company-name {
      font-weight: 700;
      font-size: 15px;
      color: #111;
    }
    .company-block .company-line {
      font-size: 12px;
      color: #555;
      margin-top: 1px;
    }

    .title-block { text-align: right; }
    .title-block .doc-title {
      font-size: 30px;
      font-weight: 800;
      color: #111;
      letter-spacing: -0.03em;
      line-height: 1;
      text-transform: uppercase;
    }
    .title-block .doc-ref {
      font-size: 12.5px;
      color: #333;
      font-weight: 600;
      margin-top: 4px;
    }
    .title-block .credits-label {
      font-size: 10.5px;
      font-weight: 700;
      color: #555;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      margin-top: 14px;
    }
    .title-block .credits-amount {
      font-size: 17px;
      font-weight: 800;
      color: #111;
      margin-top: 1px;
    }

    /* ── Divider ── */
    hr { border: none; border-top: 1px solid #ddd; margin: 0; }

    /* ── Vendor + Date row ── */
    .vendor-date-row {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      padding: 20px 0 20px;
    }
    .vendor-block .vendor-label { font-size: 12px; color: #777; margin-bottom: 2px; }
    .vendor-block .vendor-name { font-size: 13.5px; font-weight: 700; color: #111; }
    .vendor-block .vendor-line { font-size: 12px; color: #555; margin-top: 1px; }

    .date-block { text-align: right; font-size: 12.5px; color: #333; }
    .date-block .date-label { color: #777; margin-right: 4px; }

    /* ── Items table ── */
    table { width: 100%; border-collapse: collapse; margin-bottom: 0; }
    thead tr { background: #2b2b2b; }
    thead th {
      padding: 10px 10px;
      font-size: 12px;
      font-weight: 700;
      color: #fff;
      text-align: left;
      white-space: nowrap;
    }
    thead th:first-child { width: 36px; text-align: center; border-radius: 0; }
    thead th:last-child { text-align: right; }
    thead th.num { text-align: right; }

    tbody tr:last-child td { border-bottom: 1px solid #ddd; }

    /* ── Totals ── */
    .totals-section {
      display: flex;
      justify-content: flex-end;
      margin-top: 0;
    }
    .totals-table {
      width: 340px;
    }
    .totals-table td {
      padding: 6px 10px;
      font-size: 12.5px;
      color: #333;
    }
    .totals-table td:last-child {
      text-align: right;
      font-weight: 600;
      color: #111;
    }
    .totals-table .grand-total td {
      font-weight: 800;
      font-size: 14px;
      color: #111;
      padding: 8px 10px;
    }
    .totals-table .credits-row {
      background: #f3f3f3;
    }
    .totals-table .credits-row td {
      font-weight: 700;
      font-size: 13px;
      color: #111;
      padding: 8px 10px;
    }

    /* ── Footer ── */
    .footer {
      margin-top: 48px;
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
    }
    .auth-sig .sig-label { font-size: 12px; color: #333; margin-bottom: 6px; }
    .auth-sig .sig-line { display: inline-block; width: 180px; border-bottom: 1px solid #333; vertical-align: middle; margin-left: 8px; }

    .page-foot {
      position: fixed;
      bottom: 10mm;
      right: 14mm;
      font-size: 10px;
      color: #aaa;
    }
    .bottom-hr {
      position: fixed;
      bottom: 16mm;
      left: 14mm;
      right: 14mm;
      border: none;
      border-top: 1px solid #ddd;
    }
  </style>
</head>
<body>

<div class="page">

  <!-- Top Header -->
  <div class="top-header">
    <div class="company-block">
      ${p.companyLogo ? `<img src="${p.companyLogo}" style="height:42px;margin-bottom:8px;display:block;" alt="logo"/>` : ''}
      <div class="company-name">${p.companyName || ''}</div>
      ${p.companyAddress ? `<div class="company-line">${p.companyAddress}</div>` : ''}
      ${p.companyCity ? `<div class="company-line">${p.companyCity}</div>` : ''}
      ${p.companyCountry ? `<div class="company-line">${p.companyCountry}</div>` : ''}
      ${p.companyGstin ? `<div class="company-line">GSTIN ${p.companyGstin}</div>` : ''}
      ${p.companyEmail ? `<div class="company-line">${p.companyEmail}</div>` : ''}
      ${p.companyPhone ? `<div class="company-line">${p.companyPhone}</div>` : ''}
    </div>

    <div class="title-block">
      <div class="doc-title">Vendor Credits</div>
      <div class="doc-ref">CreditNote# ${p.creditNoteNumber}</div>
      ${p.purchaseInvoiceNumber ? `<div class="doc-ref" style="margin-top:2px;color:#777;">Ref: ${p.purchaseInvoiceNumber}</div>` : ''}
      <div class="credits-label" style="margin-top:18px;">Credits Remaining</div>
      <div class="credits-amount">₹${fmt(p.totalAmount)}</div>
    </div>
  </div>

  <hr />

  <!-- Vendor + Date -->
  <div class="vendor-date-row">
    <div class="vendor-block">
      <div class="vendor-label">Vendor Address</div>
      <div class="vendor-name">${p.vendorName}</div>
      ${p.vendorAddress ? `<div class="vendor-line">${p.vendorAddress}</div>` : ''}
      ${p.vendorGstin ? `<div class="vendor-line">GSTIN ${p.vendorGstin}</div>` : ''}
      ${p.vendorPhone ? `<div class="vendor-line">${p.vendorPhone}</div>` : ''}
    </div>
    <div class="date-block">
      <span class="date-label">Date :</span>
      <span>${dateStr}</span>
    </div>
  </div>

  <!-- Items Table -->
  <table>
    <thead>
      <tr>
        <th style="text-align:center;">#</th>
        <th>Item &amp; Description</th>
        <th class="num">Qty</th>
        <th class="num">Rate</th>
        <th style="text-align:right;">Amount</th>
      </tr>
    </thead>
    <tbody>
      ${itemRows}
    </tbody>
  </table>

  <!-- Totals -->
  <div class="totals-section">
    <table class="totals-table">
      <tbody>
        <tr><td>Sub Total</td><td>${fmt(p.subTotal)}</td></tr>
        ${discAmt > 0 ? `<tr><td>Discount</td><td>- ${fmt(discAmt)}</td></tr>` : ''}
        ${cgst > 0 ? `<tr><td>CGST${halfGst > 0 ? ` (${halfGst}%)` : ''}</td><td>${fmt(cgst)}</td></tr>` : ''}
        ${sgst > 0 ? `<tr><td>SGST${halfGst > 0 ? ` (${halfGst}%)` : ''}</td><td>${fmt(sgst)}</td></tr>` : ''}
        ${igst > 0 ? `<tr><td>IGST${gstPct > 0 ? ` (${gstPct}%)` : ''}</td><td>${fmt(igst)}</td></tr>` : ''}
        <tr class="grand-total">
          <td style="font-weight:800;">Total</td>
          <td style="font-weight:800;">₹${fmt(p.totalAmount)}</td>
        </tr>
        <tr class="credits-row">
          <td>Credits Remaining</td>
          <td>₹${fmt(p.totalAmount)}</td>
        </tr>
      </tbody>
    </table>
  </div>

  ${p.reason ? `<div style="margin-top:24px;font-size:12px;color:#555;"><strong style="color:#111;">Subject:</strong> ${p.reason}</div>` : ''}

  <!-- Footer -->
  <div class="footer">
    <div class="auth-sig">
      <span class="sig-label">Authorized Signature</span>
      <span class="sig-line"></span>
    </div>
  </div>

</div>

<!-- Fixed bottom HR + page number -->
<hr class="bottom-hr" />
<div class="page-foot">1</div>

<script>
  window.addEventListener('load', function() {
    setTimeout(function() { window.print(); }, 500);
  });
</script>
</body>
</html>`;
}

export function printVendorCreditNote(props: VendorCreditNotePrintProps): void {
  const html = buildVendorCreditNoteHtml(props);

  const iframe = document.createElement('iframe');
  iframe.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;';
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow?.document;
  if (!doc) {
    document.body.removeChild(iframe);
    return;
  }

  doc.open();
  doc.write(html);
  doc.close();

  // Clean up after print dialog
  iframe.contentWindow?.addEventListener('afterprint', () => {
    try { document.body.removeChild(iframe); } catch { /* already removed */ }
  });
  setTimeout(() => {
    try { document.body.removeChild(iframe); } catch { /* already removed */ }
  }, 10000);
}
