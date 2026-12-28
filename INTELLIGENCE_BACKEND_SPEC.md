# Intelligence Module — Backend API Specification

---

## 1. Global Conventions

### Base URL
```
https://api.aibillo.in/v1
```

### Authentication — required on every request
```
Authorization: Bearer <jwt_token>
```
The JWT payload carries `currentStoreId` (the tenant identifier). The backend **always** derives the store from the JWT — it never trusts a client-supplied `shop_id`. If a `shop_id` query param is sent, the backend silently ignores it and uses `request.user.currentStoreId` from the verified token. This matches the existing architecture of every other module.

### Common Request Headers
```
Authorization: Bearer <jwt_token>
Content-Type: application/json
Accept: application/json
```

### Common Query Parameters (sent on every intelligence endpoint)

| Param        | Type   | Required | Allowed values                                          | Description                              |
|-------------|--------|----------|---------------------------------------------------------|------------------------------------------|
| `shop_id`   | string | No       | UUID                                                    | Accepted but ignored — storeId comes from JWT |
| `filter`    | string | Yes      | `today \| week \| month \| quarter \| year \| custom`   | Date range mode                          |
| `start_date`| string | Cond.    | `YYYY-MM-DD`                                            | Required only when `filter=custom`       |
| `end_date`  | string | Cond.    | `YYYY-MM-DD`                                            | Required only when `filter=custom`, must be ≥ `start_date` |

### Time-Scale Factor (how the backend should interpret `filter`)
The backend aggregates from the `intelligence_daily_snapshot` table (see §7) — pre-computed nightly.
The frontend does **not** re-scale server responses — it expects pre-aggregated values for the selected period.

| `filter`   | Window                          |
|------------|---------------------------------|
| `today`    | current calendar day            |
| `week`     | last 7 days                     |
| `month`    | current calendar month          |
| `quarter`  | last 90 days                    |
| `year`     | last 365 days                   |
| `custom`   | `start_date` → `end_date`       |

### Monetary values
All amounts are in **Indian Rupees (₹)**, stored and returned as **integers** (no decimals).

### Standard Error Response
```json
{
  "error": "error_code",
  "message": "Human-readable description",
  "status": 400
}
```

| HTTP Status | `error` code           | When                                      |
|-------------|------------------------|-------------------------------------------|
| 400         | `invalid_filter`       | `filter` param missing or not in allowed list |
| 400         | `missing_date_range`   | `filter=custom` but `start_date`/`end_date` missing |
| 400         | `invalid_date_range`   | `end_date` before `start_date`            |
| 401         | `unauthorized`         | Missing or expired JWT                    |
| 403         | `forbidden`            | JWT `shop_id` does not match resource     |
| 404         | `not_found`            | Resource ID not found                     |
| 500         | `server_error`         | Unexpected server error                   |

---

## 2. Sales & Customer Intelligence

**Base path:** `/api/intelligence/sales`

Tracks customer behaviour — who buys, how much, how often, and return patterns.

---

### 2.1 `GET /api/intelligence/sales/customers`

Returns the filtered, searchable customer list used for the leaderboard table,
scatter chart, returns table, and tier-spend line chart.

#### Request

**Headers:**
```
Authorization: Bearer <token>
```

**Query Parameters:**

| Param      | Type   | Required | Allowed / Format                        | Description                                      |
|-----------|--------|----------|-----------------------------------------|--------------------------------------------------|
| `shop_id` | string | Yes      | UUID                                    | —                                                |
| `filter`  | string | Yes      | `today\|week\|month\|quarter\|year\|custom` | —                                           |
| `start_date` | string | Cond. | `YYYY-MM-DD`                           | Only when `filter=custom`                        |
| `end_date`   | string | Cond. | `YYYY-MM-DD`                           | Only when `filter=custom`                        |
| `q`       | string | No       | Free text, max 100 chars               | Case-insensitive search on name, tier, status    |
| `tier`    | string | No       | `VIP\|Gold\|Silver\|Regular`            | Filter to exact tier                             |
| `status`  | string | No       | `Active\|At Risk`                       | Filter to exact status                           |
| `page`    | int    | No       | min 1, default 1                        | Pagination page number                           |
| `limit`   | int    | No       | 1–100, default 50                       | Records per page                                 |

**Example Request:**
```
GET /api/intelligence/sales/customers?shop_id=abc-123&filter=month&q=rahul&tier=VIP
Authorization: Bearer eyJhb...
```

#### Response `200 OK`

```json
{
  "filter": "month",
  "period": {
    "start": "2026-06-01",
    "end": "2026-06-15"
  },
  "total_count": 8,
  "page": 1,
  "limit": 50,
  "customers": [
    {
      "id": "cust-uuid-001",
      "name": "Rahul Sharma",
      "tier": "VIP",
      "orders_done": 42,
      "total_qty": 120,
      "total_spent": 182000,
      "avg_ticket_size": 4333,
      "returns_count": 2,
      "times_returned": 2,
      "return_rate_pct": 1.7,
      "return_risk": "Low",
      "status": "Active",
      "monthly_spent": [30000, 40000, 50000, 62000]
    },
    {
      "id": "cust-uuid-002",
      "name": "Anita Desai",
      "tier": "Gold",
      "orders_done": 28,
      "total_qty": 85,
      "total_spent": 98000,
      "avg_ticket_size": 3500,
      "returns_count": 1,
      "times_returned": 1,
      "return_rate_pct": 1.2,
      "return_risk": "Low",
      "status": "Active",
      "monthly_spent": [15000, 22000, 28000, 33000]
    },
    {
      "id": "cust-uuid-003",
      "name": "Vikram Malhotra",
      "tier": "Gold",
      "orders_done": 25,
      "total_qty": 150,
      "total_spent": 112000,
      "avg_ticket_size": 4480,
      "returns_count": 6,
      "times_returned": 4,
      "return_rate_pct": 4.0,
      "return_risk": "Medium",
      "status": "Active",
      "monthly_spent": [20000, 25000, 32000, 35000]
    },
    {
      "id": "cust-uuid-004",
      "name": "Priya Patel",
      "tier": "Regular",
      "orders_done": 12,
      "total_qty": 30,
      "total_spent": 35000,
      "avg_ticket_size": 2916,
      "returns_count": 0,
      "times_returned": 0,
      "return_rate_pct": 0.0,
      "return_risk": "Low",
      "status": "Active",
      "monthly_spent": [5000, 8000, 10000, 12000]
    },
    {
      "id": "cust-uuid-005",
      "name": "Amit Kumar",
      "tier": "Regular",
      "orders_done": 18,
      "total_qty": 90,
      "total_spent": 54000,
      "avg_ticket_size": 3000,
      "returns_count": 8,
      "times_returned": 5,
      "return_rate_pct": 8.9,
      "return_risk": "Medium",
      "status": "Active",
      "monthly_spent": [10000, 12000, 15000, 17000]
    },
    {
      "id": "cust-uuid-006",
      "name": "Rajesh Varma",
      "tier": "Silver",
      "orders_done": 9,
      "total_qty": 45,
      "total_spent": 38000,
      "avg_ticket_size": 4222,
      "returns_count": 1,
      "times_returned": 1,
      "return_rate_pct": 2.2,
      "return_risk": "Low",
      "status": "Active",
      "monthly_spent": [6000, 9000, 11000, 12000]
    },
    {
      "id": "cust-uuid-007",
      "name": "Sangeeta Shah",
      "tier": "VIP",
      "orders_done": 35,
      "total_qty": 110,
      "total_spent": 142000,
      "avg_ticket_size": 4057,
      "returns_count": 3,
      "times_returned": 3,
      "return_rate_pct": 2.7,
      "return_risk": "Low",
      "status": "Active",
      "monthly_spent": [25000, 32000, 40000, 45000]
    },
    {
      "id": "cust-uuid-008",
      "name": "John Doe",
      "tier": "Regular",
      "orders_done": 5,
      "total_qty": 80,
      "total_spent": 24000,
      "avg_ticket_size": 4800,
      "returns_count": 12,
      "times_returned": 3,
      "return_rate_pct": 15.0,
      "return_risk": "High",
      "status": "At Risk",
      "monthly_spent": [4000, 5000, 7000, 8000]
    }
  ]
}
```

**Response field descriptions:**

| Field                | Type     | Description                                                  |
|---------------------|----------|--------------------------------------------------------------|
| `filter`            | string   | Echo of the requested filter                                 |
| `period.start`      | string   | Actual start date resolved for the filter                    |
| `period.end`        | string   | Actual end date resolved for the filter                      |
| `total_count`       | int      | Total matching customers (before pagination)                 |
| `id`                | string   | Customer UUID                                                |
| `name`              | string   | Full customer name                                           |
| `tier`              | string   | `VIP \| Gold \| Silver \| Regular`                           |
| `orders_done`       | int      | Number of invoices in the period                             |
| `total_qty`         | int      | Total items purchased in the period                          |
| `total_spent`       | int      | Total amount spent (₹) in the period                         |
| `avg_ticket_size`   | int      | `total_spent / orders_done`                                  |
| `returns_count`     | int      | Total items returned in the period                           |
| `times_returned`    | int      | Number of separate return events                             |
| `return_rate_pct`   | float    | `(returns_count / total_qty) * 100`                          |
| `return_risk`       | string   | `Low \| Medium \| High` (see thresholds in §6.2)             |
| `status`            | string   | `Active \| At Risk`                                          |
| `monthly_spent`     | int[4]   | Spend for each of the last 4 months (oldest → newest)        |

#### Error Responses

| Status | `error`                | Condition                        |
|--------|------------------------|----------------------------------|
| 400    | `invalid_filter`       | `filter` param is missing/wrong  |
| 400    | `missing_date_range`   | `filter=custom` without dates    |
| 401    | `unauthorized`         | Bad/expired token                |

---

### 2.2 `GET /api/intelligence/sales/kpis`

Returns pre-computed summary KPIs for the 4 KPI cards at the top of the dashboard.

#### Request

**Headers:**
```
Authorization: Bearer <token>
```

**Query Parameters:**

| Param      | Type   | Required | Description        |
|-----------|--------|----------|--------------------|
| `shop_id` | string | Yes      | Tenant UUID        |
| `filter`  | string | Yes      | Date range mode    |
| `start_date` | string | Cond. | Custom range start |
| `end_date`   | string | Cond. | Custom range end   |
| `q`       | string | No       | Same search filter as customer list (KPIs must reflect the search scope) |
| `tier`    | string | No       | Same tier filter   |
| `status`  | string | No       | Same status filter |

**Example Request:**
```
GET /api/intelligence/sales/kpis?shop_id=abc-123&filter=month
Authorization: Bearer eyJhb...
```

#### Response `200 OK`

```json
{
  "filter": "month",
  "period": {
    "start": "2026-06-01",
    "end": "2026-06-15"
  },
  "top_spender": {
    "customer_id": "cust-uuid-001",
    "name": "Rahul Sharma",
    "total_spent": 182000
  },
  "returning_customers_pct": 44,
  "repeat_buyer_count": 4,
  "avg_order_value": 4333,
  "total_orders": 169,
  "product_return_rate_pct": 5.2,
  "total_items_returned": 33
}
```

**Response field descriptions:**

| Field                     | Type   | Description                                                      |
|--------------------------|--------|------------------------------------------------------------------|
| `top_spender.customer_id`| string | UUID of the top-spending customer                                |
| `top_spender.name`       | string | Name of the top-spending customer                                |
| `top_spender.total_spent`| int    | Amount spent by the top spender (₹)                              |
| `returning_customers_pct`| int    | % of customers who have bought more than once                    |
| `repeat_buyer_count`     | int    | Absolute count of repeat buyers                                  |
| `avg_order_value`        | int    | `total_revenue / total_orders` across all customers              |
| `total_orders`           | int    | Sum of all orders across all matched customers                   |
| `product_return_rate_pct`| float  | `(total_items_returned / (total_orders * avg_items_per_order)) * 100` |
| `total_items_returned`   | int    | Sum of all returned items across matched customers               |

---

### 2.3 `GET /api/intelligence/sales/insights`

Returns 3 natural-language insight strings generated from live data using server-side templates.
No external AI service is used — strings are built by filling named slots in fixed templates with real aggregated values (see §5.7).

#### Request

**Headers:**
```
Authorization: Bearer <token>
```

**Query Parameters:**

| Param      | Type   | Required | Description                                |
|-----------|--------|----------|--------------------------------------------|
| `shop_id` | string | Yes      | Tenant UUID                                |
| `filter`  | string | Yes      | Date range mode                            |
| `start_date` | string | Cond. | Custom range start                         |
| `end_date`   | string | Cond. | Custom range end                           |
| `q`       | string | No       | Same search scope as customer list         |
| `tier`    | string | No       | Same tier filter                           |

**Example Request:**
```
GET /api/intelligence/sales/insights?shop_id=abc-123&filter=month
Authorization: Bearer eyJhb...
```

#### Response `200 OK`

```json
{
  "filter": "month",
  "insights": [
    {
      "type": "top_spender",
      "color": "rose",
      "text": "Rahul Sharma is the highest spender, purchasing ₹1,82,000 in total."
    },
    {
      "type": "high_return",
      "color": "teal",
      "text": "John Doe has the highest return rate at 15.0% — worth reviewing their orders."
    },
    {
      "type": "vip_gold_share",
      "color": "navy",
      "text": "VIP and Gold members make up 68% of sales and have the best repeat purchase rate."
    }
  ]
}
```

**Response field descriptions:**

| Field           | Type   | Description                                            |
|----------------|--------|--------------------------------------------------------|
| `type`         | string | Fixed: `top_spender \| high_return \| vip_gold_share`  |
| `color`        | string | UI accent: `rose \| teal \| navy` (always in that order)|
| `text`         | string | Ready-to-display insight sentence                      |

---

### 2.4 `GET /api/intelligence/sales/charts`

Returns data for all 3 charts on the Sales Intelligence page.

#### Request

**Headers:**
```
Authorization: Bearer <token>
```

**Query Parameters:**

| Param      | Type   | Required | Description                        |
|-----------|--------|----------|------------------------------------|
| `shop_id` | string | Yes      | Tenant UUID                        |
| `filter`  | string | Yes      | Date range mode                    |
| `start_date` | string | Cond. | Custom range start                 |
| `end_date`   | string | Cond. | Custom range end                   |
| `q`       | string | No       | Same search scope (charts reflect current search) |
| `tier`    | string | No       | Same tier filter                   |

**Example Request:**
```
GET /api/intelligence/sales/charts?shop_id=abc-123&filter=month
Authorization: Bearer eyJhb...
```

#### Response `200 OK`

```json
{
  "filter": "month",
  "period": {
    "start": "2026-06-01",
    "end": "2026-06-15"
  },
  "spent_vs_qty": [
    { "customer_id": "cust-uuid-001", "customer_name": "Rahul Sharma",   "total_qty": 120, "total_spent": 182000 },
    { "customer_id": "cust-uuid-002", "customer_name": "Anita Desai",    "total_qty": 85,  "total_spent": 98000  },
    { "customer_id": "cust-uuid-003", "customer_name": "Vikram Malhotra","total_qty": 150, "total_spent": 112000 },
    { "customer_id": "cust-uuid-004", "customer_name": "Priya Patel",    "total_qty": 30,  "total_spent": 35000  },
    { "customer_id": "cust-uuid-005", "customer_name": "Amit Kumar",     "total_qty": 90,  "total_spent": 54000  },
    { "customer_id": "cust-uuid-006", "customer_name": "Rajesh Varma",   "total_qty": 45,  "total_spent": 38000  },
    { "customer_id": "cust-uuid-007", "customer_name": "Sangeeta Shah",  "total_qty": 110, "total_spent": 142000 },
    { "customer_id": "cust-uuid-008", "customer_name": "John Doe",       "total_qty": 80,  "total_spent": 24000  }
  ],
  "return_incidents": [
    { "customer_id": "cust-uuid-001", "customer_name": "Rahul Sharma",   "times_returned": 2,  "returned_qty": 2  },
    { "customer_id": "cust-uuid-002", "customer_name": "Anita Desai",    "times_returned": 1,  "returned_qty": 1  },
    { "customer_id": "cust-uuid-003", "customer_name": "Vikram Malhotra","times_returned": 4,  "returned_qty": 6  },
    { "customer_id": "cust-uuid-004", "customer_name": "Priya Patel",    "times_returned": 0,  "returned_qty": 0  },
    { "customer_id": "cust-uuid-005", "customer_name": "Amit Kumar",     "times_returned": 5,  "returned_qty": 8  },
    { "customer_id": "cust-uuid-006", "customer_name": "Rajesh Varma",   "times_returned": 1,  "returned_qty": 1  },
    { "customer_id": "cust-uuid-007", "customer_name": "Sangeeta Shah",  "times_returned": 3,  "returned_qty": 3  },
    { "customer_id": "cust-uuid-008", "customer_name": "John Doe",       "times_returned": 3,  "returned_qty": 12 }
  ],
  "tier_trends": {
    "labels": ["Month 1", "Month 2", "Month 3", "Month 4"],
    "VIP":     [55000, 72000, 90000, 107000],
    "Gold":    [35000, 47000, 60000, 68000],
    "Silver":  [6000,  9000,  11000, 12000],
    "Regular": [19000, 25000, 32000, 37000]
  }
}
```

**Response field descriptions:**

| Field                         | Description                                                      |
|------------------------------|------------------------------------------------------------------|
| `spent_vs_qty[]`             | One point per customer for the scatter chart (X = qty, Y = spent)|
| `return_incidents[]`         | One row per customer for the bar chart (max 8 shown)             |
| `tier_trends.labels`         | Array of 4 month labels (oldest → newest)                        |
| `tier_trends.VIP/Gold/...`   | Total spend per tier per month, summed across all customers       |

---

## 3. Purchase Intelligence

**Base path:** `/api/intelligence/purchase`

Tracks product-level buying decisions — stock levels, velocity, vendor ROI, reorder signals.

---

### 3.1 `GET /api/intelligence/purchase/products`

Product list for the search bar and quick-search suggestions.

#### Request

**Headers:**
```
Authorization: Bearer <token>
```

**Query Parameters:**

| Param      | Type   | Required | Allowed / Format                                          | Description                                       |
|-----------|--------|----------|-----------------------------------------------------------|---------------------------------------------------|
| `shop_id` | string | Yes      | UUID                                                      | —                                                 |
| `filter`  | string | Yes      | `today\|week\|month\|quarter\|year\|custom`               | —                                                 |
| `start_date` | string | Cond. | `YYYY-MM-DD`                                             | Only when `filter=custom`                         |
| `end_date`   | string | Cond. | `YYYY-MM-DD`                                             | Only when `filter=custom`                         |
| `q`       | string | No       | Free text, max 100 chars                                  | Matches product name, SKU, barcode, HSN code      |
| `brand`   | string | No       | Brand name string                                         | Exact match (case-insensitive). Returns brand-aggregate when set |
| `velocity`| string | No       | `Fast Moving\|Medium Moving\|Slow Moving`                 | Filter by velocity tag                            |
| `category`| string | No       | Free text                                                 | Filter by category name                           |
| `page`    | int    | No       | min 1, default 1                                          | —                                                 |
| `limit`   | int    | No       | 1–100, default 20                                         | —                                                 |

**Example Request:**
```
GET /api/intelligence/purchase/products?shop_id=abc-123&filter=month&q=US+Polo
Authorization: Bearer eyJhb...
```

#### Response `200 OK`

```json
{
  "filter": "month",
  "period": { "start": "2026-06-01", "end": "2026-06-15" },
  "total_count": 6,
  "page": 1,
  "limit": 20,
  "products": [
    {
      "id": "prod-uuid-001",
      "name": "US Polo Black Polo T-Shirt XL",
      "brand": "US Polo",
      "barcode": "890123456789",
      "sku": "USP-BLK-XL",
      "hsn": "610910",
      "category": "Garments / Apparel",
      "stock_qty": 120,
      "avg_daily_sale": 4.0,
      "confidence_score": 85,
      "velocity": "Fast Moving",
      "last_purchase_date": "2026-05-24",
      "last_sale_date": "2026-06-07"
    },
    {
      "id": "prod-uuid-002",
      "name": "Zara Linen Slim Fit Shirt M",
      "brand": "Zara",
      "barcode": "843402511223",
      "sku": "ZRA-LNN-M",
      "hsn": "620520",
      "category": "Garments / Apparel",
      "stock_qty": 45,
      "avg_daily_sale": 2.5,
      "confidence_score": 78,
      "velocity": "Medium Moving",
      "last_purchase_date": "2026-05-28",
      "last_sale_date": "2026-06-08"
    },
    {
      "id": "prod-uuid-003",
      "name": "Nike Air Max Running Shoes 10",
      "brand": "Nike",
      "barcode": "191887766554",
      "sku": "NKE-AM-10",
      "hsn": "640411",
      "category": "Footwear / Shoes",
      "stock_qty": 18,
      "avg_daily_sale": 1.2,
      "confidence_score": 92,
      "velocity": "Slow Moving",
      "last_purchase_date": "2026-04-10",
      "last_sale_date": "2026-06-06"
    }
  ]
}
```

**Response field descriptions:**

| Field                | Type   | Description                                                      |
|---------------------|--------|------------------------------------------------------------------|
| `id`                | string | Product UUID                                                     |
| `name`              | string | Full product name                                                |
| `brand`             | string | Brand name                                                       |
| `barcode`           | string | Barcode / EAN                                                    |
| `sku`               | string | Internal SKU code                                                |
| `hsn`               | string | HSN tax classification code                                      |
| `category`          | string | Product category                                                 |
| `stock_qty`         | int    | Current units in stock                                           |
| `avg_daily_sale`    | float  | Average units sold per day (over last 30 days)                   |
| `confidence_score`  | int    | 0–100. Reorder confidence computed from real signals (see §5.6). ≥80 = High, 50–79 = Medium, <50 = Low |
| `velocity`          | string | `Fast Moving \| Medium Moving \| Slow Moving`                    |
| `last_purchase_date`| string | Date of most recent purchase order `YYYY-MM-DD`                  |
| `last_sale_date`    | string | Date of most recent sale `YYYY-MM-DD`                            |

---

### 3.2 `GET /api/intelligence/purchase/products/:product_id`

Full product detail with variants, sizes, colors, vendors, purchase history,
sales history, and product-level insights.

#### Request

**Headers:**
```
Authorization: Bearer <token>
```

**Path Parameter:**

| Param        | Type   | Required | Description      |
|-------------|--------|----------|------------------|
| `product_id`| string | Yes      | Product UUID     |

**Query Parameters:**

| Param      | Type   | Required | Description        |
|-----------|--------|----------|--------------------|
| `shop_id` | string | Yes      | Tenant UUID        |
| `filter`  | string | Yes      | Date range mode    |
| `start_date` | string | Cond. | Custom range start |
| `end_date`   | string | Cond. | Custom range end   |

**Example Request:**
```
GET /api/intelligence/purchase/products/prod-uuid-001?shop_id=abc-123&filter=month
Authorization: Bearer eyJhb...
```

#### Response `200 OK`

```json
{
  "filter": "month",
  "period": { "start": "2026-06-01", "end": "2026-06-15" },
  "id": "prod-uuid-001",
  "name": "US Polo Black Polo T-Shirt XL",
  "brand": "US Polo",
  "barcode": "890123456789",
  "sku": "USP-BLK-XL",
  "hsn": "610910",
  "category": "Garments / Apparel",
  "stock_qty": 120,
  "avg_daily_sale": 4.0,
  "confidence_score": 85,
  "velocity": "Fast Moving",
  "last_purchase_date": "2026-05-24",
  "last_sale_date": "2026-06-07",
  "variants": [
    { "name": "Black XL", "profit_contribution_pct": 42, "sold_qty": 140 },
    { "name": "White L",  "profit_contribution_pct": 30, "sold_qty": 320 },
    { "name": "Blue M",   "profit_contribution_pct": 20, "sold_qty": 280 },
    { "name": "Grey XXL", "profit_contribution_pct": 8,  "sold_qty": 15  }
  ],
  "sizes": [
    { "name": "L",   "sold": 320, "recommendation": "More" },
    { "name": "M",   "sold": 280, "recommendation": "More" },
    { "name": "XL",  "sold": 140, "recommendation": "More" },
    { "name": "XXL", "sold": 15,  "recommendation": "Less" }
  ],
  "colors": [
    { "name": "Black",     "sold": 290, "revenue": 232000, "profit": 104400, "hex": "#0f172a" },
    { "name": "White",     "sold": 220, "revenue": 176000, "profit": 79200,  "hex": "#e2e8f0" },
    { "name": "Navy Blue", "sold": 130, "revenue": 104000, "profit": 46800,  "hex": "#1e3a8a" }
  ],
  "vendors": [
    {
      "vendor_id": "vend-uuid-001",
      "name": "Landmark Apparels",
      "purchased_qty": 500,
      "cost": 200000,
      "sales": 400000,
      "profit": 200000,
      "roi_pct": 100,
      "margin_pct": 50,
      "last_purchase_date": "2026-05-24",
      "is_best": true
    },
    {
      "vendor_id": "vend-uuid-002",
      "name": "Vogue Fabrications",
      "purchased_qty": 260,
      "cost": 117000,
      "sales": 218400,
      "profit": 101400,
      "roi_pct": 87,
      "margin_pct": 46,
      "last_purchase_date": "2026-05-10",
      "is_best": false
    }
  ],
  "purchase_history": [
    { "date": "2026-05-24", "vendor": "Landmark Apparels",  "qty": 150, "cost_per_unit": 400, "total_value": 60000, "invoice_no": "INV-2026-891" },
    { "date": "2026-05-02", "vendor": "Vogue Fabrications", "qty": 120, "cost_per_unit": 450, "total_value": 54000, "invoice_no": "INV-2026-778" },
    { "date": "2026-04-12", "vendor": "Landmark Apparels",  "qty": 200, "cost_per_unit": 400, "total_value": 80000, "invoice_no": "INV-2026-503" },
    { "date": "2026-03-15", "vendor": "Vogue Fabrications", "qty": 140, "cost_per_unit": 450, "total_value": 63000, "invoice_no": "INV-2026-241" }
  ],
  "sales_history": [
    { "date": "2026-06-07", "qty": 12, "revenue": 9600,  "profit": 4320 },
    { "date": "2026-06-06", "qty": 15, "revenue": 12000, "profit": 5400 },
    { "date": "2026-06-05", "qty": 8,  "revenue": 6400,  "profit": 2880 },
    { "date": "2026-06-04", "qty": 22, "revenue": 17600, "profit": 7920 }
  ],
  "insights": [
    "Black Polo T-Shirt generated 42% of brand profit this month.",
    "Current stock will last only 30 days based on average daily sales.",
    "Demand increased 23% compared to last month.",
    "Landmark Apparels provides the highest profit margin (50%).",
    "Size L contributes 38% of sales.",
    "Recommend purchasing 150 units within the next 7 days."
  ]
}
```

**Response field descriptions:**

| Field                           | Type     | Description                                                     |
|--------------------------------|----------|-----------------------------------------------------------------|
| `variants[].name`              | string   | Variant label e.g. "Black XL"                                   |
| `variants[].profit_contribution_pct` | int | % of total product profit this variant contributed            |
| `variants[].sold_qty`          | int      | Units sold for this variant in period                           |
| `sizes[].recommendation`       | string   | `More` (buy more of this size) or `Less` (reduce stock)         |
| `colors[].hex`                 | string   | CSS hex for UI color swatch                                     |
| `vendors[].is_best`            | bool     | `true` for the vendor with highest ROI                          |
| `purchase_history[].cost_per_unit` | int  | Cost price per unit for this purchase                           |
| `purchase_history[].total_value`   | int  | `qty × cost_per_unit`                                           |
| `sales_history[].revenue`      | int      | Gross revenue for this day (₹)                                  |
| `sales_history[].profit`       | int      | Net profit for this day (₹)                                     |
| `insights[]`                   | string[] | Array of up to 6 natural-language insight strings               |

#### Error Responses

| Status | `error`        | Condition                         |
|--------|----------------|-----------------------------------|
| 404    | `not_found`    | `product_id` not found for shop   |
| 400    | `invalid_filter` | Bad filter param                |

---

### 3.3 `GET /api/intelligence/purchase/brands/:brand_name`

Brand-aggregate view — same shape as product detail but values are summed/averaged
across all products of that brand. Used when user types `brand:Zara` in search.

#### Request

**Headers:**
```
Authorization: Bearer <token>
```

**Path Parameter:**

| Param        | Type   | Required | Description                      |
|-------------|--------|----------|----------------------------------|
| `brand_name`| string | Yes      | URL-encoded brand name e.g. `US%20Polo` |

**Query Parameters:** Same as §3.2 (shop_id, filter, start_date, end_date)

**Example Request:**
```
GET /api/intelligence/purchase/brands/US%20Polo?shop_id=abc-123&filter=month
Authorization: Bearer eyJhb...
```

#### Response `200 OK`

Same schema as §3.2 product detail with these differences:

```json
{
  "filter": "month",
  "period": { "start": "2026-06-01", "end": "2026-06-15" },
  "id": null,
  "name": "US Polo Group Products",
  "brand": "US Polo",
  "barcode": "Multiple Items",
  "sku": "N/A (Brand View)",
  "hsn": "Multiple Codes",
  "category": "Garments / Apparel",
  "stock_qty": 165,
  "avg_daily_sale": 4.0,
  "confidence_score": 85,
  "velocity": "Fast Moving",
  "last_purchase_date": "2026-05-24",
  "last_sale_date": "2026-06-07",
  "variants": [ "...top 4 by sold_qty across all brand products..." ],
  "sizes": [ "...aggregated across all brand products (same size names are summed)..." ],
  "colors": [ "...aggregated across all brand products (same color names are summed)..." ],
  "vendors": [ "...merged and re-computed ROI/margin..." ],
  "purchase_history": [ "...all purchases across brand, sorted by date desc..." ],
  "sales_history": [ "...all sales across brand, sorted by date desc..." ],
  "insights": [ "...brand-level insight strings..." ]
}
```

#### Error Responses

| Status | `error`     | Condition                          |
|--------|-------------|------------------------------------|
| 404    | `not_found` | No products for this brand in shop |

---

### 3.4 `GET /api/intelligence/purchase/kpis`

Returns the 4 KPI card values for a specific product or brand.

#### Request

**Headers:**
```
Authorization: Bearer <token>
```

**Query Parameters:**

| Param        | Type   | Required | Description                                              |
|-------------|--------|----------|----------------------------------------------------------|
| `shop_id`   | string | Yes      | Tenant UUID                                              |
| `filter`    | string | Yes      | Date range mode                                          |
| `start_date`| string | Cond.    | Custom range start                                       |
| `end_date`  | string | Cond.    | Custom range end                                         |
| `product_id`| string | Cond.    | UUID. Required if `brand` not set                        |
| `brand`     | string | Cond.    | Brand name. Required if `product_id` not set             |

**Example Request:**
```
GET /api/intelligence/purchase/kpis?shop_id=abc-123&filter=month&product_id=prod-uuid-001
Authorization: Bearer eyJhb...
```

#### Response `200 OK`

```json
{
  "filter": "month",
  "period": { "start": "2026-06-01", "end": "2026-06-15" },
  "stock_on_hand": 120,
  "stock_value": 42000,
  "total_units_sold": 755,
  "total_units_purchased": 868,
  "total_revenue": 604800,
  "avg_margin_pct": 45,
  "total_profit": 272160,
  "roi_pct": 82
}
```

**Response field descriptions:**

| Field                  | Type  | Description                                         |
|-----------------------|-------|-----------------------------------------------------|
| `stock_on_hand`       | int   | Current units remaining in stock                    |
| `stock_value`         | int   | Estimated stock value at average cost price (₹)     |
| `total_units_sold`    | int   | Total units sold in the period                      |
| `total_units_purchased`| int  | Total units purchased/received in the period        |
| `total_revenue`       | int   | Gross revenue (₹) in the period                     |
| `avg_margin_pct`      | int   | `(total_profit / total_revenue) × 100`              |
| `total_profit`        | int   | Net profit (₹) in the period                        |
| `roi_pct`             | int   | `(total_profit / (total_revenue - total_profit)) × 100` |

---

### 3.5 `GET /api/intelligence/purchase/reorder/:product_id`

Stock coverage analysis and reorder recommendation card.

#### Request

**Headers:**
```
Authorization: Bearer <token>
```

**Path Parameter:**

| Param        | Type   | Required | Description     |
|-------------|--------|----------|-----------------|
| `product_id`| string | Yes      | Product UUID    |

**Query Parameters:**

| Param      | Type   | Required | Description     |
|-----------|--------|----------|-----------------|
| `shop_id` | string | Yes      | Tenant UUID     |
| `filter`  | string | Yes      | Date range mode (affects `avg_daily_sale` window) |

**Example Request:**
```
GET /api/intelligence/purchase/reorder/prod-uuid-001?shop_id=abc-123&filter=month
Authorization: Bearer eyJhb...
```

#### Response `200 OK`

```json
{
  "product_id": "prod-uuid-001",
  "product_name": "US Polo Black Polo T-Shirt XL",
  "current_stock": 120,
  "avg_daily_sale": 4.0,
  "days_remaining": 30,
  "stock_out_date": "2026-07-15",
  "vendor_lead_time_days": 7,
  "recommended_order_by_date": "2026-07-08",
  "recommended_order_qty": 140,
  "confidence_score": 85,
  "confidence_label": "High Confidence",
  "decision": "Buy More",
  "decision_class": "buy",
  "preferred_vendor": {
    "vendor_id": "vend-uuid-001",
    "name": "Landmark Apparels",
    "margin_pct": 50,
    "roi_pct": 100
  },
  "expected_margin_pct": 50,
  "stock_coverage_pct": 50,
  "coverage_status": "Attention Needed",
  "reasoning": [
    "Stock-out in 30 days at current velocity",
    "Vendor lead time estimated at 7 days",
    "AI confidence score: 85%",
    "Profit margin: 50% detected"
  ]
}
```

**Response field descriptions:**

| Field                       | Type   | Description                                                   |
|----------------------------|--------|---------------------------------------------------------------|
| `days_remaining`           | int    | `current_stock / avg_daily_sale` (rounded)                    |
| `stock_out_date`           | string | `today + days_remaining` in `YYYY-MM-DD`                      |
| `vendor_lead_time_days`    | int    | Estimated vendor lead time (default 7 days)                   |
| `recommended_order_by_date`| string | `today + max(days_remaining - lead_time, 0)` in `YYYY-MM-DD` |
| `recommended_order_qty`    | int    | `avg_daily_sale × 35` (35-day buffer)                         |
| `confidence_label`         | string | `High Confidence` (score ≥80) / `Medium Confidence` (50–79) / `Low Confidence` (<50). Derived from §5.6 formula — no external AI service used. |
| `decision`                 | string | `Buy More \| Monitor Stock \| Avoid Purchase`                 |
| `decision_class`           | string | `buy \| monitor \| avoid`                                     |
| `stock_coverage_pct`       | int    | `(days_remaining / 60) × 100` capped at 100                   |
| `coverage_status`          | string | `Stock Healthy` (>30d) / `Attention Needed` (15–30d) / `Reorder Now` (<15d) |

**Decision logic:**

| Condition                                               | `decision`        | `decision_class` |
|--------------------------------------------------------|-------------------|------------------|
| `velocity = Fast Moving` AND `days_remaining ≤ 30`    | `Buy More`        | `buy`            |
| `days_remaining > 60` OR `velocity = Slow Moving`     | `Avoid Purchase`  | `avoid`          |
| Everything else                                        | `Monitor Stock`   | `monitor`        |

---

### 3.6 `GET /api/intelligence/purchase/stock-alerts`

Returns slow-moving and dead/inactive stock lists (shop-wide, not product-specific).

#### Request

**Headers:**
```
Authorization: Bearer <token>
```

**Query Parameters:**

| Param      | Type   | Required | Description     |
|-----------|--------|----------|-----------------|
| `shop_id` | string | Yes      | Tenant UUID     |
| `filter`  | string | Yes      | Date range mode |

**Example Request:**
```
GET /api/intelligence/purchase/stock-alerts?shop_id=abc-123&filter=month
Authorization: Bearer eyJhb...
```

#### Response `200 OK`

```json
{
  "filter": "month",
  "slow_moving": [
    {
      "id": "prod-uuid-005",
      "name": "Levis 511 Slim Fit Jeans 32",
      "brand": "Levis",
      "stock_qty": 220,
      "avg_daily_sale": 0.2
    },
    {
      "id": "prod-uuid-003",
      "name": "Nike Air Max Running Shoes 10",
      "brand": "Nike",
      "stock_qty": 18,
      "avg_daily_sale": 1.2
    }
  ],
  "dead_stock": [
    {
      "id": "prod-uuid-006",
      "name": "Reebok Retro Classic Sneakers 9",
      "brand": "Reebok",
      "stock_qty": 85,
      "last_sale_date": "2026-02-15"
    }
  ]
}
```

**Classification rules (backend enforces):**

| Category       | Rule                                                         |
|---------------|--------------------------------------------------------------|
| Slow-moving   | `velocity = Slow Moving` AND `stock_qty > 20` AND `avg_daily_sale < 2.0` |
| Dead stock    | `avg_daily_sale = 0` (zero sales in the selected period)     |

---

### 3.7 `GET /api/intelligence/purchase/charts/:product_id`

Returns data for all 5 charts on the Purchase Intelligence page.
Chart labels change based on `filter`.

#### Request

**Headers:**
```
Authorization: Bearer <token>
```

**Path Parameter:**

| Param        | Type   | Required | Description   |
|-------------|--------|----------|---------------|
| `product_id`| string | Yes      | Product UUID  |

**Query Parameters:**

| Param      | Type   | Required | Description     |
|-----------|--------|----------|-----------------|
| `shop_id` | string | Yes      | Tenant UUID     |
| `filter`  | string | Yes      | Date range mode |
| `start_date` | string | Cond. | Custom range start |
| `end_date`   | string | Cond. | Custom range end   |

**Example Request:**
```
GET /api/intelligence/purchase/charts/prod-uuid-001?shop_id=abc-123&filter=month
Authorization: Bearer eyJhb...
```

#### Response `200 OK` — `filter=month` (default)

```json
{
  "filter": "month",
  "sales_vs_purchase": {
    "labels": ["Week 1", "Week 2", "Week 3", "Week 4"],
    "purchased_qty": [120, 150, 180, 190],
    "sold_qty": [90, 130, 160, 210]
  },
  "revenue_trend": {
    "labels": ["Week 1", "Week 2", "Week 3", "Week 4"],
    "revenue": [120000, 160000, 145000, 212000]
  },
  "profit_trend": {
    "labels": ["Week 1", "Week 2", "Week 3", "Week 4"],
    "gross_profit": [72000, 96000, 87000, 127200],
    "net_profit": [54000, 72000, 65250, 95400]
  },
  "demand_analysis": {
    "labels": ["Week 1", "Week 2", "Week 3", "Week 4"],
    "sales_qty": [120, 160, 140, 220]
  },
  "variant_profitability": [
    { "name": "Black XL", "profit_contribution_pct": 42 },
    { "name": "White L",  "profit_contribution_pct": 30 },
    { "name": "Blue M",   "profit_contribution_pct": 20 },
    { "name": "Grey XXL", "profit_contribution_pct": 8  }
  ]
}
```

**Label sets by `filter`:**

| `filter`   | `sales_vs_purchase` / `revenue_trend` / `profit_trend` / `demand_analysis` labels |
|------------|-----------------------------------------------------------------------------------|
| `today`    | `["9 AM", "12 PM", "3 PM", "6 PM", "9 PM"]`                                      |
| `week`     | `["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]`                               |
| `month`    | `["Week 1", "Week 2", "Week 3", "Week 4"]`                                        |
| `quarter`  | `["Month 1", "Month 2", "Month 3"]`                                               |
| `year`     | `["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]` |
| `custom`   | One label per day (if ≤14 days) or per week (if >14 days)                         |

---

### 3.8 `GET /api/intelligence/purchase/vendors`

All vendor records for the shop — used in the Vendor Performance table.

#### Request

**Headers:**
```
Authorization: Bearer <token>
```

**Query Parameters:**

| Param      | Type   | Required | Description                           |
|-----------|--------|----------|---------------------------------------|
| `shop_id` | string | Yes      | Tenant UUID                           |
| `filter`  | string | Yes      | Date range mode                       |
| `start_date` | string | Cond. | Custom range start                    |
| `end_date`   | string | Cond. | Custom range end                      |
| `product_id` | string | No    | If provided, return only vendors that supply this product |
| `category`   | string | No    | Filter by category                    |

**Example Request:**
```
GET /api/intelligence/purchase/vendors?shop_id=abc-123&filter=month&product_id=prod-uuid-001
Authorization: Bearer eyJhb...
```

#### Response `200 OK`

```json
{
  "filter": "month",
  "period": { "start": "2026-06-01", "end": "2026-06-15" },
  "vendors": [
    {
      "vendor_id": "vend-uuid-001",
      "name": "Landmark Apparels",
      "category": "Garments / Apparel",
      "purchased_qty": 1200,
      "cost": 480000,
      "sales": 960000,
      "profit": 480000,
      "roi_pct": 100.0,
      "margin_pct": 50.0,
      "returned_qty": 15,
      "return_times": 2,
      "outstanding_payment": 50000,
      "aging_status": "Within Term",
      "due_date": "2026-06-24",
      "classification": "Quality Supplier",
      "monthly_purchases": [100000, 120000, 130000, 130000],
      "monthly_profits": [50000, 60000, 65000, 65000]
    },
    {
      "vendor_id": "vend-uuid-002",
      "name": "Vogue Fabrications",
      "category": "Garments / Apparel",
      "purchased_qty": 1600,
      "cost": 640000,
      "sales": 1020000,
      "profit": 380000,
      "roi_pct": 59.4,
      "margin_pct": 37.3,
      "returned_qty": 136,
      "return_times": 12,
      "outstanding_payment": 120000,
      "aging_status": "Overdue 15d",
      "due_date": "2026-05-28",
      "classification": "Quantity Supplier",
      "monthly_purchases": [120000, 160000, 180000, 180000],
      "monthly_profits": [45000, 95000, 120000, 120000]
    }
  ]
}
```

**Response field descriptions:**

| Field                  | Type     | Description                                                       |
|-----------------------|----------|-------------------------------------------------------------------|
| `vendor_id`           | string   | Vendor UUID                                                       |
| `purchased_qty`       | int      | Total units bought from this vendor in period                     |
| `cost`                | int      | Total cost paid to this vendor (₹)                                |
| `sales`               | int      | Total revenue generated from items sourced from vendor (₹)        |
| `profit`              | int      | `sales - cost` (₹)                                               |
| `roi_pct`             | float    | `(profit / cost) × 100`                                           |
| `margin_pct`          | float    | `(profit / sales) × 100`                                          |
| `returned_qty`        | int      | Units returned to this vendor                                     |
| `return_times`        | int      | Number of return events                                           |
| `outstanding_payment` | int      | Amount still owed to vendor (₹)                                   |
| `aging_status`        | string   | `Paid \| Within Term \| Due Today \| Overdue Xd`                  |
| `due_date`            | string   | Payment due date `YYYY-MM-DD` or `"-"` if already paid           |
| `classification`      | string   | `Quality Supplier` (low returns, high margin) / `Quantity Supplier` |
| `monthly_purchases`   | int[4]   | Monthly spend for last 4 months (oldest → newest)                 |
| `monthly_profits`     | int[4]   | Monthly profit for last 4 months (oldest → newest)                |

---

## 4. Staff (Salesperson) Intelligence

**Base path:** `/api/intelligence/staff`

Tracks employee sales performance, attendance, and punctuality.

---

### 4.1 `GET /api/intelligence/staff/employees`

Returns the full staff list, used for leaderboard and attendance tables.

#### Request

**Headers:**
```
Authorization: Bearer <token>
```

**Query Parameters:**

| Param      | Type   | Required | Allowed / Format                                    | Description                                |
|-----------|--------|----------|-----------------------------------------------------|--------------------------------------------|
| `shop_id` | string | Yes      | UUID                                                | —                                          |
| `filter`  | string | Yes      | `today\|week\|month\|quarter\|year\|custom`         | —                                          |
| `start_date` | string | Cond. | `YYYY-MM-DD`                                       | Only when `filter=custom`                  |
| `end_date`   | string | Cond. | `YYYY-MM-DD`                                       | Only when `filter=custom`                  |
| `q`       | string | No       | Free text, max 100 chars                            | Case-insensitive search on name or role    |
| `page`    | int    | No       | min 1, default 1                                    | Pagination                                 |
| `limit`   | int    | No       | 1–100, default 50                                   | Records per page                           |

**Example Request:**
```
GET /api/intelligence/staff/employees?shop_id=abc-123&filter=month&q=Vikram
Authorization: Bearer eyJhb...
```

#### Response `200 OK`

```json
{
  "filter": "month",
  "period": { "start": "2026-06-01", "end": "2026-06-15" },
  "total_count": 8,
  "page": 1,
  "limit": 50,
  "employees": [
    {
      "id": "emp-uuid-001",
      "name": "Vikram Singh",
      "role": "Sales Representative",
      "attendance_rate": 98.4,
      "days_present": 25,
      "late_days": 0,
      "overtime_hours": 12,
      "invoices_generated": 118,
      "sales_revenue_brought": 340000,
      "profit_brought": 153000,
      "performer_tier": "Top Performer",
      "performance_score": 98,
      "monthly_sales": [65000, 80000, 90000, 105000]
    },
    {
      "id": "emp-uuid-002",
      "name": "Priya Patel",
      "role": "Sales Executive",
      "attendance_rate": 96.0,
      "days_present": 24,
      "late_days": 1,
      "overtime_hours": 8,
      "invoices_generated": 95,
      "sales_revenue_brought": 260000,
      "profit_brought": 117000,
      "performer_tier": "Top Performer",
      "performance_score": 94,
      "monthly_sales": [50000, 62000, 70000, 78000]
    },
    {
      "id": "emp-uuid-003",
      "name": "Amit Kumar",
      "role": "Sales Associate",
      "attendance_rate": 92.0,
      "days_present": 23,
      "late_days": 3,
      "overtime_hours": 2,
      "invoices_generated": 74,
      "sales_revenue_brought": 180000,
      "profit_brought": 81000,
      "performer_tier": "Standard",
      "performance_score": 86,
      "monthly_sales": [35000, 42000, 48000, 55000]
    },
    {
      "id": "emp-uuid-004",
      "name": "Neha Sharma",
      "role": "Cashier / Sales",
      "attendance_rate": 95.2,
      "days_present": 24,
      "late_days": 2,
      "overtime_hours": 0,
      "invoices_generated": 125,
      "sales_revenue_brought": 125000,
      "profit_brought": 56250,
      "performer_tier": "Standard",
      "performance_score": 91,
      "monthly_sales": [25000, 28000, 32000, 40000]
    },
    {
      "id": "emp-uuid-005",
      "name": "Rajesh Iyer",
      "role": "Customer Success",
      "attendance_rate": 94.4,
      "days_present": 24,
      "late_days": 1,
      "overtime_hours": 4,
      "invoices_generated": 42,
      "sales_revenue_brought": 85000,
      "profit_brought": 38250,
      "performer_tier": "Standard",
      "performance_score": 92,
      "monthly_sales": [15000, 20000, 22000, 28000]
    },
    {
      "id": "emp-uuid-006",
      "name": "Anil Kapoor",
      "role": "Delivery & Sales",
      "attendance_rate": 90.4,
      "days_present": 22,
      "late_days": 4,
      "overtime_hours": 15,
      "invoices_generated": 38,
      "sales_revenue_brought": 75000,
      "profit_brought": 33750,
      "performer_tier": "Needs Support",
      "performance_score": 82,
      "monthly_sales": [12000, 15000, 20000, 28000]
    },
    {
      "id": "emp-uuid-007",
      "name": "Sunita Rao",
      "role": "Sales Trainee",
      "attendance_rate": 97.6,
      "days_present": 25,
      "late_days": 0,
      "overtime_hours": 1,
      "invoices_generated": 32,
      "sales_revenue_brought": 62000,
      "profit_brought": 27900,
      "performer_tier": "Needs Support",
      "performance_score": 97,
      "monthly_sales": [10000, 12000, 18000, 22000]
    },
    {
      "id": "emp-uuid-008",
      "name": "Rohan Joshi",
      "role": "Inventory / Sales",
      "attendance_rate": 88.0,
      "days_present": 22,
      "late_days": 5,
      "overtime_hours": 6,
      "invoices_generated": 20,
      "sales_revenue_brought": 45000,
      "profit_brought": 20250,
      "performer_tier": "Needs Support",
      "performance_score": 78,
      "monthly_sales": [8000, 10000, 12000, 15000]
    }
  ]
}
```

**Response field descriptions:**

| Field                    | Type     | Description                                                          |
|-------------------------|----------|----------------------------------------------------------------------|
| `id`                    | string   | Employee UUID                                                        |
| `role`                  | string   | Job title                                                            |
| `attendance_rate`       | float    | `(days_present / total_working_days) × 100`                          |
| `days_present`          | int      | Days physically present in period                                    |
| `late_days`             | int      | Days arrived late                                                    |
| `overtime_hours`        | int      | Extra hours worked beyond shift                                      |
| `invoices_generated`    | int      | Bills/invoices raised by this employee in period                     |
| `sales_revenue_brought` | int      | Gross revenue from their sales (₹)                                   |
| `profit_brought`        | int      | Net profit from their sales (₹)                                      |
| `performer_tier`        | string   | `Top Performer \| Standard \| Needs Support` (see §5.1)             |
| `performance_score`     | int      | `attendance_rate - (late_days × 2)`, capped 0–100                   |
| `monthly_sales`         | int[4]   | Revenue for last 4 months (oldest → newest)                          |

---

### 4.2 `GET /api/intelligence/staff/kpis`

Returns the 4 KPI card values for the Staff Intelligence page.

#### Request

**Headers:**
```
Authorization: Bearer <token>
```

**Query Parameters:**

| Param      | Type   | Required | Description                              |
|-----------|--------|----------|------------------------------------------|
| `shop_id` | string | Yes      | Tenant UUID                              |
| `filter`  | string | Yes      | Date range mode                          |
| `start_date` | string | Cond. | Custom range start                       |
| `end_date`   | string | Cond. | Custom range end                         |
| `q`       | string | No       | Same search scope as employee list       |

**Example Request:**
```
GET /api/intelligence/staff/kpis?shop_id=abc-123&filter=month
Authorization: Bearer eyJhb...
```

#### Response `200 OK`

```json
{
  "filter": "month",
  "period": { "start": "2026-06-01", "end": "2026-06-15" },
  "active_team_count": 8,
  "top_seller": {
    "employee_id": "emp-uuid-001",
    "name": "Vikram Singh",
    "revenue": 340000,
    "attendance_rate": 98.4
  },
  "avg_attendance_pct": 94.5,
  "avg_late_days_per_month": 1.9,
  "total_invoices": 544,
  "avg_invoice_value": 1838,
  "total_revenue": 972000,
  "total_overtime_hours": 48
}
```

**Response field descriptions:**

| Field                      | Type   | Description                                             |
|---------------------------|--------|---------------------------------------------------------|
| `active_team_count`       | int    | Total matched employees                                 |
| `top_seller.revenue`      | int    | Revenue brought by the top seller in period (₹)         |
| `top_seller.attendance_rate` | float | Top seller's attendance %                             |
| `avg_attendance_pct`      | float  | Mean attendance rate across all employees               |
| `avg_late_days_per_month` | float  | Mean late days per employee                             |
| `total_invoices`          | int    | Sum of all invoices across all matched employees         |
| `avg_invoice_value`       | int    | `total_revenue / total_invoices`                        |
| `total_revenue`           | int    | Sum of all employee revenues (₹)                        |
| `total_overtime_hours`    | int    | Sum of all overtime hours in period                     |

---

### 4.3 `GET /api/intelligence/staff/insights`

Returns 3 natural-language insight strings for the staff page, generated from live data using server-side templates (see §5.7). No external AI service used.

#### Request

**Headers:**
```
Authorization: Bearer <token>
```

**Query Parameters:**

| Param      | Type   | Required | Description                              |
|-----------|--------|----------|------------------------------------------|
| `shop_id` | string | Yes      | Tenant UUID                              |
| `filter`  | string | Yes      | Date range mode                          |
| `start_date` | string | Cond. | Custom range start                       |
| `end_date`   | string | Cond. | Custom range end                         |
| `q`       | string | No       | Same search scope as employee list       |

**Example Request:**
```
GET /api/intelligence/staff/insights?shop_id=abc-123&filter=month
Authorization: Bearer eyJhb...
```

#### Response `200 OK`

```json
{
  "filter": "month",
  "insights": [
    {
      "type": "top_producer",
      "color": "rose",
      "text": "Vikram Singh leads in revenue (₹3,40,000) with 98.4% attendance."
    },
    {
      "type": "late_arrivals",
      "color": "teal",
      "text": "Late arrivals account for 5.2% of total work time — Rohan Joshi and Anil Kapoor had the most late days this period."
    },
    {
      "type": "overtime",
      "color": "navy",
      "text": "The team logged 48 overtime hours this period, supporting 544 total invoices."
    }
  ]
}
```

**Response field descriptions:**

| Field    | Type   | Description                                                          |
|---------|--------|----------------------------------------------------------------------|
| `type`  | string | Always 3 insights: `top_producer \| late_arrivals \| overtime`       |
| `color` | string | UI accent: `rose \| teal \| navy` (always in that fixed order)       |
| `text`  | string | Ready-to-display sentence. Derived from live employee data.          |

**Insight generation rules:**

| `type`          | Data source                                                                         |
|----------------|--------------------------------------------------------------------------------------|
| `top_producer` | Employee with highest `sales_revenue_brought`; include their attendance rate         |
| `late_arrivals`| `(sum(late_days) / sum(late_days + days_present)) × 100` + top 2 late offenders' names |
| `overtime`     | `sum(overtime_hours)` + `sum(invoices_generated)`                                    |

---

### 4.4 `GET /api/intelligence/staff/charts`

Returns data for both charts on the Staff Intelligence page.

#### Request

**Headers:**
```
Authorization: Bearer <token>
```

**Query Parameters:**

| Param      | Type   | Required | Description                              |
|-----------|--------|----------|------------------------------------------|
| `shop_id` | string | Yes      | Tenant UUID                              |
| `filter`  | string | Yes      | Date range mode                          |
| `start_date` | string | Cond. | Custom range start                       |
| `end_date`   | string | Cond. | Custom range end                         |
| `q`       | string | No       | Same search scope as employee list       |

**Example Request:**
```
GET /api/intelligence/staff/charts?shop_id=abc-123&filter=month
Authorization: Bearer eyJhb...
```

#### Response `200 OK`

```json
{
  "filter": "month",
  "period": { "start": "2026-06-01", "end": "2026-06-15" },
  "attendance_vs_revenue": {
    "labels": [
      "Vikram Singh", "Priya Patel", "Amit Kumar", "Neha Sharma",
      "Rajesh Iyer", "Anil Kapoor", "Sunita Rao", "Rohan Joshi"
    ],
    "attendance_rate": [98.4, 96.0, 92.0, 95.2, 94.4, 90.4, 97.6, 88.0],
    "revenue_brought":  [340000, 260000, 180000, 125000, 85000, 75000, 62000, 45000]
  },
  "monthly_sales_trends": {
    "labels": ["Month 1", "Month 2", "Month 3", "Month 4"],
    "top_employees": [
      { "employee_id": "emp-uuid-001", "name": "Vikram Singh", "data": [65000, 80000, 90000, 105000] },
      { "employee_id": "emp-uuid-002", "name": "Priya Patel",  "data": [50000, 62000, 70000, 78000]  },
      { "employee_id": "emp-uuid-003", "name": "Amit Kumar",   "data": [35000, 42000, 48000, 55000]  }
    ]
  }
}
```

**Response field descriptions:**

| Field                                | Description                                                       |
|-------------------------------------|-------------------------------------------------------------------|
| `attendance_vs_revenue.labels`      | Employee names (max 8, ordered by revenue desc)                   |
| `attendance_vs_revenue.attendance_rate` | `%` for each employee (left Y-axis, range 60–100)            |
| `attendance_vs_revenue.revenue_brought` | ₹ revenue for each employee (right Y-axis)                   |
| `monthly_sales_trends.top_employees`| Top 3 by revenue — each has 4 monthly data points                 |

---

## 5. Business Logic Reference

### 5.1 Staff Performer Tier (backend computes per period)

Thresholds below are for `filter=month`. For other filters, scale by the period's day count ÷ 30.

| Condition                          | `performer_tier`   |
|-----------------------------------|--------------------|
| `sales_revenue_brought > 200000`  | `Top Performer`    |
| `sales_revenue_brought < 80000`   | `Needs Support`    |
| Otherwise                         | `Standard`         |

### 5.2 Customer Return Risk

| `return_rate_pct = (returns_count / total_qty) × 100` | `return_risk` |
|-------------------------------------------------------|---------------|
| `> 10`                                                | `High`        |
| `> 4`                                                 | `Medium`      |
| `≤ 4`                                                 | `Low`         |

### 5.3 Product Velocity Classification

| Rule                                                | `velocity`        |
|----------------------------------------------------|-------------------|
| `avg_daily_sale ≥ 3`                               | `Fast Moving`     |
| `avg_daily_sale ≥ 1 AND < 3`                       | `Medium Moving`   |
| `avg_daily_sale < 1`                               | `Slow Moving`     |

### 5.4 Vendor Classification

| Rule                                      | `classification`     |
|------------------------------------------|----------------------|
| `margin_pct ≥ 45` AND `return_times ≤ 3` | `Quality Supplier`   |
| Otherwise                                | `Quantity Supplier`  |

### 5.5 Vendor Aging Status

| Condition                              | `aging_status`    |
|---------------------------------------|-------------------|
| `outstanding_payment = 0`             | `Paid`            |
| `due_date > today`                    | `Within Term`     |
| `due_date = today`                    | `Due Today`       |
| `due_date < today`                    | `Overdue Xd` (X = days overdue) |

---

### 5.6 Reorder Confidence Score Formula

The `confidence_score` (0–100) is a weighted deterministic formula — no external AI or ML model is involved.

```
confidence_score =
  (velocity_score    × 0.40)   // Fast Moving=100, Medium Moving=60, Slow Moving=20
+ (trend_score       × 0.30)   // (current_period_sales - prev_period_sales) / prev_period_sales × 100, clamped 0–100
+ (coverage_score    × 0.20)   // (days_remaining / 60) × 100, capped at 100
+ (data_richness     × 0.10)   // min(days_with_sales_in_last_30 / 20, 1) × 100
```

**Term definitions:**

| Term             | Meaning                                                                               |
|-----------------|---------------------------------------------------------------------------------------|
| `velocity_score`| Based on `avg_daily_sale` thresholds from §5.3 — mapped to 100 / 60 / 20             |
| `trend_score`   | % growth in sold qty vs the immediately preceding period, normalized 0–100. Negative growth → 0 |
| `coverage_score`| How many days of stock remain relative to a 60-day target, capped at 100             |
| `data_richness` | Fraction of the last 30 days that had at least 1 sale — rewards products with consistent data |

The final score is rounded to the nearest integer. Labels: ≥80 = `High Confidence`, 50–79 = `Medium Confidence`, <50 = `Low Confidence`.

---

### 5.7 Insight Template Strings

Insights are built server-side by filling named slots with live aggregated values. No AI service is called.

**Sales insights:**

| `type`           | Template                                                                                              |
|-----------------|-------------------------------------------------------------------------------------------------------|
| `top_spender`   | `"{name} spent ₹{total_spent_formatted} this {period} — {delta_pct}% more than last {period}."`     |
| `high_return`   | `"{name} returned {returns_count} items ({return_rate_pct}%) — worth reviewing their recent orders."` |
| `vip_gold_share`| `"VIP and Gold customers drove {revenue_share_pct}% of revenue with {repeat_count} repeat purchases."` |

If `delta_pct` is negative (top spender spent less than last period) the template switches to `"… {delta_pct}% less than last {period}."`.

**Staff insights:**

| `type`          | Template                                                                                                          |
|----------------|-------------------------------------------------------------------------------------------------------------------|
| `top_producer` | `"{name} leads in revenue (₹{revenue_formatted}) with {attendance_rate}% attendance this {period}."`             |
| `late_arrivals`| `"Late arrivals account for {late_pct}% of work time — {name1} and {name2} had the most late days."`             |
| `overtime`     | `"The team logged {total_overtime_hours} overtime hours this {period}, supporting {total_invoices} total invoices."` |

`{period}` resolves to the human label for the active filter: `today` → "today", `week` → "this week", `month` → "this month", `quarter` → "this quarter", `year` → "this year", `custom` → "this period".

---

## 6. Performance Architecture — Daily Snapshot Table

### Why

Live aggregation across invoice + item + return tables on every request becomes slow as transaction volume grows. All intelligence endpoints read from a pre-computed snapshot table instead.

### Table: `intelligence_daily_snapshot`

One row per `(store_id, snapshot_date, entity_type, entity_id)`.

```
store_id         uuid        NOT NULL
snapshot_date    date        NOT NULL   -- IST calendar date
entity_type      varchar     NOT NULL   -- 'customer' | 'product' | 'employee'
entity_id        uuid        NOT NULL
-- customer fields
orders_count     int
revenue          int
items_qty        int
returns_count    int
return_qty       int
-- product fields
sold_qty         int
purchased_qty    int
stock_qty        int
-- employee fields
invoices_count   int
sales_revenue    int
is_present       boolean
is_late          boolean
overtime_hours   int
```

### Cron Job

A NestJS `@Cron('0 0 * * *', { timeZone: 'Asia/Kolkata' })` job runs at midnight IST every day.

It computes the previous day's actuals from the real transaction tables (sales invoices, purchase invoices, attendance) and inserts/upserts rows into `intelligence_daily_snapshot`.

### Query pattern

Intelligence services sum/average snapshot rows for the date window matching the `filter` param — no joins across large tables at query time.

```sql
SELECT entity_id, SUM(revenue), SUM(orders_count), SUM(return_qty)
FROM intelligence_daily_snapshot
WHERE store_id = $1
  AND entity_type = 'customer'
  AND snapshot_date BETWEEN $start AND $end
GROUP BY entity_id
```

### Freshness

Data is current to midnight IST of the previous day. Today's live data (since midnight) is **not** in the snapshot. For `filter=today`, the service queries the live transaction tables directly as an exception — the snapshot is only used for historic windows.

### Snapshot on demand

When a new store is created or the cron has never run, the job can be triggered manually via an admin endpoint:

```
POST /api/admin/intelligence/rebuild-snapshot?store_id=<uuid>&days=90
```

This backfills up to 90 days of history. This endpoint is guarded by `accountType: superadmin` only.

---

## 7. Variant / Size / Color Data Strategy

The Purchase Intelligence endpoints (§3.2, §3.3) return `variants`, `sizes`, and `colors` per product. The source of this data depends on how the `Product` entity models variation.

### Resolution rules (backend applies in order)

1. **If the Product entity has explicit variant/size/color relations** — query and return them directly. This is the preferred path.

2. **If variants are stored as sibling products with a shared `parent_product_id`** — group by parent and aggregate `sold_qty`, `revenue`, `profit` across siblings. The `name` field of each sibling becomes the variant/size/color label.

3. **If no structured variant data exists** — return `variants: []`, `sizes: []`, `colors: []` for that product. The frontend handles empty arrays gracefully (hides the section). Do not fabricate data.

The `insights[]` array on the product detail response (§3.2) should omit any insight that references a data dimension that returned empty (e.g. do not emit a "Size L contributes X% of sales" insight if `sizes` is empty).

---

## 8. Complete Endpoint Index

| Method | Endpoint                                                | Auth  | Description                                       |
|--------|---------------------------------------------------------|-------|---------------------------------------------------|
| GET    | `/api/intelligence/sales/customers`                     | JWT   | Customer list — leaderboard + charts data         |
| GET    | `/api/intelligence/sales/kpis`                          | JWT   | 4 KPI card values for Sales page                  |
| GET    | `/api/intelligence/sales/insights`                      | JWT   | 3 auto-generated customer insight strings         |
| GET    | `/api/intelligence/sales/charts`                        | JWT   | Data for scatter, bar, and tier-line charts        |
| GET    | `/api/intelligence/purchase/products`                   | JWT   | Product list with search/filter                   |
| GET    | `/api/intelligence/purchase/products/:product_id`       | JWT   | Full product detail (variants, sizes, colors, etc)|
| GET    | `/api/intelligence/purchase/brands/:brand_name`         | JWT   | Brand-aggregate product view                      |
| GET    | `/api/intelligence/purchase/kpis`                       | JWT   | 4 KPI card values for Purchase page               |
| GET    | `/api/intelligence/purchase/reorder/:product_id`        | JWT   | Reorder recommendation + stock coverage           |
| GET    | `/api/intelligence/purchase/stock-alerts`               | JWT   | Slow-moving and dead-stock shop-wide lists        |
| GET    | `/api/intelligence/purchase/charts/:product_id`         | JWT   | Data for 5 purchase charts (labels vary by filter)|
| GET    | `/api/intelligence/purchase/vendors`                    | JWT   | All vendor performance records + aging            |
| GET    | `/api/intelligence/staff/employees`                     | JWT   | Employee list — leaderboard + attendance tables   |
| GET    | `/api/intelligence/staff/kpis`                          | JWT   | 4 KPI card values for Staff page                  |
| GET    | `/api/intelligence/staff/insights`                      | JWT   | 3 auto-generated staff insight strings            |
| GET    | `/api/intelligence/staff/charts`                        | JWT   | Data for dual-axis bar + top-3 monthly trends     |
