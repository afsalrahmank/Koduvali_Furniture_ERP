import { authenticatedFetch } from "@/lib/auth";
import { ProductApiResponse } from "./productApi";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, "") || "";

export interface BarcodeSearchResult {
  id: string;
  barcode: string;
  productId: string;
  product: ProductApiResponse | null;
  storeId: string;
  createdAt: string;
}

export interface BarcodeSearchResponse {
  results: BarcodeSearchResult[];
}

/**
 * Search barcodes endpoint
 * Example: GET /inventory/barcodes/search?q=TEST
 */
export async function searchBarcodes(
  q?: string
): Promise<BarcodeSearchResult[]> {
  try {
    const params = new URLSearchParams();
    if (q && q.trim()) params.append("q", q.trim());

    const url = `${API_BASE_URL}/inventory/barcodes/search?${params.toString()}`;

    const res = await authenticatedFetch(url, {
      method: "GET",
      headers: { "Content-Type": "application/json" },
    });

    if (!res.ok) {
      if (res.status === 401) throw new Error("Unauthorized");
      throw new Error(`Barcode search failed: ${res.statusText}`);
    }

    const data = await res.json();
    // API returns array; normalize to expected shape
    return Array.isArray(data)
      ? (data as BarcodeSearchResult[])
      : data.results || [];
  } catch (err) {
    console.error("Error searching barcodes", err);
    throw err;
  }
}
