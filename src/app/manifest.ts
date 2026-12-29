import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Koduvali Furniture ERP",
    short_name: "Koduvali",
    description: "Billing, inventory, sales and accounts for Koduvali Furniture",
    start_url: "/dashboard",
    scope: "/",
    display: "standalone",
    background_color: "#F6F7FB",
    theme_color: "#FFFFFF",
    lang: "en-IN",
    categories: ["business", "finance", "productivity"],
    icons: [
      { src: "/pwa/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/pwa/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/pwa/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "New Sale", url: "/dashboard/sale/new", icons: [{ src: "/pwa/icon-192.png", sizes: "192x192" }] },
      { name: "New Purchase", url: "/dashboard/purchase/new", icons: [{ src: "/pwa/icon-192.png", sizes: "192x192" }] },
      { name: "Stock Review", url: "/dashboard/stock-review", icons: [{ src: "/pwa/icon-192.png", sizes: "192x192" }] },
    ],
  };
}
