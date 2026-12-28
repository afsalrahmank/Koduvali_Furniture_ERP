"use client";

import React from "react";
import Link from "next/link";
import { ChevronRight, MoreHorizontal, ToggleRight } from "lucide-react";

const viewItems: { title: string; href?: string }[] = [
  { title: "Sale Invoice", href: "/dashboard/settings/invoice-options" },
  { title: "Purchase Invoice", href: "/dashboard/settings/purchase-options" },
  { title: "Sale Order", href: "/dashboard/settings/sale-order" },
  { title: "Sale Quotation", href: "/dashboard/settings/quotation-options" },
  { title: "Service", href: "/dashboard/settings/service-options" },
  { title: "Barcode", href: "/dashboard/settings/barcode-options" },
  { title: "Vendor Notes", href: "/dashboard/settings/vendor-notes" },
];

const ViewCard: React.FC = () => {
  return (
    <div className="w-full h-[390px] bg-white rounded-2xl border border-[#EEF0F4] relative">
      {/* Header */}
      <div className="flex items-center justify-between px-5 pt-[18px]">
        <div className="flex items-center gap-5">
          <div className="w-[38px] h-[38px] bg-[#EEF2FF] rounded-full flex items-center justify-center">
            <ToggleRight className="w-6 h-6 text-[#4F46E5]" />
          </div>
          <h3
            className="text-xl font-bold text-[#1E293B] tracking-[-0.02em]"
            style={{ fontFamily: "DM Sans" }}
          >
            View
          </h3>
        </div>

        <button className="w-[37px] h-[37px] bg-[rgba(238,242,255,0.4)] rounded-[10px] flex items-center justify-center hover:bg-[rgba(238,242,255,0.6)] transition-colors">
          <MoreHorizontal className="w-6 h-6 text-[#4F46E5]" />
        </button>
      </div>

      {/* Items */}
      <div className="flex flex-col gap-1 px-7 pt-7">
        {viewItems.map(({ title, href }) => {
          const content = (
            <div className="group flex items-center gap-4 py-[6px] rounded-md hover:bg-[#F9FAFB] transition-colors">
              <div className="w-5 h-5 flex items-center justify-center">
                <ChevronRight className="w-5 h-5 text-[#64748B] group-hover:text-[#4F46E5] transition-colors" />
              </div>
              <span
                className="text-base font-medium text-[#64748B] group-hover:text-[#4F46E5] tracking-[-0.02em]"
                style={{ fontFamily: "DM Sans" }}
              >
                {title}
              </span>
            </div>
          );

          return href ? (
            <Link key={title} href={href} className="rounded-md block">
              {content}
            </Link>
          ) : (
            <div key={title}>{content}</div>
          );
        })}
      </div>
    </div>
  );
};

export default ViewCard;

