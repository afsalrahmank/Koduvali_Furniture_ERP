import JsBarcode from "jsbarcode";
import type { BarcodePrintSettings } from "@/app/dashboard/settings/barcode-options/services/barcodePrintSettingsApi";
import type { BarcodeSettingsUpdateRequest } from "@/app/dashboard/settings/barcode-options/services/barcodeSettingsApi";

/**
 * One sticker layout, shared by the printout, the print preview and the
 * previews in Settings > Barcode Options, so all of them always match.
 */

export type StickerDims = Required<BarcodePrintSettings>;

export const DEFAULT_STICKER_DIMS: StickerDims = {
  labelWidth: 38,
  labelHeight: 20,
  stickersPerRow: 2,
  pageWidth: 85,
  fontSize: 9,
  fontSizeMin: 7,
  fontSizeMode: "dynamic",
  barcodeNumberSize: 0,
  marginTop: 0,
  marginBottom: 0,
  marginLeft: 0,
  marginRight: 0,
  horizontalGap: 0,
  verticalGap: 0,
  orientation: "single",
  leftMarginTop: 0,
  leftMarginBottom: 0,
  leftMarginLeft: 0,
  leftMarginRight: 0,
  rightMarginTop: 0,
  rightMarginBottom: 0,
  rightMarginLeft: 0,
  rightMarginRight: 0,
};

/** Saved print settings over the defaults; fields that were never saved keep the default. */
export function resolveStickerDims(saved: BarcodePrintSettings | null | undefined): StickerDims {
  const known = Object.entries(saved || {}).filter(([key, value]) => key in DEFAULT_STICKER_DIMS && value != null);
  return { ...DEFAULT_STICKER_DIMS, ...Object.fromEntries(known) };
}

export interface StickerItem {
  itemName?: string;
  productCode?: string;
  category?: string;
  barcode?: string;
  quantity?: number;
  salePrice?: number;
  purchaseCost?: number;
  pRate?: number;
  rate?: number;
}

const PX_PER_MM = 96 / 25.4;
/** One dot of a 203 dpi label printer. Bars that are whole dots wide print sharp and scan reliably. */
const DOT_MM = 0.125;
/** Kept clear inside the sticker edge, on top of the margins from settings. */
const EDGE_MM = 1;
const ROW_GAP_PX = 2;
const MIN_BAR_HEIGHT_PX = 5 * PX_PER_MM;
const NUMBER_SPACING_EM = 0.04;
const NUMBER_LINE_HEIGHT = 0.85;
/** Installed on every computer, so the print never waits for (or loses) a web font. */
const FONT = "Arial, Helvetica, sans-serif";

const escapeHtml = (text: string) =>
  text.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string);

let measureCtx: CanvasRenderingContext2D | null = null;
/** Width of bold text, as a multiple of its font size. */
function widthInEm(text: string): number {
  measureCtx ??= typeof document === "undefined" ? null : document.createElement("canvas").getContext("2d");
  if (!measureCtx) return text.length * 0.7;
  measureCtx.font = `bold 100px ${FONT}`;
  return measureCtx.measureText(text).width / 100;
}

interface TextCell {
  text: string;
  size: number;
  min: number;
  align: "left" | "center" | "right";
}

interface TextRow {
  cells: TextCell[];
}

/** Shrinks a row's text (not below each cell's minimum) until the row fits the width. */
function fitRow(cells: (TextCell | null)[], width: number): TextRow | null {
  const used = cells.filter((c): c is TextCell => !!c && !!c.text);
  if (!used.length) return null;
  const free = width - (used.length - 1) * 4;
  const needed = used.reduce((sum, c) => sum + widthInEm(c.text) * c.size, 0);
  const scale = Math.min(1, (free / needed) * 0.99);
  return { cells: used.map((c) => ({ ...c, size: Math.max(Math.min(c.min, c.size), c.size * scale) })) };
}

const rowHeight = (row: TextRow) => Math.max(...row.cells.map((c) => c.size));

function rowHtml(row: TextRow, scale: number): string {
  const single = row.cells.length === 1;
  const cells = row.cells
    .map((c) => `<div style="${single ? "flex:1 1 0;" : ""}min-width:0;font-size:${(c.size * scale).toFixed(2)}px;text-align:${c.align};white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(c.text)}</div>`)
    .join("");
  return `<div style="flex:none;width:100%;display:flex;justify-content:space-between;align-items:center;gap:4px;line-height:1.1;">${cells}</div>`;
}

/** Code 128 bars as an SVG that fills the given height. Null when the value can't be encoded. */
function barsHtml(value: string, widthPx: number, heightPx: number): string | null {
  if (!value || value === "Manual Entry") return null;
  const out: { encodings?: { data: string }[] } = {};
  try {
    JsBarcode(out, value, { format: "CODE128" });
  } catch {
    return null;
  }
  const bits = (out.encodings || []).map((e) => e.data).join("");
  if (!bits) return null;

  // Scanners need 10 blank modules on each side of the bars.
  const fitMm = widthPx / PX_PER_MM / (bits.length + 20);
  const moduleMm = fitMm >= DOT_MM * 2 ? Math.floor(fitMm / DOT_MM + 1e-6) * DOT_MM : fitMm;
  const rects = [...bits.matchAll(/1+/g)].map((m) => `<rect x="${m.index}" y="0" width="${m[0].length}" height="1"/>`).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${bits.length} 1" preserveAspectRatio="none" shape-rendering="crispEdges" fill="#000" style="display:block;flex:none;width:${(bits.length * moduleMm).toFixed(3)}mm;height:${heightPx.toFixed(2)}px;">${rects}</svg>`;
}

function numberSize(value: string, dims: StickerDims, widthPx: number): number {
  const wanted = dims.barcodeNumberSize > 0 ? dims.barcodeNumberSize : dims.fontSize * 2.4;
  return Math.min(wanted, (widthPx / (widthInEm(value) + value.length * NUMBER_SPACING_EM)) * 0.99);
}

const numberHtml = (value: string, size: number) =>
  `<div class="barcode-number" style="flex:none;font-size:${size.toFixed(2)}px;line-height:${NUMBER_LINE_HEIGHT};letter-spacing:${NUMBER_SPACING_EM}em;margin-right:-${NUMBER_SPACING_EM}em;white-space:nowrap;">${escapeHtml(value)}</div>`;

/** Stacks text, bars and number in a box. The bars take the space left over; text shrinks only if the bars would get too short to scan. */
function stackHtml(above: TextRow[], value: string | null, below: TextRow[], dims: StickerDims, width: number, height: number): string {
  const number = value ? numberSize(value, dims, width) : 0;
  const hasBars = !!value && barsHtml(value, width, 1) !== null;
  const count = above.length + below.length + (value ? 1 : 0) + (hasBars ? 1 : 0);
  const free = height - Math.max(0, count - 1) * ROW_GAP_PX;
  const textHeight = [...above, ...below].reduce((sum, r) => sum + rowHeight(r) * 1.1, 0) + number * NUMBER_LINE_HEIGHT;
  const scale = textHeight > 0 ? Math.min(1, Math.max(0.2, (free - (hasBars ? MIN_BAR_HEIGHT_PX : 0)) / textHeight)) : 1;
  const barHeight = Math.max(8, free - textHeight * scale);

  return [
    ...above.map((r) => rowHtml(r, scale)),
    hasBars && value ? barsHtml(value, width, barHeight) : "",
    value ? numberHtml(value, number * scale) : "",
    ...below.map((r) => rowHtml(r, scale)),
  ].join("");
}

function columnValue(column: string, item: StickerItem, storeName: string): string {
  switch (column) {
    case "Company Name": return storeName;
    case "Product Name": return item.itemName || "";
    case "Product Code": return item.productCode || "";
    case "Category": return item.category || "";
    case "Price": return `₹${item.salePrice?.toFixed(2) || "0.00"}`;
    case "Cost": return `₹${item.purchaseCost?.toFixed(2) || "0.00"}`;
    case "Stock": return item.quantity?.toString() || "0";
    case "Barcode": return item.barcode || "";
    default: return column;
  }
}

function costCode(item: StickerItem, settings: BarcodeSettingsUpdateRequest | null): string {
  if (!settings?.ifBillCodeCost) return "";
  const letters: Record<string, string> = settings.billCodeProperties || {};
  const price =
    settings.applicableTo === "cost" ? item.purchaseCost
    : settings.applicableTo === "srate" ? item.salePrice
    : item.pRate || item.rate;
  return [...String(Math.round(price || 0))].map((digit) => letters[digit] || digit).join("");
}

/** HTML for one sticker, exactly labelWidth × labelHeight mm. */
export function stickerHtml(
  item: StickerItem,
  barcode: string,
  settings: BarcodeSettingsUpdateRequest | null,
  dims: StickerDims,
  storeName: string
): string {
  const base = dims.fontSize;
  const min = dims.fontSizeMode === "fixed" ? base : Math.min(dims.fontSizeMin, base);

  // Titles 1-7: text from the chosen column, size from settings or based on the base font.
  const title = (n: 1 | 2 | 3 | 4 | 5 | 6 | 7, extra: number, align: TextCell["align"]): TextCell | null => {
    const config = settings?.barcodeTitles?.find((t) => t[`ifTitle${n}`]);
    const column = config?.[`title${n}`];
    if (!config || !column) return null;
    const text = columnValue(column, item, storeName).trim();
    const isMoney = column === "Price" || column === "Cost";
    return {
      text: isMoney ? text : text.toUpperCase(),
      size: Number(config[`size${n}`]) || base + extra,
      // A price must never be cut short, so it may shrink further than other text.
      min: isMoney ? 5 : min,
      align,
    };
  };
  const cost = (): TextCell => ({ text: costCode(item, settings), size: base + 5, min: 5, align: "left" });

  const pad = (sides: number[], edge: number) => sides.map((mm) => Math.max(0, mm + edge));
  const [top, right, bottom, left] = pad([dims.marginTop, dims.marginRight, dims.marginBottom, dims.marginLeft], EDGE_MM);
  const width = Math.max(5, dims.labelWidth - left - right);
  const height = Math.max(5, dims.labelHeight - top - bottom);
  const box = `width:${dims.labelWidth}mm;height:${dims.labelHeight}mm;padding:${top}mm ${right}mm ${bottom}mm ${left}mm;box-sizing:border-box;overflow:hidden;flex:none;display:flex;background:#fff;color:#000;font-family:${FONT};font-weight:bold;`;
  const column = `display:flex;flex-direction:column;align-items:center;justify-content:center;gap:${ROW_GAP_PX}px;`;
  const rows = (list: (TextRow | null)[]) => list.filter((r): r is TextRow => !!r);

  if (dims.orientation === "double") {
    const half = width / 2;
    const l = pad([dims.leftMarginTop, dims.leftMarginRight, dims.leftMarginBottom, dims.leftMarginLeft], 0);
    const r = pad([dims.rightMarginTop, dims.rightMarginRight, dims.rightMarginBottom, dims.rightMarginLeft], 0);
    const inner = (m: number[], gutter: number) => ({
      w: Math.max(3, half - m[1] - m[3] - gutter) * PX_PER_MM,
      h: Math.max(3, height - m[0] - m[2]) * PX_PER_MM,
    });
    const li = inner(l, 0.5);
    const ri = inner(r, 0);
    const texts = rows(
      [title(1, 6, "left"), cost(), title(6, 2, "left"), title(7, 1, "left"), title(5, 2, "left"), title(2, 5, "left"), title(3, 4, "left"), title(4, 3, "left")]
        .map((cell) => fitRow([cell], li.w))
    );
    const cell = (m: number[], extraRight: number) =>
      `width:${half}mm;height:100%;box-sizing:border-box;overflow:hidden;flex:none;padding:${m[0]}mm ${m[1] + extraRight}mm ${m[2]}mm ${m[3]}mm;${column}`;
    return `<div class="sticker" style="${box}"><div style="${cell(l, 0.5)}">${stackHtml(texts, null, [], dims, li.w, li.h)}</div><div style="${cell(r, 0)}">${stackHtml([], barcode, [], dims, ri.w, ri.h)}</div></div>`;
  }

  const w = width * PX_PER_MM;
  const above = rows([
    fitRow([title(1, 6, "center")], w),
    fitRow([title(2, 5, "left"), title(3, 4, "right") || title(4, 3, "right")], w),
  ]);
  const below = rows([
    fitRow([cost(), title(6, 2, "center"), title(7, 1, "right")], w),
    fitRow([title(5, 2, "center")], w),
  ]);
  return `<div class="sticker" style="${box}${column}">${stackHtml(above, barcode, below, dims, w, height * PX_PER_MM)}</div>`;
}

/** Where stickers sit across the page, in mm. A gap of 0 means automatic: the spare width is shared evenly between and beside the stickers. */
export function rowLayout(dims: StickerDims): { perRow: number; gap: number; side: number } {
  const perRow = Math.max(1, Math.floor(dims.stickersPerRow));
  const spare = Math.max(0, dims.pageWidth - dims.labelWidth * perRow);
  const gap = dims.horizontalGap > 0 ? dims.horizontalGap : spare / (perRow + 1);
  return { perRow, gap, side: Math.max(0, (spare - gap * (perRow - 1)) / 2) };
}

/** Wider than any label roll: stickers on a sheet such as A4, where many rows share a page. */
const SHEET_WIDTH_MM = 150;

/** Complete document to print. On a label roll each row is its own page, so rows can't drift off the stickers. */
export function stickerPrintDocument(stickers: string[], dims: StickerDims): string {
  const { perRow, gap, side } = rowLayout(dims);
  const isSheet = dims.pageWidth >= SHEET_WIDTH_MM;
  const rows: string[] = [];
  for (let i = 0; i < stickers.length; i += perRow) {
    rows.push(`<div class="row">${stickers.slice(i, i + perRow).join("")}</div>`);
  }
  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<title>Print Barcodes</title>
<style>
@page { ${isSheet ? "" : `size: ${dims.pageWidth}mm ${dims.labelHeight + dims.verticalGap}mm;`} margin: 0; }
* { margin: 0; padding: 0; box-sizing: border-box; }
html, body { width: ${dims.pageWidth}mm; background: #fff; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
.row { display: flex; gap: ${gap}mm; padding-left: ${side}mm; height: ${dims.labelHeight}mm; overflow: hidden; break-inside: avoid; ${isSheet ? `margin-bottom: ${dims.verticalGap}mm;` : ""} }
${isSheet ? "" : ".row + .row { break-before: page; }"}
</style>
</head>
<body>${rows.join("")}</body>
</html>`;
}
