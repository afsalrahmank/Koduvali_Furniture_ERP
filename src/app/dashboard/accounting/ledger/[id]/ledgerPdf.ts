import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

export interface LedgerPdfLine {
    entryDate: string;
    entryNumber: string;
    narration: string;
    contactName: string | null;
    sourceNumber: string | null;
    debitAmount: number;
    creditAmount: number;
    runningBalance: number;
    isDebit: boolean;
}

export interface LedgerPdfData {
    storeName: string;
    accountName: string;
    accountCode: string;
    accountType?: string;
    parentName?: string | null;
    startDate: string;
    endDate: string;
    opening: { amount: number; isDebit: boolean };
    closing: { amount: number; isDebit: boolean };
    totalDebit: number;
    totalCredit: number;
    lines: LedgerPdfLine[];
}

// Built-in PDF fonts have no ₹ glyph, so amounts use "Rs."
const amt = (n: number) =>
    Math.abs(Number(n) || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const bal = (n: number, isDebit: boolean) => `${amt(n)} ${isDebit ? 'Dr' : 'Cr'}`;
const day = (s: string) => {
    const d = new Date(s.length === 10 ? s + 'T00:00:00' : s);
    return isNaN(d.getTime()) ? s : d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
};

const INDIGO: [number, number, number] = [79, 70, 229];
const SLATE: [number, number, number] = [15, 23, 42];
const MUTED: [number, number, number] = [100, 116, 139];

export function downloadLedgerPdf(data: LedgerPdfData) {
    const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
    const pageW = doc.internal.pageSize.getWidth();
    const M = 36;

    // Header
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(15);
    doc.setTextColor(...SLATE);
    doc.text(data.storeName, M, 44);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(...MUTED);
    doc.text('Ledger Statement', M, 60);

    doc.setFontSize(9);
    doc.text(`Period: ${day(data.startDate)} to ${day(data.endDate)}`, pageW - M, 44, { align: 'right' });
    doc.text(`Generated: ${new Date().toLocaleString('en-IN')}`, pageW - M, 58, { align: 'right' });

    doc.setDrawColor(226, 232, 240);
    doc.line(M, 72, pageW - M, 72);

    // Account block
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(...SLATE);
    doc.text(data.accountName, M, 94);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(...MUTED);
    const meta = [
        `Code ${data.accountCode}`,
        data.accountType ? data.accountType.charAt(0) + data.accountType.slice(1).toLowerCase() : '',
        data.parentName ? `Sub-account of ${data.parentName}` : '',
    ].filter(Boolean).join('   ·   ');
    doc.text(meta, M, 109);

    // Summary boxes
    const boxes = [
        { label: 'Opening Balance', value: `Rs. ${bal(data.opening.amount, data.opening.isDebit)}` },
        { label: 'Total Debits', value: `Rs. ${amt(data.totalDebit)}` },
        { label: 'Total Credits', value: `Rs. ${amt(data.totalCredit)}` },
        { label: 'Closing Balance', value: `Rs. ${bal(data.closing.amount, data.closing.isDebit)}` },
    ];
    const gap = 8;
    const bw = (pageW - M * 2 - gap * 3) / 4;
    boxes.forEach((b, i) => {
        const x = M + i * (bw + gap);
        doc.setFillColor(i === 3 ? 238 : 248, i === 3 ? 242 : 250, i === 3 ? 255 : 252);
        doc.roundedRect(x, 122, bw, 46, 6, 6, 'F');
        doc.setFontSize(8);
        doc.setTextColor(...MUTED);
        doc.text(b.label, x + 10, 138);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(10);
        doc.setTextColor(...(i === 3 ? INDIGO : SLATE));
        doc.text(b.value, x + 10, 156);
        doc.setFont('helvetica', 'normal');
    });

    // Table
    const body: (string | { content: string; styles?: Record<string, unknown> })[][] = [
        [
            '—', '—',
            { content: 'Opening Balance b/f', styles: { fontStyle: 'bold' } },
            '', '', '',
            { content: bal(data.opening.amount, data.opening.isDebit), styles: { fontStyle: 'bold' } },
        ],
        ...data.lines.map((l) => [
            day(l.entryDate),
            l.entryNumber,
            l.contactName ? `${l.narration}\n${l.contactName}` : l.narration,
            l.sourceNumber || '',
            l.debitAmount ? amt(l.debitAmount) : '—',
            l.creditAmount ? amt(l.creditAmount) : '—',
            bal(l.runningBalance, l.isDebit),
        ]),
    ];

    autoTable(doc, {
        startY: 184,
        margin: { left: M, right: M },
        head: [['Date', 'Entry #', 'Narration', 'Source', 'Debit (Rs.)', 'Credit (Rs.)', 'Balance (Rs.)']],
        body,
        foot: [[
            { content: `Total (${data.lines.length} transactions)`, colSpan: 4 },
            amt(data.totalDebit),
            amt(data.totalCredit),
            bal(data.closing.amount, data.closing.isDebit),
        ]],
        theme: 'plain',
        styles: { font: 'helvetica', fontSize: 8, textColor: SLATE, cellPadding: { top: 5, bottom: 5, left: 4, right: 4 }, overflow: 'linebreak' },
        headStyles: { fillColor: [248, 250, 252], textColor: MUTED, fontStyle: 'bold', fontSize: 7.5 },
        footStyles: { fillColor: [238, 242, 255], textColor: SLATE, fontStyle: 'bold' },
        columnStyles: {
            0: { cellWidth: 62 },
            1: { cellWidth: 62 },
            2: { cellWidth: 'auto' },
            3: { cellWidth: 58 },
            4: { cellWidth: 66, halign: 'right' },
            5: { cellWidth: 66, halign: 'right' },
            6: { cellWidth: 82, halign: 'right' },
        },
        didParseCell: (h) => {
            if (h.section === 'foot' && h.column.index >= 4) h.cell.styles.halign = 'right';
            if (h.section === 'head' && h.column.index >= 4) h.cell.styles.halign = 'right';
            if (h.section === 'body' && h.row.index > 0) {
                if (h.column.index === 4 && h.cell.raw !== '—') h.cell.styles.textColor = [37, 99, 235];
                if (h.column.index === 5 && h.cell.raw !== '—') h.cell.styles.textColor = [220, 38, 38];
            }
        },
        willDrawCell: (h) => {
            if (h.section === 'body') {
                doc.setDrawColor(241, 245, 249);
                doc.line(h.cell.x, h.cell.y + h.cell.height, h.cell.x + h.cell.width, h.cell.y + h.cell.height);
            }
        },
    });

    // Page numbers
    const pages = doc.getNumberOfPages();
    for (let i = 1; i <= pages; i++) {
        doc.setPage(i);
        doc.setFontSize(8);
        doc.setTextColor(...MUTED);
        doc.text(`${data.accountName} · Page ${i} of ${pages}`, pageW / 2, doc.internal.pageSize.getHeight() - 18, { align: 'center' });
    }

    const safe = data.accountName.replace(/[^a-z0-9]+/gi, '_').replace(/^_|_$/g, '');
    doc.save(`Ledger_${safe}_${data.startDate}_to_${data.endDate}.pdf`);
}
