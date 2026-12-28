import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';

export interface ExportData {
  storeName: string;
  dateRange: string;
  summary: { label: string; value: string }[];
  columns: { key: string; label: string }[];
  rows: Record<string, string | number | boolean | null | undefined>[];
}

const TOTAL_COLUMN_KEYWORDS = [
  'amount',
  'balance',
  'tax',
  'taxable',
  'igst',
  'cgst',
  'sgst',
  'ogst',
  'moneyin',
  'moneyout',
  'subtotal',
  'grand',
  'total',
  'net',
  'gross',
  'profit',
  'loss',
  'debit',
  'credit',
  'paid',
  'due',
  'discount',
  'adjustment',
];

const EXCLUDED_TOTAL_KEYWORDS = [
  'date',
  'time',
  'invoice',
  'barcode',
  'phone',
  'mobile',
  'reference',
  'code',
  'name',
  'status',
  'type',
  'qty',
  'quantity',
  'unit',
  'rate',
  'price',
  'percent',
  'percentage',
  '%',
];

const parseNumericValue = (value: string | number | boolean | null | undefined): number | null => {
  if (value === null || value === undefined || value === '') return null;
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value === 'boolean') return null;

  const normalized = value
    .toString()
    .replace(/Rs\.?/gi, '')
    .replace(/INR/gi, '')
    .replace(/[₹,\s]/g, '')
    .trim();

  if (!normalized) return null;

  const isNegativeByBrackets = normalized.startsWith('(') && normalized.endsWith(')');
  const sanitized = normalized.replace(/[()]/g, '');
  const parsed = Number(sanitized);

  if (!Number.isFinite(parsed)) return null;
  return isNegativeByBrackets ? -parsed : parsed;
};

const shouldTotalColumn = (column: { key: string; label: string }): boolean => {
  const columnText = `${column.key} ${column.label}`.toLowerCase();
  if (columnText.includes('%')) {
    return false;
  }
  if (EXCLUDED_TOTAL_KEYWORDS.some((keyword) => columnText.includes(keyword))) {
    return false;
  }
  return TOTAL_COLUMN_KEYWORDS.some((keyword) => columnText.includes(keyword));
};

const buildRowsWithTotal = (data: ExportData) => {
  const summableColumnKeys = new Set(
    data.columns.filter((column) => shouldTotalColumn(column)).map((column) => column.key)
  );

  if (summableColumnKeys.size === 0) {
    return {
      rowsWithTotal: data.rows,
      hasTotalRow: false,
      summableColumnKeys,
    };
  }

  const firstTextColumnIndex = data.columns.findIndex((column) => !summableColumnKeys.has(column.key));
  const labelIndex = firstTextColumnIndex >= 0 ? firstTextColumnIndex : 0;
  const totalRow: Record<string, string | number> = {};

  data.columns.forEach((column, index) => {
    if (index === labelIndex) {
      totalRow[column.key] = 'Total';
      return;
    }

    if (!summableColumnKeys.has(column.key)) {
      totalRow[column.key] = '';
      return;
    }

    const sum = data.rows.reduce((acc, row) => {
      const numericValue = parseNumericValue(row[column.key]);
      return acc + (numericValue ?? 0);
    }, 0);

    totalRow[column.key] = Number(sum.toFixed(2));
  });

  return {
    rowsWithTotal: [...data.rows, totalRow],
    hasTotalRow: true,
    summableColumnKeys,
  };
};

export const generateCSV = (data: ExportData, filename: string) => {
  const { rowsWithTotal } = buildRowsWithTotal(data);

  // Add Header and Summary at the top
  const headerRows = [
    `"${data.storeName.toUpperCase()}"`,
    `"Report Period: ${data.dateRange}"`,
    ''
  ];
  const summaryRows = data.summary.map(s => `"${s.label}","${(s.value ?? '').toString().replace(/₹/g, '').trim()}"`);
  const spacer = [''];

  const headers = data.columns.map(col => `"${col.label}"`).join(',');
  const csvRows = rowsWithTotal.map(row =>
    data.columns.map(col => {
      let val = row[col.key];
      // Convert null/undefined to empty string, but keep 0
      if (val === null || val === undefined) val = '';

      const strVal = val.toString().replace(/₹/g, '').trim();

      // Special handling for barcodes/invoice fields to prevent Excel from removing leading zeros
      if (
        (col.key.toLowerCase().includes('barcode') || col.key.toLowerCase().includes('invoice')) &&
        strVal.length > 0
      ) {
        return `"\t${strVal}"`;
      }

      return `"${strVal}"`;
    }).join(',')
  );

  // Use BOM for UTF-8 support and join everything
  const csvContent = '\uFEFF' + [...headerRows, ...summaryRows, ...spacer, headers, ...csvRows].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  link.setAttribute('href', url);
  link.setAttribute('download', `${filename}.csv`);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

export const generateXLS = (data: ExportData, filename: string) => {
  const { rowsWithTotal, hasTotalRow } = buildRowsWithTotal(data);

  const wsData = [
    // Header
    [data.storeName.toUpperCase()],
    [`Report Period: ${data.dateRange}`],
    [],
    // Summary
    ...data.summary.map(s => [s.label, (s.value ?? '').toString().replace(/₹/g, '').trim()]),
    [], // Spacer
    // Table Headers
    data.columns.map(col => col.label),
    // Table Rows
    ...rowsWithTotal.map(row => data.columns.map(col => {
      const val = row[col.key];
      if (val === null || val === undefined) return '';

      // Special handling for barcodes/invoice fields to force string type in SheetJS
      if (col.key.toLowerCase().includes('barcode') || col.key.toLowerCase().includes('invoice')) {
        return { v: val.toString(), t: 's' };
      }

      const strVal = val.toString().replace(/₹/g, '').trim();
      // If it's a number after stripping ₹, return as number if it doesn't have leading zeros
      if (typeof val === 'number') return val;
      if (!isNaN(Number(strVal)) && !strVal.startsWith('0') && strVal !== '') {
        return Number(strVal);
      }

      return strVal;
    }))
  ];

  const ws = XLSX.utils.aoa_to_sheet(wsData);

  if (hasTotalRow) {
    const totalRowIndex = 5 + data.summary.length + rowsWithTotal.length - 1;
    data.columns.forEach((_, colIndex) => {
      const cellAddress = XLSX.utils.encode_cell({ r: totalRowIndex, c: colIndex });
      const cell = ws[cellAddress];
      if (!cell) return;
      cell.s = {
        fill: { patternType: 'solid', fgColor: { rgb: 'FFF5CC' } },
        font: { bold: true, color: { rgb: '8A5A00' } },
      };
    });
  }

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Report');
  XLSX.writeFile(wb, `${filename}.xlsx`);
};

export const generatePDF = (data: ExportData, filename: string, title: string) => {
  const { rowsWithTotal, hasTotalRow } = buildRowsWithTotal(data);
  const isWideTable = data.columns.length > 10;
  const doc = new jsPDF({ orientation: isWideTable ? 'landscape' : 'portrait' });
  const tableFontSize = isWideTable ? 7 : 8;
  const tableCellPadding = isWideTable ? 1 : 2;
  const tableOverflow = isWideTable ? 'ellipsize' : 'linebreak';

  // Store Name
  doc.setFontSize(22);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(17, 17, 17);
  doc.text(data.storeName.toUpperCase(), 14, 20);

  // Report Title & Date Range
  doc.setFontSize(14);
  doc.setTextColor(79, 70, 229); // #4F46E5
  doc.text(title, 14, 30);

  doc.setFontSize(10);
  doc.setTextColor(100, 100, 100);
  doc.text(`Period: ${data.dateRange}`, 14, 36);

  // Summary section
  doc.setFontSize(10);
  doc.setTextColor(17, 17, 17);
  const y = 48;

  // Split summary into two columns if many items
  const midPoint = Math.ceil(data.summary.length / 2);
  data.summary.forEach((item, index) => {
    const isSecondCol = index >= midPoint;
    const itemX = isSecondCol ? 110 : 14;
    const itemY = y + (index % midPoint) * 7;

    doc.setFont('helvetica', 'bold');
    doc.text(`${item.label}:`, itemX, itemY);
    doc.setFont('helvetica', 'normal');
    doc.text(item.value.toString().replace(/₹/g, 'Rs.').trim(), itemX + (isSecondCol ? 40 : 45), itemY);
  });

  const tableHeaders = [data.columns.map(col => col.label)];
  const tableRows = rowsWithTotal.map(row => data.columns.map(col => {
    const val = (row[col.key] ?? '').toString().replace(/₹/g, 'Rs.').trim();
    if (row.isHeader) {
      return {
        content: val,
        styles: { fontStyle: 'bold' as const, fillColor: [248, 249, 250] as [number, number, number], textColor: [17, 17, 17] as [number, number, number] }
      };
    }
    return val;
  }));

  autoTable(doc, {
    startY: y + (midPoint * 7) + 5,
    head: tableHeaders,
    body: tableRows,
    theme: 'grid',
    headStyles: { fillColor: [79, 70, 229], textColor: [255, 255, 255], fontSize: tableFontSize, cellPadding: tableCellPadding, overflow: tableOverflow },
    alternateRowStyles: { fillColor: [250, 250, 250] },
    margin: { top: 30 },
    styles: { fontSize: tableFontSize, cellPadding: tableCellPadding, overflow: tableOverflow },
    didParseCell: (hookData) => {
      if (!hasTotalRow) return;
      if (hookData.section !== 'body') return;
      if (hookData.row.index !== tableRows.length - 1) return;

      hookData.cell.styles.fillColor = [255, 245, 204];
      hookData.cell.styles.textColor = [138, 90, 0];
      hookData.cell.styles.fontStyle = 'bold';
    },
  });

  doc.save(`${filename}.pdf`);
};
