import type { Metadata } from "next";
import { DM_Sans, Inter } from "next/font/google";
import "./globals.css";
import HMRErrorHandler from "./components/HMRErrorHandler";
import AuthInitializer from "@/components/AuthInitializer";
import { AuthProvider } from "@/context/AuthContext";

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
          {children}
        </AuthProvider>
      </body>
    </html>
  );
}
