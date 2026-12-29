"use client";

import { useRouter } from "next/navigation";
import DashboardLayout from "./DashboardLayout";
import DashboardHeader from "./DashboardHeader";
import { PaymentContent } from "./PaymentContent";

/** Full page for recording a payment in or out. */
export default function NewPaymentPage({ type }: { type: "IN" | "OUT" }) {
  const router = useRouter();
  const listPath =
    type === "IN" ? "/dashboard/sale/payment-in" : "/dashboard/purchase/payment-out";

  return (
    <DashboardLayout>
      <DashboardHeader />
      <div className="mx-auto flex w-full max-w-[1180px] flex-col gap-3 pb-8">
        <h2 className="text-[26px] font-bold text-[#0F172A]">
          Create Payment {type === "IN" ? "In" : "Out"}
        </h2>
        <PaymentContent type={type} onCancel={() => router.push(listPath)} />
      </div>
    </DashboardLayout>
  );
}
