# CLAUDE.md

**Koduvali Furniture ERP** — a white-label fork of the AiBillo frontend (`../aibillo-frontend`), locked to store `TC_ST00005` (Koduvali Furniture). No AiBillo branding. WhatsApp Marketing, Attendance and Purchase Prediction are intentionally removed; do not re-add them. No register page (single store). Dev/prod port 3800.

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev      # Start dev server (Turbopack, http://localhost:3800)
npm run build    # Production build (Turbopack)
npm run lint     # ESLint
npx tsc --noEmit # Type check without building
```

There are no automated tests. Type-check with `npx tsc --noEmit` before considering changes complete.

## Demo mode

On by default. `next.config.ts` turns it off only when `NEXT_PUBLIC_DEMO_MODE=false`. In demo mode `src/lib/demo/install.ts` (imported by `lib/auth.ts`) patches `window.fetch` and answers every backend call from sample data kept in localStorage; the real backend is never contacted. Login is `demo` / `demo123`. New API endpoints need a matching case in `src/lib/demo/server.ts`, otherwise the demo returns 404 and logs `[demo] No sample data for …`. Bump `DB_VERSION` in `seed.ts` when the stored shape changes.

Bill type, vehicle number, bank accounts, day book openings/transfers, advances, second customer phone and manual balance sheet entries need the backend's `AddKoduvaliFeatures` migration (`../koduvali-backend`). The backend rejects unknown fields with a 400, so add a new field there before sending it. The vehicle list is kept in the browser; its sample numbers show in the demo only. Never fall back to made-up figures when a request fails; show an error.

## Environment

The variables below are only used when demo mode is off.

```
NEXT_PUBLIC_API_BASE_URL=https://koduvalibackend-production.up.railway.app
ERP_LOGIN_USERNAME / ERP_LOGIN_PASSWORD     # what staff type on /signin (values in .env, never commit them)
BACKEND_STORE_CODE / BACKEND_USERNAME / BACKEND_PASSWORD   # real store account, server-only
```

Sign-in posts to `src/app/api/auth/login/route.ts`, which checks the ERP login and then logs in to the backend with the server-only store credentials. The refresh token is returned in the body and stored in localStorage (the backend accepts it in `/auth/refresh`'s body). Never expose BACKEND_* via NEXT_PUBLIC_.

```
```

All API calls must strip trailing slashes: `process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, "") || ""`.

## Architecture

**Next.js 15 App Router** — all routes under `src/app/`. Every page that uses hooks or browser APIs must have `"use client"` at the top.

The entire app lives under `src/app/dashboard/` after login. The root layout (`src/app/layout.tsx`) wraps everything in `<AuthProvider>` and `<AuthInitializer>`.

### Auth Pattern

Auth state lives in `src/context/AuthContext.tsx`. The JWT access token is held in a React ref (not state) for synchronous access. Every authenticated page does:

```tsx
const { getAccessToken, isInitialized } = useAuthContext();
// guard all data fetches: if (!isInitialized) return;
```

All API calls go through `authenticatedFetch` from `src/lib/auth.ts`, which handles automatic token refresh on 401 and redirects to `/signin` on session expiry:

```ts
import { authenticatedFetch } from "@/lib/auth";
const res = await authenticatedFetch(url, { method: "GET" }, getAccessToken);
```

Never call `fetch()` directly for authenticated endpoints.

### API Service Pattern

Each feature area has its own `*Api.ts` service file (e.g., `src/app/dashboard/attendance/services/attendanceApi.ts`). The standard pattern:

```ts
const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, "") || "";

export async function getSomething(getToken: () => string | null, params: Params) {
  const url = new URL(`${API_BASE}/path`);
  // append query params
  const res = await authenticatedFetch(url.toString(), {}, getToken);
  if (!res.ok) throw new Error(`API ${res.status}`);
  return res.json() as Promise<SomeType>;
}
```

The Intelligence module consolidates all its API calls in `src/app/dashboard/intelligence/intelligenceApi.ts` with typed `salesApi`, `staffApi`, and `purchaseApi` objects.

### Settings Context

`src/app/dashboard/settings/context/SettingsContext.tsx` provides global business settings (invoice templates, payment methods, print preferences, tax config) fetched once on auth init. Pages that need settings use `useSettingsContext()`.

### Dashboard Contexts

`src/app/dashboard/context/` has three additional contexts:
- `DashboardContext` — shared dashboard filter state
- `SidebarContext` — sidebar collapsed/expanded state
- `PaymentModalContext` — global payment modal trigger

### Page Layout

Every dashboard page uses:
```tsx
<DashboardLayout>
  <DashboardHeader />
  {/* page content */}
</DashboardLayout>
```

`DashboardLayout` renders the `Sidebar` and a main content wrapper that shifts based on sidebar collapse state.

### Major Feature Modules

**Purchase / Sale (`/dashboard/purchase/new`, `/dashboard/sale/new`)**  
The most complex pages — each has its own `components/`, `types/`, `utils/`, and `services/` subdirectories. Invoice calculations live in `utils/calculations.ts` with functions for discount, tax, and totals. These pages import from `useSettingsContext()` to gate which invoice fields are visible.

**Intelligence (`/dashboard/intelligence/`)**  
Three sub-pages (sales, salesperson, purchase) backed by 17 REST endpoints. All use Chart.js via `react-chartjs-2`-style manual canvas instantiation with `useRef` for chart instances and explicit `chart.destroy()` on cleanup. Shared CSS in `intelligence.css`. The purchase intelligence page has the most complex state: it fetches a product list on init, then fetches product detail + KPIs + reorder + charts when a product is selected; brand view uses separate brand-aggregate endpoints.

**Settings** — Nested under `/dashboard/settings/` with sub-routes for general, invoice, purchase, sale, quotation, barcode, and user/role management.

### PWA and mobile shell

- `src/app/manifest.ts`, `public/sw.js`, `public/offline.html`, icons in `public/pwa/` (plus `src/app/apple-icon.png`). The service worker registers in production builds only and caches nothing but the offline page: never cache pages or API data in it.
- Install prompt and online state: `src/lib/pwa.ts` (`useInstallMode`, `promptInstall`, `useIsOnline`).
- Below 1024px, `DashboardHeader` shows `MobileAppBar` and `DashboardLayout` shows `MobileTabBar` (hidden on routes ending in `/new` or `/create`). From 1024px up the desktop header and sidebar are used.
- `src/app/mobile.css` relaxes fixed desktop widths inside `.app-main` on small screens. Main lists use `MobileListCard` below 768px and the normal table above.

### Styling

- **Tailwind CSS 4** for inline utilities
- **CSS Modules** (`.css` files colocated with features, e.g., `intelligence.css`) for complex multi-class components
- **Design tokens**: primary indigo `#4F46E5` (hover `#4338CA`, tint `#EEF2FF`), secondary slate `#0F172A`, app bg `#F6F7FB`, success emerald `#10B981`, danger `#DC2626` (unpaid/balance due), text `#0F172A`/`#1E293B`/`#64748B`, muted `#94A3B8`, card radius 16px (`rounded-2xl`) with `border-[#EEF0F4]`, buttons `rounded-xl`
- **Font**: DM Sans (via `--font-dm-sans` CSS variable); applied globally via Tailwind `fontFamily.sans`

### Chart.js Usage

Charts are instantiated manually with `new Chart(canvas.getContext("2d"), config)` inside `useEffect`. Always store instances in a `useRef` object and call `.destroy()` before re-creating to prevent canvas reuse errors:

```ts
const chartInstances = useRef<{ [key: string]: Chart | null }>({});
const safeDestroy = (name: string) => {
  chartInstances.current[name]?.destroy();
  chartInstances.current[name] = null;
};
```

### Path Aliases

`@/` maps to `src/` (configured in `tsconfig.json`). Always use `@/` for cross-directory imports rather than relative paths.
