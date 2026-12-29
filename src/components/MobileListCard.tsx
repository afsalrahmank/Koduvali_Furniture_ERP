import React from "react";

interface MobileListCardProps {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  amount?: React.ReactNode;
  badge?: React.ReactNode;
  /** Label/value pairs shown under the main row. */
  details?: { label: string; value: React.ReactNode; danger?: boolean }[];
  actions?: React.ReactNode;
  onClick?: () => void;
}

/** One table row, redrawn as a card for phones. */
export default function MobileListCard({ title, subtitle, amount, badge, details, actions, onClick }: MobileListCardProps) {
  return (
    <div
      onClick={onClick}
      className={`border-b border-[#EEF0F4] py-3.5 last:border-b-0 ${onClick ? "cursor-pointer active:bg-[#F8FAFC]" : ""}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="truncate text-[15px] font-semibold text-[#0F172A]">{title}</div>
          {subtitle && <div className="mt-0.5 truncate text-[13px] text-[#64748B]">{subtitle}</div>}
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1">
          {amount && <div className="text-[15px] font-bold tabular-nums text-[#0F172A]">{amount}</div>}
          {badge}
        </div>
      </div>
      {(details?.length || actions) && (
        <div className="mt-2 flex items-end justify-between gap-3">
          <dl className="flex min-w-0 flex-wrap gap-x-5 gap-y-1">
            {details?.map((d) => (
              <div key={d.label}>
                <dt className="text-[11px] text-[#94A3B8]">{d.label}</dt>
                <dd className={`text-[13px] font-medium tabular-nums ${d.danger ? "text-[#DC2626]" : "text-[#334155]"}`}>{d.value}</dd>
              </div>
            ))}
          </dl>
          {actions && (
            <div className="-mr-2 flex shrink-0 items-center text-[#475569]" onClick={(e) => e.stopPropagation()}>
              {actions}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
