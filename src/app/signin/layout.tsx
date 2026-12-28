import type { Metadata } from "next";
import { DM_Sans, Poppins } from "next/font/google";

const dmSans = DM_Sans({ subsets: ["latin"], weight: ["300", "400", "500", "600", "700"] });
const poppins = Poppins({ subsets: ["latin"], weight: ["400"], variable: "--font-poppins" });

export const metadata: Metadata = {
  title: "Sign In | Koduvali Furniture",
  description: "Sign in to Koduvali Furniture ERP",
};

export default function SignInLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <section className={`${dmSans.className} ${poppins.variable} min-h-screen`}>
      {children}
    </section>
  );
}
