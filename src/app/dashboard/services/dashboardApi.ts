// Dashboard API Service - Integrated with real backend
import { authenticatedFetch } from "@/lib/auth";
import { getStockReviewReport } from "../stock-review/services/stockReviewApi";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, '') || '';

export interface SalesActivity {
  number_of_sales: number;
  purchase_cost: number;
  sales_cost: number;
  total_revenue: number;
}

export interface PaymentDetails {
  cash_amount: number;
  cheque_amount: number;
  upi_amount: number;
  total_amount: number;
}

export interface InventorySummary {
  stock_amount: number;
  stock_sale_amount: number;
  low_stock_items_count: number;
  low_stock_item_percent: number;
  in_stock_percent: number;
}

export interface TopSellingItem {
  product_code: string;
  product_name: string;
  quantity_sold: number;
  total_amount_earned: number;
  sku?: string;
}

export interface GraphDataPoint {
  label: string;
  value: number;
}

export interface GraphData {
  sales_cost_graph: GraphDataPoint[];
  purchase_cost_graph: GraphDataPoint[];
}

export interface DashboardData {
  inventory_summary: InventorySummary;
  payment_details: PaymentDetails;
  sales_activity: SalesActivity;
  graph_data: GraphData;
  top_selling_items: TopSellingItem[];
}

// API Response from backend
export interface DashboardApiResponse {
  totalRevenue: number;
  salesCost: number;
  purchaseCost: number;
  numberOfSales: number;
  paymentStatus: {
    cash: number;
    check: number;
    online: number;
  };
  stockStatus: {
    totalItems: number;
    lowStockItems: number;
    lowStockPercentage: number;
    lowStockItemsList: Array<{
      productId: string;
      productName: string;
      currentStock: number;
      minQty: number;
      reorderPoint: number;
    }>;
  };
  topSellingItems: Array<{
    productId: string;
    itemName: string;
    barcode: string;
    totalQuantity: number;
    totalSaleAmount: number;
    averageSalePrice: number;
  }>;
  stockAmount: number;
  stockSaleAmount: number;
  period: {
    start: string;
    end: string;
  };
}

export interface ApiResponse<T> {
  data: T;
  message: string;
  success: boolean;
}

// Convert filterType from UI to API format
const getFilterTypeForApi = (filter: string): string => {
  const filterMap: Record<string, string> = {
    Today: "today",
    Yesterday: "yesterday",
    "This week": "this-week",
    "This month": "this-month",
    "This year": "this-year",
    Custom: "custom",
  };
  return filterMap[filter] || "this-month";
};

// Transform API response to internal data structure
const transformApiResponse = (
  apiData: DashboardApiResponse,
  stockReviewData?: { totalStockValue: number; totalStockSaleValue: number }
): DashboardData => {
  // Calculate in-stock percentage
  const totalItems = apiData.stockStatus.totalItems;
  const lowStockItems = apiData.stockStatus.lowStockItems;
  const inStockPercent =
    totalItems > 0 ? ((totalItems - lowStockItems) / totalItems) * 100 : 0;

  // Low stock percentage from API (if not provided, calculate it)
  const lowStockPercent =
    apiData.stockStatus.lowStockPercentage > 0
      ? apiData.stockStatus.lowStockPercentage
      : totalItems > 0
      ? (lowStockItems / totalItems) * 100
      : 0;

  // Use stock review API data if available, otherwise fallback to dashboard API data
  const stockAmount = stockReviewData?.totalStockValue ?? apiData.stockAmount;
  const stockSaleAmount = stockReviewData?.totalStockSaleValue ?? apiData.stockSaleAmount;

  return {
    inventory_summary: {
      stock_amount: stockAmount,
      stock_sale_amount: stockSaleAmount,
      low_stock_items_count: apiData.stockStatus.lowStockItems,
      low_stock_item_percent: Math.round(lowStockPercent),
      in_stock_percent: Math.round(inStockPercent),
    },
    payment_details: {
      cash_amount: apiData.paymentStatus.cash,
      cheque_amount: apiData.paymentStatus.check,
      upi_amount: apiData.paymentStatus.online,
      total_amount:
        apiData.paymentStatus.cash +
        apiData.paymentStatus.check +
        apiData.paymentStatus.online,
    },
    sales_activity: {
      number_of_sales: apiData.numberOfSales,
      purchase_cost: apiData.purchaseCost,
      sales_cost: apiData.salesCost,
      total_revenue: apiData.totalRevenue,
    },
    graph_data: {
      // Use dummy data for graphs as they're not in the API response
      sales_cost_graph: generateDummyGraphData(),
      purchase_cost_graph: generateDummyGraphData(),
    },
    top_selling_items: apiData.topSellingItems.map((item) => ({
      product_code: item.barcode,
      product_name: item.itemName,
      quantity_sold: item.totalQuantity,
      total_amount_earned: item.totalSaleAmount,
      sku: item.barcode,
    })),
  };
};

// Generate dummy graph data (placeholder until we have real graph data)
const generateDummyGraphData = (): GraphDataPoint[] => {
  return [
    { label: "Monday", value: Math.random() * 5000 },
    { label: "Tuesday", value: Math.random() * 5000 },
    { label: "Wednesday", value: Math.random() * 5000 },
    { label: "Thursday", value: Math.random() * 5000 },
    { label: "Friday", value: Math.random() * 5000 },
    { label: "Saturday", value: Math.random() * 5000 },
    { label: "Sunday", value: Math.random() * 5000 },
  ];
};

// Simple cache implementation
const cache = new Map<
  string,
  { data: unknown; timestamp: number; ttl: number }
>();

const getCachedData = <T>(key: string): T | null => {
  const cached = cache.get(key);
  if (cached && Date.now() - cached.timestamp < cached.ttl) {
    return cached.data as T;
  }
  return null;
};

const setCachedData = <T>(key: string, data: T, ttl: number = 300000) => {
  // 5 minutes default TTL
  cache.set(key, {
    data,
    timestamp: Date.now(),
    ttl,
  });
};

// Dummy data for fallback
const dummyDashboardData: DashboardData = {
  inventory_summary: {
    stock_amount: 232149738.5,
    stock_sale_amount: 26000,
    low_stock_items_count: 16897,
    low_stock_item_percent: 2,
    in_stock_percent: 75,
  },
  payment_details: {
    cash_amount: 23234.33,
    cheque_amount: 5234.33,
    upi_amount: 6234.33,
    total_amount: 34702.99,
  },
  sales_activity: {
    number_of_sales: 154,
    purchase_cost: 4000011.0,
    sales_cost: 61123231.17,
    total_revenue: 21123231.17,
  },
  graph_data: {
    sales_cost_graph: [
      { label: "Monday", value: 2500 },
      { label: "Tuesday", value: 2700 },
      { label: "Wednesday", value: 3000 },
      { label: "Thursday", value: 2800 },
      { label: "Friday", value: 3200 },
      { label: "Saturday", value: 2900 },
      { label: "Sunday", value: 2600 },
    ],
    purchase_cost_graph: [
      { label: "Monday", value: 1500 },
      { label: "Tuesday", value: 1700 },
      { label: "Wednesday", value: 2000 },
      { label: "Thursday", value: 1800 },
      { label: "Friday", value: 2200 },
      { label: "Saturday", value: 1900 },
      { label: "Sunday", value: 1600 },
    ],
  },
  top_selling_items: [
    {
      product_code: "P-001",
      product_name: "Saree 1 Minute",
      quantity_sold: 5,
      total_amount_earned: 7180,
      sku: "OLD_PRD-06542",
    },
    {
      product_code: "P-002",
      product_name: "Shirt Print",
      quantity_sold: 4,
      total_amount_earned: 5971,
      sku: "OLD_PRD-06543",
    },
    {
      product_code: "P-003",
      product_name: "Saree Nor",
      quantity_sold: 3,
      total_amount_earned: 3180,
      sku: "OLD_PRD-06544",
    },
    {
      product_code: "P-004",
      product_name: "Jogger",
      quantity_sold: 2,
      total_amount_earned: 2856,
      sku: "OLD_PRD-06545",
    },
  ],
};

// API Functions

export const dashboardApi = {
  // Combined dashboard data
  async getDashboardData(
    filter?: string,
    startDate?: string,
    endDate?: string
  ): Promise<ApiResponse<DashboardData>> {
    const cacheKey = `dashboard-${filter || "default"}-${startDate || ""}-${
      endDate || ""
    }`;
    const cached = getCachedData<ApiResponse<DashboardData>>(cacheKey);

    if (cached) {
      return cached;
    }

    try {
      // Build query parameters
      const params = new URLSearchParams();
      const filterType = getFilterTypeForApi(filter || "This month");
      params.append("filterType", filterType);

      if (filterType === "custom" && startDate && endDate) {
        params.append("startDate", startDate);
        params.append("endDate", endDate);
      }

      // Fetch dashboard data and stock review data in parallel
      const [dashboardResponse, stockReviewResponse] = await Promise.allSettled([
        authenticatedFetch(
          `${API_BASE_URL}/dashboard?${params.toString()}`,
          {
            method: "GET",
            headers: {
              accept: "*/*",
            },
          }
        ),
        // Fetch stock review data to get Total Stock Value and Total Stock Sale Value
        getStockReviewReport({ limit: 1 }),
      ]);

      // Handle dashboard API response
      if (dashboardResponse.status === "rejected" || 
          (dashboardResponse.status === "fulfilled" && !dashboardResponse.value.ok)) {
        throw new Error(`Dashboard API error: ${dashboardResponse.status === "fulfilled" ? dashboardResponse.value.status : "failed"}`);
      }

      const apiData: DashboardApiResponse = await (dashboardResponse.value as Response).json();

      // Extract stock review data if available
      let stockReviewData: { totalStockValue: number; totalStockSaleValue: number } | undefined;
      if (stockReviewResponse.status === "fulfilled" && stockReviewResponse.value) {
        stockReviewData = {
          totalStockValue: stockReviewResponse.value.dashboard.totalStockValue,
          totalStockSaleValue: stockReviewResponse.value.dashboard.totalStockSaleValue,
        };
      } else if (stockReviewResponse.status === "rejected") {
        // Log warning but continue with dashboard API data as fallback
        console.warn("Stock review API error:", stockReviewResponse.reason);
      }

      const transformedData = transformApiResponse(apiData, stockReviewData);

      const result = {
        data: transformedData,
        message: "Dashboard data retrieved successfully",
        success: true,
      };

      setCachedData<ApiResponse<DashboardData>>(cacheKey, result, 300000); // 5 minutes cache
      return result;
    } catch (error) {
      console.error("Dashboard API error:", error);

      // Return dummy data as fallback
      return {
        data: dummyDashboardData,
        message: "Using cached data (API unavailable)",
        success: false,
      };
    }
  },

  // Individual section APIs (using the same main endpoint with caching)
  async getSalesActivity(
    filter?: string,
    startDate?: string,
    endDate?: string
  ): Promise<ApiResponse<{ sales_activity: SalesActivity }>> {
    const dashboardData = await this.getDashboardData(
      filter,
      startDate,
      endDate
    );
    return {
      data: { sales_activity: dashboardData.data.sales_activity },
      message: "Sales activity retrieved",
      success: dashboardData.success,
    };
  },

  async getPaymentDetails(
    filter?: string,
    startDate?: string,
    endDate?: string
  ): Promise<ApiResponse<{ payment_details: PaymentDetails }>> {
    const dashboardData = await this.getDashboardData(
      filter,
      startDate,
      endDate
    );
    return {
      data: { payment_details: dashboardData.data.payment_details },
      message: "Payment details retrieved",
      success: dashboardData.success,
    };
  },

  async getInventorySummary(): Promise<
    ApiResponse<{ inventory_summary: InventorySummary }>
  > {
    const dashboardData = await this.getDashboardData();
    return {
      data: { inventory_summary: dashboardData.data.inventory_summary },
      message: "Inventory summary retrieved",
      success: dashboardData.success,
    };
  },

  async getTopSellingItems(
    filter?: string,
    startDate?: string,
    endDate?: string
  ): Promise<ApiResponse<{ top_selling_items: TopSellingItem[] }>> {
    const dashboardData = await this.getDashboardData(
      filter,
      startDate,
      endDate
    );
    return {
      data: { top_selling_items: dashboardData.data.top_selling_items },
      message: "Top selling items retrieved",
      success: dashboardData.success,
    };
  },

  async getGraphData(
    filter?: string,
    startDate?: string,
    endDate?: string
  ): Promise<ApiResponse<{ graph_data: GraphData }>> {
    const dashboardData = await this.getDashboardData(
      filter,
      startDate,
      endDate
    );
    return {
      data: { graph_data: dashboardData.data.graph_data },
      message: "Graph data retrieved",
      success: dashboardData.success,
    };
  },
};

// Utility function to format numbers
export const formatNumber = (num: number | undefined | null): string => {
  // Handle null, undefined, or NaN
  if (num === null || num === undefined || isNaN(num)) {
    return "₹0";
  }

  if (num >= 10000000) {
    // 1 crore
    return `₹${(num / 10000000).toFixed(1)}Cr`;
  } else if (num >= 100000) {
    // 1 lakh
    return `₹${(num / 100000).toFixed(1)}L`;
  } else if (num >= 1000) {
    // 1 thousand
    return `₹${(num / 1000).toFixed(1)}K`;
  } else {
    return `₹${num.toLocaleString("en-IN")}`;
  }
};
