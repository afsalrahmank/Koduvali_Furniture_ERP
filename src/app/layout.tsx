import type { Metadata, Viewport } from "next";
import { DM_Sans, Inter } from "next/font/google";
import "./globals.css";
import "./mobile.css";
import HMRErrorHandler from "./components/HMRErrorHandler";
import AuthInitializer from "@/components/AuthInitializer";
import { AuthProvider } from "@/context/AuthContext";
import PwaRuntime from "@/components/pwa/PwaRuntime";

// Configure DM Sans as the main body font
const dm_sans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-dm-sans",
});

// Configure the Inter font to be available as a CSS variable
const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: "Koduvali Furniture ERP",
  description: "Billing, inventory, sales and accounts for Koduvali Furniture",
  applicationName: "Koduvali Furniture ERP",
  appleWebApp: { capable: true, title: "Koduvali", statusBarStyle: "default" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#FFFFFF",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${dm_sans.variable} ${inter.variable} antialiased bg-white`}
      >
        <AuthProvider>
          <AuthInitializer />
          <HMRErrorHandler />
          <PwaRuntime />
          {children}
        </AuthProvider>
      </body>
    </html>
  );
}
