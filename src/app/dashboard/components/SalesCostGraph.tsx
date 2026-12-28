"use client";

import { useState, useEffect } from "react";

interface SalesCostGraphProps {
  className?: string;
  style?: React.CSSProperties;
}

interface BarData {
  label: string;
  value: number;
}

interface SalesCostData {
  total_cost: number;
  graph_data: BarData[];
}

export default function SalesCostGraph({ className, style }: SalesCostGraphProps) {
  const [data, setData] = useState<SalesCostData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<'week' | 'month' | 'year'>('month');

  useEffect(() => {
    fetchSalesCostData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter]);

  const fetchSalesCostData = async () => {
    setLoading(true);
    setError(null);
    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1500));

      // Dummy data based on filter
      let graphData: BarData[] = [];

      if (filter === 'week') {
        graphData = [
          { label: "Mon", value: 1800 },
          { label: "Tue", value: 1200 },
          { label: "Wed", value: 2500 },
          { label: "Thu", value: 1600 },
          { label: "Fri", value: 2200 },
          { label: "Sat", value: 3000 },
          { label: "Sun", value: 900 },
        ];
      } else if (filter === 'month') {
        graphData = [
          { label: "Week 1", value: 3000 },
          { label: "Week 2", value: 5640 },
          { label: "Week 3", value: 11100 },
          { label: "Week 4", value: 6982 },
          { label: "Week 5", value: 4500 },
        ];
      } else {
        graphData = [
          { label: "Jan", value: 4900 },
          { label: "Feb", value: 2100 },
          { label: "Mar", value: 7600 },
          { label: "Apr", value: 5400 },
          { label: "May", value: 10300 },
          { label: "Jun", value: 3400 },
          { label: "Jul", value: 13848 },
          { label: "Aug", value: 4900 },
          { label: "Sep", value: 2100 },
          { label: "Oct", value: 7600 },
          { label: "Nov", value: 5400 },
          { label: "Dec", value: 10300 },
          { label: "Nov", value: 15300 },
          { label: "Dec", value: 3223 },
        ];
      }

      const dummyData: SalesCostData = {
        total_cost: 1223322,
        graph_data: graphData,
      };

      setData(dummyData);

    } catch {
      setError('Failed to fetch sales cost data.');
    } finally {
      setLoading(false);
    }
  };

  const handleRetry = () => {
    fetchSalesCostData();
  };

  const getColorForValue = (value: number, maxValue: number) => {
    const ratio = value / maxValue;

    // Simple two-color gradient system: green for high, red for low
    if (ratio >= 0.5) {
      // Green gradient for higher values (above 50%)
      return 'linear-gradient(180deg, #4F46E5 0%, #818CF8 100%)';
    } else {
      // Red gradient for lower values (below 50%)
      return 'linear-gradient(180deg, #C7D2FE 0%, #E0E7FF 100%)';
    }
  };

  const renderBarChart = () => {
    if (!data) return null;

    // Define standard ticks for each filter
    const standardTicks = {
      week: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
      month: ["Week 1", "Week 2", "Week 3", "Week 4", "Week 5"],
      year: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
    };

    const ticks = standardTicks[filter];

    // Normalize data: ensure every tick exists in the array
    const normalizedData = ticks.map(tick => {
      const existing = data.graph_data.find(d => d.label === tick);
      return existing || { label: tick, value: 0 };
    });

    const values = normalizedData.map(d => d.value);
    const maxValue = Math.max(...values, 1); // Avoid division by zero
    const positiveValues = values.filter(v => v > 0);
    const minValue = positiveValues.length > 0 ? Math.min(...positiveValues) : 0;
    const maxHeight = 153;

    // Constant bar width for stability
    const barWidth = 14;

    return (
      <div className="flex flex-grow overflow-x-auto custom-scrollbar pb-2 justify-between min-w-0 gap-2">
        {normalizedData.map((bar, index) => {
          const heightPercentage = (bar.value / maxValue) * 100;
          const barHeight = (heightPercentage / 100) * maxHeight;
          const gradient = getColorForValue(bar.value, maxValue);
          const isExtreme = bar.value > 0 && (bar.value === maxValue || bar.value === minValue);

          return (
            <div
              key={index}
              className="flex flex-col items-center gap-[12px] md:gap-[16px] flex-1 min-w-[38px] md:min-w-[45px]"
            >
              {/* Bar */}
              <div className="h-[153px] flex items-end justify-center w-full">
                {bar.value > 0 ? (
                  <div
                    className="transition-all duration-500 ease-out"
                    style={{
                      height: `${barHeight}px`,
                      background: gradient,
                      width: `${barWidth}px`,
                      borderTopLeftRadius: '60px',
                      borderTopRightRadius: '60px',
                      borderBottomLeftRadius: '0px',
                      borderBottomRightRadius: '0px',
                      opacity: isExtreme ? 1 : 0.3,
                    }}
                  />
                ) : (
                  <div style={{ height: '0px', width: `${barWidth}px` }} />
                )}
              </div>
              {/* Label */}
              <div
                className="text-[10px] md:text-[12px] font-[700] text-[#64748B] text-center leading-[1.6666] tracking-[-0.02em] whitespace-nowrap"
                style={{ opacity: isExtreme ? 1 : 1 }}
              >
                {bar.label}
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div
      style={style}
      className={`bg-white rounded-[20px] p-4 lg:p-6 flex flex-col border border-gray-100 font-['DM_Sans'] relative w-full overflow-hidden ${className}`}
    >
      {/* Filter Button - positioned relative to card container */}
      <div className="absolute" style={{ top: '28px', right: '24px' }}>
        <button
          className="flex items-center gap-[8px] px-[8px] py-[8px] rounded-[7px] transition-colors"
          style={{ backgroundColor: 'rgba(238, 242, 255, 0.4)' }}
          onClick={() => {
            const filters: ('week' | 'month' | 'year')[] = ['week', 'month', 'year'];
            const currentIndex = filters.indexOf(filter);
            const nextIndex = (currentIndex + 1) % filters.length;
            setFilter(filters[nextIndex]);
          }}
        >
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M10.8 1.09091H10.2V0.545455C10.2 0.245455 9.93 0 9.6 0C9.27 0 9 0.245455 9 0.545455V1.09091H3V0.545455C3 0.245455 2.73 0 2.4 0C2.07 0 1.8 0.245455 1.8 0.545455V1.09091H1.2C0.54 1.09091 0 1.58182 0 2.18182V10.9091C0 11.5091 0.54 12 1.2 12H10.8C11.46 12 12 11.5091 12 10.9091V2.18182C12 1.58182 11.46 1.09091 10.8 1.09091ZM10.2 10.9091H1.8C1.47 10.9091 1.2 10.6636 1.2 10.3636V3.81818H10.8V10.3636C10.8 10.6636 10.53 10.9091 10.2 10.9091Z" fill="#4F46E5" fillOpacity="0.4" />
          </svg>
          <span
            className="text-[12px] font-medium leading-[2] tracking-[-0.02em] whitespace-nowrap"
            style={{ color: 'rgba(79, 70, 229, 0.4)' }}
          >
            This {filter}
          </span>
        </button>
      </div>

      {/* Header */}
      <div className="mb-[25px] pr-[100px]">
        <div className="flex flex-col gap-[3px]">
          <h3 className="text-[14px] font-medium text-[#64748B] leading-[1.7142] tracking-[-0.02em] whitespace-nowrap overflow-hidden text-ellipsis min-w-0">
            Sales Cost Graph
          </h3>
          {loading ? (
            <div className="h-10 bg-gray-200 rounded w-48 animate-pulse"></div>
          ) : (
            <p
              className="text-[24px] lg:text-[29px] font-bold text-[#1E293B] leading-[1.2] lg:leading-[42px] tracking-[-0.02em] truncate"
              style={{ fontFamily: 'var(--font-inter)' }}
            >
              ₹ {data?.total_cost.toLocaleString('en-IN')}
            </p>
          )}
        </div>
      </div>

      {/* Body */}
      <div className="flex-grow flex flex-col justify-end min-w-0">
        <div className="w-full">
          {loading ? (
            <div className={`flex ${filter === 'year' ? 'overflow-x-auto custom-scrollbar pb-2' : 'justify-between'} gap-[20px] md:gap-[31px] animate-pulse`}>
              {[...Array(filter === 'week' ? 7 : filter === 'month' ? 5 : 7)].map((_, i) => {
                const barCount = filter === 'week' ? 7 : filter === 'month' ? 5 : 7;
                const shimmerWidth = (filter === 'month' && barCount < 5) ? 50 : 18;
                // Deterministic shimmer heights to avoid hydration mismatch
                const shimmerHeightsWeek = [42, 96, 56, 80, 60, 74, 68];
                const shimmerHeightsMonth = [90, 120, 70, 110, 80];
                const shimmerHeightsYear = [65, 92, 78, 104, 88, 71, 99];
                const heightPx = (filter === 'week'
                  ? shimmerHeightsWeek[i % shimmerHeightsWeek.length]
                  : filter === 'month'
                    ? shimmerHeightsMonth[i % shimmerHeightsMonth.length]
                    : shimmerHeightsYear[i % shimmerHeightsYear.length]);
                return (
                  <div key={i} className={`flex flex-col items-center gap-[16px] ${filter === 'year' ? 'flex-shrink-0 w-[50px]' : 'flex-1 min-w-0'}`}>
                    {/* Bar shimmer */}
                    <div className="h-[153px] flex items-end justify-center w-full">
                      <div
                        className="bg-gray-200"
                        style={{
                          height: `${heightPx}px`,
                          width: `${shimmerWidth}px`,
                          borderTopLeftRadius: '60px',
                          borderTopRightRadius: '60px',
                          borderBottomLeftRadius: '0px',
                          borderBottomRightRadius: '0px',
                        }}
                      />
                    </div>
                    {/* Label shimmer */}
                    <div className="h-3 bg-gray-200 rounded w-12 max-w-full"></div>
                  </div>
                );
              })}
            </div>
          ) : error ? (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <div className="text-red-500 mb-2">⚠️</div>
              <p className="text-sm text-gray-600 mb-4">{error}</p>
              <button
                onClick={handleRetry}
                className="px-4 py-2 bg-black text-white rounded-lg text-sm hover:bg-gray-800 transition-colors"
              >
                Retry
              </button>
            </div>
          ) : (
            renderBarChart()
          )}
        </div>
      </div>
    </div>
  );
}