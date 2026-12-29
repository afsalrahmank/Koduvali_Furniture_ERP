"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ArrowDownUp, Eye, Printer } from "lucide-react";
import type { InvoiceRecord } from "../types/invoiceTypes";
import MobileListCard from "@/components/MobileListCard";

interface InvoiceTableProps {
  records: InvoiceRecord[];
  emptyMessage?: string;
  userRole?: string; // control delete visibility (Padmin only)
  onDelete?: (invoiceId: string, invoiceNumber: string) => void;
  onPrint?: (invoiceId: string) => void;
}

// Columns: Date & Time, Invoice number, Customer Details, Payment status, Total, Balance due, Action
export const GRID_TEMPLATE = "grid-cols-[1.2fr_1fr_1.3fr_0.9fr_0.9fr_1fr_1fr]";

export function InvoiceTable({
  records,
  emptyMessage,
  onDelete,
  onPrint,
}: InvoiceTableProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const returnToParams = new URLSearchParams(searchParams.toString());
  returnToParams.set("keepState", "1");
  const returnTo = `${pathname}${returnToParams.toString() ? `?${returnToParams.toString()}` : ""}`;

  const getInvoiceDetailHref = (invoiceId: string) =>
    `/dashboard/sale/invoice/new?id=${invoiceId}&returnTo=${encodeURIComponent(returnTo)}`;

  if (records.length === 0 && emptyMessage) {
    return (
      <div className="rounded-[16px] border border-dashed border-[#E5E7EB] py-10 text-center text-sm text-[#9CA3AF]">
        {emptyMessage}
      </div>
    );
  }

  return (
    <>
    {/* Phones */}
    <div className="md:hidden">
      {records.map((record) => (
        <MobileListCard
          key={record.id}
          onClick={() => router.push(getInvoiceDetailHref(record.id))}
          title={record.customerName || record.customerPhone}
          subtitle={`${record.invoiceNumber} · ${record.date}`}
          amount={record.total}
          badge={
            <span className={`rounded-full border px-2 text-[11px] font-medium leading-5 ${record.paymentStatus === "Paid"
                    ? "border-[#10B981]/60 bg-[rgba(16,185,129,0.1)] text-[#047857]"
                    : record.paymentStatus === "Partial"
                    ? "border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]"
                    : "border-[#FECACA] bg-[#FEF2F2] text-[#DC2626]"}`}>{record.status?.toLowerCase() === "draft" ? `Draft · ${record.paymentStatus}` : record.paymentStatus}</span>
          }
          details={[{ label: "Balance due", value: record.balanceDue, danger: Number(String(record.balanceDue ?? 0).replace(/[^0-9.-]/g, "")) > 0 }]}
          actions={
            <>
              <button type="button" aria-label="Print" className="flex h-11 w-11 items-center justify-center disabled:opacity-50" onClick={() => (onPrint ? onPrint(record.id) : window.print())}>
                <Printer size={18} />
              </button>
              {record.status?.toLowerCase() === "draft" && onDelete && (
                <button type="button" aria-label="Delete" className="flex h-11 w-11 items-center justify-center disabled:opacity-50" onClick={() => onDelete(record.id, record.invoiceNumber)}>
                  <Image src="/trash.svg" alt="" width={18} height={18} />
                </button>
              )}
            </>
          }
        />
      ))}
    </div>

    {/* Tablets and desktop */}
    <div className="hidden md:flex flex-col gap-6 overflow-x-auto">
      {/* Header */}
      <div
        className={`grid w-full items-center gap-6 text-[14px] font-medium text-[#94A3B8] tracking-[-0.02em] leading-[16px] ${GRID_TEMPLATE}`}
      >
        <div className="flex items-center justify-start text-left">
          <div className="flex items-center gap-2">
            <span>Date & Time</span>
            <ArrowDownUp size={14} className="text-[#94A3B8]" />
          </div>
        </div>
        <div className="flex items-center justify-start text-left">
          <div className="flex items-center gap-2">
            <span>Invoice number</span>
            <ArrowDownUp size={14} className="text-[#94A3B8]" />
          </div>
        </div>
        <div className="flex items-center justify-start text-left">
          Customer Details
        </div>
        <div className="flex items-center justify-center text-center">
          <div className="flex items-center gap-2">
            <span>Payment status</span>
            <ArrowDownUp size={14} className="text-[#94A3B8]" />
          </div>
        </div>
        <div className="flex items-center justify-center text-center">
          <div className="flex items-center gap-2">
            <span>Total</span>
            <ArrowDownUp size={14} className="text-[#94A3B8]" />
          </div>
        </div>
        <div className="flex items-center justify-center text-center">
          <div className="flex items-center gap-2">
            <span>Balance due</span>
            <ArrowDownUp size={14} className="text-[#94A3B8]" />
          </div>
        </div>
        <div className="flex items-center justify-end text-right">Action</div>
      </div>

      {/* Divider */}
      <div className="h-px w-full border-b border-[#E9EDF7]" />

      {/* Body */}
      <div className="flex flex-col gap-6">
        {records.map((record) => (
          <div
            key={record.id}
            className="border-b border-[#F3F4F6] pb-4 cursor-pointer"
            onClick={() => router.push(getInvoiceDetailHref(record.id))}
          >
            <div
              className={`grid w-full items-center gap-6 text-[14px] ${GRID_TEMPLATE}`}
            >
              <div className="flex flex-col gap-[2px] font-semibold leading-6 text-[#1E293B]">
                <span>{record.date}</span>
                <span className="text-[12px] text-[#9CA3AF]">
                  {record.time}
                </span>
              </div>
              <div className="flex items-center justify-start">
                <div className="flex flex-col gap-[2px]">
                  <Link
                    href={getInvoiceDetailHref(record.id)}
                    onClick={(e) => e.stopPropagation()}
                    className="font-bold leading-6 text-[#1E293B] hover:text-[#4F46E5] transition-colors"
                  >
                    {record.invoiceNumber}
                  </Link>
                  {record.status?.toLowerCase() === "draft" && (
                    <div className="flex h-5 w-fit items-center justify-center rounded-full border border-[#F59E0B]/60 bg-[rgba(245,158,11,0.15)] px-2 text-[10px] font-medium leading-4 text-[#B45309]">
                      Draft
                    </div>
                  )}
                </div>
              </div>
              <div className="flex flex-col gap-[2px] font-semibold leading-6 text-[#1E293B]">
                <span>{record.customerName}</span>
                <span className="text-[12px] text-[#9CA3AF]">
                  {record.customerPhone}
                </span>
              </div>
              <div className="flex items-center justify-center">
                <div
                  className={`flex h-6 w-fit items-center justify-center rounded-full border px-2 text-[12px] font-medium leading-6 ${
                    record.paymentStatus === "Paid"
                      ? "border-[#10B981]/60 bg-[rgba(16,185,129,0.1)] text-[#10B981]"
                      : record.paymentStatus === "Partial"
                      ? "border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]"
                      : "border-[#FECACA] bg-[#FEF2F2] text-[#DC2626]"
                  }`}
                >
                  {record.paymentStatus}
                </div>
              </div>
              <div className="flex items-center justify-center font-bold leading-6 text-[#1E293B]">
                {record.total}
              </div>
              <div className={`flex items-center justify-center font-bold leading-6 ${Number(String(record.balanceDue ?? 0).replace(/[^0-9.-]/g, "")) > 0 ? "text-[#DC2626]" : "text-[#94A3B8]"}`}>
                {record.balanceDue}
              </div>
              <div className="flex items-center justify-end gap-4 text-black">
                <Link
                  href={getInvoiceDetailHref(record.id)}
                  onClick={(e) => e.stopPropagation()}
                  className="p-1 hover:text-[#111827]"
                  aria-label="View"
                >
                  <Eye size={18} />
                </Link>
                <button
                  className="p-1 hover:text-[#111827]"
                  aria-label="Print"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (onPrint) {
                      onPrint(record.id);
                    } else {
                      window.print();
                    }
                  }}
                >
                  <Printer size={18} />
                </button>
                {record.status?.toLowerCase() === "draft" && onDelete && (
                  <button
                    className="p-1 hover:text-[#4F46E5]"
                    aria-label="Delete"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDelete(record.id, record.invoiceNumber);
                    }}
                  >
                    <Image
                      src="/trash.svg"
                      alt="Delete"
                      width={18}
                      height={18}
                    />
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
    </>
  );
}
