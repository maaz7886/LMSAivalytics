'use client';

import React, { useState } from 'react';
import { MonthlyAttendance } from '@/types';

interface MonthlyBarChartProps {
  data: MonthlyAttendance[];
  year?: string;
}

export const MonthlyBarChart: React.FC<MonthlyBarChartProps> = ({
  data,
  year = '2026',
}) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const maxValue = 12;
  const yTicks = [12, 9, 6, 3, 0];

  return (
    <div className="bg-surface rounded-[var(--radius-card)] p-5 sm:p-6 border border-rule">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-sm font-semibold text-ink">
          Sessions attended by month
        </h3>
        <span className="text-xs font-mono text-muted font-medium num">
          {year}
        </span>
      </div>

      <div className="relative h-56 w-full flex">
        <div className="w-6 flex flex-col justify-between text-[11px] font-mono text-muted pb-6 pr-2 select-none text-right num">
          {yTicks.map((tick) => (
            <span key={tick}>{tick}</span>
          ))}
        </div>

        <div className="flex-1 relative flex flex-col justify-between pb-6">
          <div className="absolute inset-0 flex flex-col justify-between pb-6 pointer-events-none">
            {yTicks.map((tick) => (
              <div
                key={tick}
                className="w-full border-b border-rule"
              />
            ))}
          </div>

          <div className="relative z-10 h-full flex items-end justify-between gap-1.5 sm:gap-3 px-1 sm:px-2">
            {data.map((item, idx) => {
              const heightPercent = Math.min(100, (item.count / maxValue) * 100);
              const isHovered = hoveredIdx === idx;

              return (
                <div
                  key={item.shortMonth}
                  className="flex-1 flex flex-col items-center h-full justify-end group cursor-pointer relative"
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                >
                  {isHovered && (
                    <div className="absolute -top-9 z-20 bg-brand-dark text-brand-dark-ink text-[11px] font-medium py-1 px-2.5 rounded-[8px] shadow-md whitespace-nowrap">
                      {item.month}: <span className="text-brand-mint font-semibold num">{item.count}</span> sessions
                    </div>
                  )}

                  <div
                    className={`w-full max-w-[18px] sm:max-w-[22px] rounded-t-[4px] transition-colors ${
                      isHovered
                        ? 'bg-brand-mint-hover'
                        : 'bg-brand-mint/75 hover:bg-brand-mint'
                    }`}
                    style={{ height: `${heightPercent}%` }}
                  />

                  <span
                    className={`text-[11px] mt-2 transition-colors select-none ${
                      isHovered ? 'text-ink font-semibold' : 'text-muted'
                    }`}
                  >
                    {item.shortMonth}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
